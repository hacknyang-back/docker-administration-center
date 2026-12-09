// Every state-changing GUI action goes through here: preview CLI/API → confirm (risk/privilege) → run → history.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Lock, ShieldAlert, Terminal, X, Square, CheckCircle2, XCircle, Loader2, LifeBuoy } from 'lucide-react';
import { ACTIONS, type A } from '../../../../packages/actions/registry';
import { get, post, useWs, ApiError } from '../lib/api';
import { toast, jobDrawer, statusStore, go } from '../lib/state';
import { L, tr } from '../lib/i18n';
import { Badge, Cmd, Dialog, Callout } from './ui';
import { matchTrouble } from './trouble';

interface Opts { confirm?: boolean; warning?: ReactNode; typeConfirm?: string; drawer?: boolean; quiet?: boolean }
interface Pending { id: string; args: A; opts: Opts; resolve: (v: any) => void; reject: (e: any) => void }

let setPending: (p: Pending | null) => void = () => {};

export function runAction<T = any>(id: string, args: A = {}, opts: Opts = {}): Promise<T> {
  const def = ACTIONS[id];
  if (!def) return Promise.reject(new Error('unknown action ' + id));
  const needs = opts.confirm || def.risk === 'destructive' || def.privilege === 'root';
  if (needs) return new Promise((resolve, reject) => setPending({ id, args, opts, resolve, reject }));
  return exec(id, args, undefined, opts);
}

async function exec(id: string, args: A, password: string | undefined, opts: Opts) {
  const def = ACTIONS[id];
  try {
    const r = await post(`/actions/${id}`, { args, password });
    if (def.job && opts.drawer !== false) jobDrawer.set(r.jobId);
    if (opts.quiet) { /* the caller shows the result */ }
    else if (r.failed) toast('err', `${L(def.title)} ${tr('실패', 'failed')}: ${r.failed}`, def.cli(args));
    else toast('ok', `${L(def.title)}${def.job ? tr(' 시작', ' started') : tr(' 완료', ' done')}`, def.cli(args));
    return r.result ?? r;
  } catch (e) {
    const err = e as ApiError;
    const hint = matchTrouble(err.message);
    toast('err', `${L(def.title)} ${tr('실패', 'failed')}: ${err.message}${hint ? `  → ${tr('트러블슈팅', 'Troubleshooting')}: ${L(hint.title)}` : ''}`, def.cli(args));
    throw e;
  }
}

/** Mounted once in App: renders the confirm dialog. */
export function ActionHost() {
  const [p, setP] = useState<Pending | null>(null);
  const [pw, setPw] = useState('');
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  setPending = (x) => { setP(x); setPw(''); setTyped(''); setErr(''); setBusy(false); };
  if (!p) return null;
  const def = ACTIONS[p.id];
  const helper = statusStore.get()?.helper ?? 'password';
  const needPw = def.privilege === 'root' && helper === 'password';
  const ok = (!needPw || pw.length > 0) && (!p.opts.typeConfirm || typed === p.opts.typeConfirm);
  const close = () => { p.reject(new Error('cancelled')); setP(null); };
  const go_ = async () => {
    setBusy(true); setErr('');
    try { const r = await exec(p.id, p.args, needPw ? pw : undefined, p.opts); setPw(''); p.resolve(r); setP(null); }
    catch (e) { setPw(''); setErr((e as Error).message); setBusy(false); }
  };
  return (
    <Dialog title={L(def.title)} onClose={close} footer={<>
      <button className="btn" onClick={close}>{tr('취소', 'Cancel')}</button>
      <button className={'btn ' + (def.risk === 'destructive' ? 'danger solid' : 'primary')} disabled={!ok || busy} onClick={go_}>{busy ? <Loader2 className="spin" /> : null}{def.risk === 'destructive' ? tr('삭제 실행', 'Delete') : tr('실행', 'Run')}</button>
    </>}>
      <div className="row">
        <Badge kind={def.privilege === 'root' ? 'warn' : 'info'} icon={def.privilege === 'root' ? <Lock /> : <Terminal />}>{def.privilege === 'root' ? tr('관리자(root) 권한', 'Administrator (root)') : 'Docker socket'}</Badge>
        <Badge kind={def.risk === 'destructive' ? 'err' : def.risk === 'change' ? 'warn' : undefined}>{{ read: tr('조회', 'Read only'), change: tr('상태 변경', 'Changes state'), destructive: tr('데이터 삭제 · 되돌릴 수 없음', 'Deletes data, cannot be undone') }[def.risk]}</Badge>
      </div>
      {p.opts.warning && <Callout kind="warn">{p.opts.warning}</Callout>}
      {def.impact && <div><div className="small muted">{tr('영향 범위', 'Affects')}</div><div className="row mt" style={{ marginTop: 4 }}>{def.impact.map((i) => <Badge key={i}>{i}</Badge>)}</div></div>}
      <div><div className="small muted" style={{ marginBottom: 4 }}>{tr('실행될 명령', 'Command to run')}</div><Cmd cmd={def.cli(p.args)} api={def.api?.(p.args)} /></div>
      {needPw && <label className="field">{tr('sudo 비밀번호', 'sudo password')}<input className="input" type="password" autoFocus autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && ok && go_()} />
        <span className="hint">{tr('이 작업 한 번에만 사용하고 즉시 폐기합니다. 저장·기록하지 않습니다. (설정 → 권한 방식에서 helper 설치 시 생략 가능)', 'Used for this action only and discarded right away; never stored or logged. (Not needed once the helper is installed under Settings → Privileges.)')}</span></label>}
      {p.opts.typeConfirm && <label className="field">{tr('확인을 위해 다음을 입력하세요:', 'To confirm, type:')} <code>{p.opts.typeConfirm}</code><input className="input" value={typed} onChange={(e) => setTyped(e.target.value)} /></label>}
      {err && <Callout kind="err">{err}</Callout>}
    </Dialog>
  );
}

