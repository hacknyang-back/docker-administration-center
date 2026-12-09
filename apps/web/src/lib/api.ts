import { useCallback, useEffect, useRef, useState } from 'react';
import { getLang } from './i18n';

export class ApiError extends Error { status: number; code: string; jobId?: string; constructor(m: string, s: number, c: string, j?: string) { super(m); this.status = s; this.code = c; this.jobId = j; } }

export async function http<T = any>(method: string, url: string, body?: unknown): Promise<T> {
  const r = await fetch('/api' + url, { method, headers: body !== undefined ? { 'Content-Type': 'application/json' } : {}, body: body !== undefined ? JSON.stringify(body) : undefined, credentials: 'same-origin' });
  const text = await r.text();
  let j: any = null; try { j = text ? JSON.parse(text) : null; } catch { j = text; }
  if (!r.ok) throw new ApiError(j?.message ?? r.statusText, r.status, j?.error ?? 'error', j?.jobId);
  return j as T;
}
export const get = <T = any>(u: string) => http<T>('GET', u);
export const post = <T = any>(u: string, b: unknown = {}) => http<T>('POST', u, b);
export const put = <T = any>(u: string, b: unknown) => http<T>('PUT', u, b);

/** Fetch hook with reload + optional polling. `null` url = skip. */
export function useApi<T = any>(url: string | null, poll = 0) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [loading, setLoading] = useState(!!url);
  const alive = useRef(true);
  const load = useCallback(async () => {
    if (!url) return;
    setLoading(true);
    try { const d = await get<T>(url); if (alive.current) { setData(d); setError(null); } }
    catch (e) { if (alive.current) setError(e as ApiError); }
    finally { if (alive.current) setLoading(false); }
  }, [url]);
  useEffect(() => {
    alive.current = true; load();
    const t = poll ? setInterval(load, poll) : null;
    return () => { alive.current = false; if (t) clearInterval(t); };
  }, [load, poll]);
  return { data, error, loading, reload: load, setData };
}

export function wsUrl(path: string) { return `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws${path}`; }

/** Subscribe to a JSON websocket stream. */
export function useWs(path: string | null, onMsg: (m: any) => void) {
  const cb = useRef(onMsg); cb.current = onMsg;
  useEffect(() => {
    if (!path) return;
    const ws = new WebSocket(wsUrl(path));
    ws.onmessage = (e) => { try { cb.current(JSON.parse(e.data)); } catch { cb.current(e.data); } };
    return () => ws.close();
  }, [path]);
}

export const fmtBytes = (b?: number | null) => {
  if (b === undefined || b === null || isNaN(b)) return '—';
  const u = ['B', 'KB', 'MB', 'GB', 'TB']; let i = 0; let v = b;
  while (v >= 1024 && i < u.length - 1) { v /= 1024; i++; }
  return `${v >= 100 || i === 0 ? Math.round(v) : v.toFixed(1)} ${u[i]}`;
};
export const fmtAgo = (t: number) => {
  const s = Math.round((Date.now() - t) / 1000);
  if (getLang() === 'en') { if (s < 60) return `${s}s ago`; if (s < 3600) return `${Math.round(s / 60)}m ago`; if (s < 86400) return `${Math.round(s / 3600)}h ago`; return `${Math.round(s / 86400)}d ago`; }
  if (s < 60) return `${s}초 전`; if (s < 3600) return `${Math.round(s / 60)}분 전`; if (s < 86400) return `${Math.round(s / 3600)}시간 전`; return `${Math.round(s / 86400)}일 전`;
};
export const shortId = (id = '') => id.replace(/^sha256:/, '').slice(0, 12);
export const fmtDur = (s: number) => { const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60); return getLang() === 'en' ? (d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : `${m}m`) : d ? `${d}일 ${h}시간` : h ? `${h}시간 ${m}분` : `${m}분`; };

/** Text of a GET /cli/:name result (stdout lines, or stderr on failure). */
export const cliText = (r: any): string => !r ? '' : r.code !== 0 ? (r.stderr || `exit ${r.code}`) : typeof r.data === 'string' ? r.data : (r.data ?? []).map((x: unknown) => (typeof x === 'string' ? x : JSON.stringify(x))).join('\n');
