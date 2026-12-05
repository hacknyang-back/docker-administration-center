// Job runner: every Docker/admin action becomes a job row (this table *is* the History).
import { randomUUID } from 'node:crypto';
import { db } from './store.ts';

export type JobStatus = 'queued' | 'running' | 'success' | 'failed' | 'cancelled' | 'interrupted';
export interface JobMeta { action: string; title: string; privilege?: string; risk?: string; cli?: string; api?: string; args?: unknown }
export interface JobCtx { id: string; log: (s: string) => void; step: (s: StepEvent) => void; signal: AbortSignal }
export interface StepEvent { id: string; status: 'pending' | 'running' | 'success' | 'failed' | 'skipped'; title?: string; cmd?: string; ms?: number }

type Listener = (ev: unknown) => void;
const live = new Map<string, { listeners: Set<Listener>; buf: string; steps: Record<string, StepEvent>; abort: AbortController }>();

const SECRET_RE = /((?:password|passwd|token|secret|PASSWORD|TOKEN|SECRET)[A-Z_]*"?\s*[=:]\s*"?)[^\s",]+/g;
export const mask = (s: string) => s.replace(SECRET_RE, '$1••••••');

export function startJob<T>(meta: JobMeta, fn: (ctx: JobCtx) => Promise<T>): { id: string; done: Promise<T> } {
  const id = randomUUID();
  const abort = new AbortController();
  const entry = { listeners: new Set<Listener>(), buf: '', steps: {} as Record<string, StepEvent>, abort };
  live.set(id, entry);
  db.prepare(`insert into jobs(id,action,title,status,privilege,risk,cli,api,args,started_at) values(?,?,?,?,?,?,?,?,?,?)`)
    .run(id, meta.action, meta.title, 'running', meta.privilege ?? 'docker-socket', meta.risk ?? 'read', mask(meta.cli ?? ''), meta.api ?? '', mask(JSON.stringify(meta.args ?? {})), Date.now());
  const emit = (ev: unknown) => entry.listeners.forEach((l) => l(ev));
  const ctx: JobCtx = {
    id, signal: abort.signal,
    log: (s) => { const m = mask(s); entry.buf += m; emit({ type: 'log', data: m }); },
    step: (s) => { entry.steps[s.id] = { ...entry.steps[s.id], ...s }; emit({ type: 'step', step: entry.steps[s.id] }); },
  };
  const done = (async () => {
    try {
      const r = await fn(ctx);
      finish(id, abort.signal.aborted ? 'cancelled' : 'success', 0, null);
      return r;
    } catch (e) {
      const err = e as Error & { exitCode?: number };
      ctx.log(`\n[DAC] ${err.message}\n`);
      finish(id, abort.signal.aborted ? 'cancelled' : 'failed', err.exitCode ?? 1, err.message);
      throw e;
    }
  })();
  done.catch(() => {});
  function finish(jid: string, status: JobStatus, code: number, error: string | null) {
    db.prepare('update jobs set status=?, exit_code=?, error=?, log=?, ended_at=? where id=?').run(status, code, error ? mask(error) : null, entry.buf.slice(-400_000), Date.now(), jid);
    emit({ type: 'end', status, exitCode: code, error });
    setTimeout(() => live.delete(jid), 60_000);
  }
  return { id, done };
}

export function subscribe(id: string, l: Listener): (() => void) | null {
  const e = live.get(id);
  if (!e) return null;
  l({ type: 'snapshot', log: e.buf, steps: Object.values(e.steps) });
  e.listeners.add(l);
  return () => e.listeners.delete(l);
}
export const cancelJob = (id: string) => { const e = live.get(id); if (!e) return false; e.abort.abort(); return true; };
export const getJob = (id: string) => db.prepare('select * from jobs where id=?').get(id);
export const listJobs = (limit = 200, action?: string) =>
  action ? db.prepare('select id,action,title,status,privilege,risk,cli,api,exit_code,error,started_at,ended_at from jobs where action like ? order by started_at desc limit ?').all(action + '%', limit)
    : db.prepare('select id,action,title,status,privilege,risk,cli,api,exit_code,error,started_at,ended_at from jobs order by started_at desc limit ?').all(limit);