export interface StepEv { id: string; status: string; title?: string; cmd?: string; ms?: number }
export function useJob(jobId: string | null) {
  const [log, setLog] = useState('');
  const [steps, setSteps] = useState<Record<string, StepEv>>({});
  const [end, setEnd] = useState<{ status: string; exitCode?: number; error?: string } | null>(null);
  useEffect(() => { setLog(''); setSteps({}); setEnd(null); }, [jobId]);
  useWs(jobId ? `/jobs/${jobId}` : null, (m) => {
    if (m.type === 'snapshot') { setLog(m.log); setSteps(Object.fromEntries(m.steps.map((s: StepEv) => [s.id, s]))); }
    else if (m.type === 'log') setLog((l) => (l + m.data).slice(-300_000));
    else if (m.type === 'step') setSteps((s) => ({ ...s, [m.step.id]: m.step }));
    else if (m.type === 'end') setEnd(m);
  });
  return { log, steps, end };
}

export function LogBox({ text, max = 420 }: { text: string; max?: number }) {
  const ref = useRef<HTMLPreElement>(null);
  const stick = useRef(true);
  useEffect(() => { const el = ref.current; if (el && stick.current) el.scrollTop = el.scrollHeight; }, [text]);
  return <pre ref={ref} className="log" style={{ maxHeight: max }} onScroll={(e) => { const el = e.currentTarget; stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40; }}>{text || ' '}</pre>;
}

export function JobDrawer() {
  const id = jobDrawer.use();
  const { log, steps, end } = useJob(id);
  if (!id) return null;
  const layers = steps.layers?.title ? (() => { try { return JSON.parse(steps.layers.title!); } catch { return null; } })() : null;
  const hint = end?.status === 'failed' ? matchTrouble(log + ' ' + (end.error ?? '')) : null;
  return (
    <aside className="drawer" aria-label={tr('작업 로그', 'Action log')}>
      <div className="dh">
        {!end ? <Loader2 className="spin" /> : end.status === 'success' ? <CheckCircle2 color="var(--ok)" /> : <XCircle color="var(--err)" />}
        <b style={{ flex: 1 }}>{tr('작업', 'Action')} {end ? ({ success: tr('성공', 'succeeded'), failed: tr('실패', 'failed'), cancelled: tr('취소됨', 'cancelled') } as any)[end.status] ?? end.status : tr('진행 중', 'running')}</b>
        {!end && <button className="btn sm danger" onClick={() => post(`/jobs/${id}/cancel`)}><Square />{tr('취소', 'Cancel')}</button>}
        <button className="btn ghost icon" onClick={() => jobDrawer.set(null)} aria-label={tr('닫기', 'Close')}><X /></button>
      </div>
      <div className="db">
        {layers && <LayerProgress layers={layers} />}
        <LogBox text={log} max={9999} />
        {end?.error && <Callout kind="err">{end.error}</Callout>}
        {hint && <Callout kind="info" title={tr('관련 트러블슈팅:', 'Related troubleshooting:')}><a href={`#/troubleshooting/${hint.id}`} onClick={() => jobDrawer.set(null)}>{L(hint.title)}</a></Callout>}
      </div>
    </aside>
  );
}

/** Pull progress per layer — shows that an image is a stack of independently downloaded layers. */
export function LayerProgress({ layers }: { layers: Record<string, { status: string; current?: number; total?: number }> }) {
  const ids = Object.keys(layers).filter((k) => !/^[a-z]+$/.test(k) || k.length > 8);
  return (
    <div className="col" style={{ gap: 4 }}>
      <div className="small muted">{tr(`레이어별 진행률 (${ids.length} layers · 병렬 다운로드)`, `Per-layer progress (${ids.length} layers, parallel download)`)}</div>
      {ids.map((k) => {
        const l = layers[k]; const done = /complete|exists|Already/i.test(l.status);
        const pct = done ? 100 : l.total ? (100 * (l.current ?? 0)) / l.total : 0;
        return <div key={k} className="row" style={{ flexWrap: 'nowrap' }}><code className="small" style={{ width: 110 }}>{k}</code><div className="meter" style={{ flex: 1 }}><i style={{ width: pct + '%', background: done ? 'var(--ok)' : undefined }} /></div><span className="small muted ellipsis" style={{ width: 130 }}>{l.status}</span></div>;
      })}
    </div>
  );
}

export function HelpLink({ id, children }: { id: string; children: ReactNode }) {
  return <button className="btn sm ghost" onClick={() => go('troubleshooting/' + id)}><LifeBuoy />{children}</button>;
}

export { ShieldAlert };

/** Resolve when a background job ends (used by guided flows that chain actions). */
export async function waitJob(jobId: string, timeoutMs = 15 * 60_000) {
  const t0 = Date.now();
  for (;;) {
    const j = await get<any>(`/jobs/${jobId}`);
    if (j.status && !['running', 'queued'].includes(j.status)) { if (j.status !== 'success') throw new Error(j.error || `job ${j.status}`); return j; }
    if (Date.now() - t0 > timeoutMs) throw new Error('timeout');
    await new Promise((r) => setTimeout(r, 1000));
  }
}
