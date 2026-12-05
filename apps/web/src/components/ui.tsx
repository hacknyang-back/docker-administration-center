import { useState, type ReactNode, useEffect } from 'react';
import { Copy, Check, Info, AlertTriangle, XCircle, CheckCircle2, X, Download, Server, BookOpen, ShieldAlert, Power } from 'lucide-react';
import { useT, t } from '../lib/i18n';
import { go, useStatus, refreshStatus, learnPanel, type Status } from '../lib/state';
import { post } from '../lib/api';

export function Logo({ mono, className }: { mono?: boolean; className?: string }) {
  const c = mono ? 'currentColor' : '#2496ED';
  return (
    <svg viewBox="0 0 284 268" className={className} aria-hidden="true">
      <g fill={c} stroke={c} strokeWidth="6" strokeLinejoin="round">
        <polygon points="4,4 100,58 12,112" /><polygon points="280,4 184,58 272,112" />
        <ellipse cx="142" cy="162" rx="139" ry="102" stroke="none" />
      </g>
      <g fill={mono ? 'currentColor' : '#1B5E96'} opacity={mono ? 0.5 : 1}><polygon points="22,30 66,58 32,82" /><polygon points="262,30 218,58 252,82" /></g>
      <rect x="36" y="102" width="212" height="94" rx="28" fill="#0A1626" />
      <g fill="none" stroke="#DDFBF5" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round"><polyline points="66,128 96,150 66,172" /><line x1="122" y1="172" x2="166" y2="172" /></g>
    </svg>
  );
}
/** HackNyang cat with a mood shown on its terminal screen. */
export function Cat({ mood = 'ok', className = 'cat' }: { mood?: 'ok' | 'happy' | 'sad' | 'think'; className?: string }) {
  const face = { ok: <><polyline points="66,128 96,150 66,172" /><line x1="122" y1="172" x2="166" y2="172" /></>, happy: <><path d="M70 160 q20 -26 40 0" /><path d="M174 160 q20 -26 40 0" /></>, sad: <><line x1="72" y1="152" x2="108" y2="152" /><line x1="176" y1="152" x2="212" y2="152" /><path d="M120 182 q22 -14 44 0" /></>, think: <><circle cx="96" cy="150" r="5" fill="#DDFBF5" /><circle cx="142" cy="150" r="5" fill="#DDFBF5" /><circle cx="188" cy="150" r="5" fill="#DDFBF5" /></> }[mood];
  return (
    <svg viewBox="0 0 284 268" className={className} aria-hidden="true">
      <g fill="#2496ED" stroke="#2496ED" strokeWidth="6" strokeLinejoin="round"><polygon points="4,4 100,58 12,112" /><polygon points="280,4 184,58 272,112" /><ellipse cx="142" cy="162" rx="139" ry="102" stroke="none" /></g>
      <g fill="#1B5E96"><polygon points="22,30 66,58 32,82" /><polygon points="262,30 218,58 252,82" /></g>
      <rect x="36" y="102" width="212" height="94" rx="28" fill="#0A1626" />
      <g fill="none" stroke="#DDFBF5" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round">{face}</g>
    </svg>
  );
}
export function CatTip({ children, mood }: { children: ReactNode; mood?: 'ok' | 'happy' | 'sad' | 'think' }) {
  return <div className="cat-tip"><Cat mood={mood} className="" /><div className="bubble">{children}</div></div>;
}

export function Badge({ kind, children, icon }: { kind?: 'ok' | 'warn' | 'err' | 'info' | 'concept' | 'real'; children: ReactNode; icon?: ReactNode }) {
  return <span className={'badge ' + (kind ?? '')}>{icon}{children}</span>;
}
export const ConceptBadge = () => <Badge kind="concept">{t('c.concept')}</Badge>;
export const RealBadge = () => <Badge kind="real"><span className="dot ok" style={{ width: 6, height: 6, boxShadow: 'none' }} />{t('c.real')}</Badge>;

export function Card({ title, extra, children, className, icon, pad = true }: { title?: ReactNode; extra?: ReactNode; children?: ReactNode; className?: string; icon?: ReactNode; pad?: boolean }) {
  return (
    <section className={'card ' + (className ?? '')}>
      {(title || extra) && <div className="card-h">{icon}{typeof title === 'string' ? <h3 title={title}>{title}</h3> : title}{extra}</div>}
      <div className={pad ? 'card-b' : ''}>{children}</div>
    </section>
  );
}

export function PageHead({ title, desc, actions, learn }: { title: ReactNode; desc?: ReactNode; actions?: ReactNode; learn?: string[] }) {
  useT();
  return (
    <div className="page-head">
      <div className="title"><h1>{title}</h1>{desc && <p>{desc}</p>}</div>
      <div className="actions">{actions}{learn && <button className="btn ghost" onClick={() => learnPanel.set(learn)}><BookOpen />{t('c.learnHere')}</button>}</div>
    </div>
  );
}

export function CopyBtn({ text, className = 'copy' }: { text: string; className?: string }) {
  const [ok, setOk] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); } catch { const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); }
    setOk(true); setTimeout(() => setOk(false), 1200);
  };
  return <button className={className} onClick={copy} aria-label={t('c.copy')} title={t('c.copy')}>{ok ? <Check /> : <Copy />}</button>;
}

/** Break long CLI at option boundaries with `\` (never mid-word). */
export function prettyCmd(cmd: string, width = 88) {
  return cmd.split('\n').map((line) => {
    if (line.length <= width) return line;
    const parts = line.match(/(?:'[^']*'|"[^"]*"|\S)+/g) ?? [line];
    const out: string[] = []; let cur = '';
    for (const p of parts) {
      const open = (cur.match(/\$\(/g) ?? []).length > (cur.match(/\)/g) ?? []).length;
      if (cur && !open && p.startsWith('-') && (cur + ' ' + p).length > width) { out.push(cur + ' \\'); cur = '  ' + p; }
      else cur = cur ? cur + ' ' + p : p;
    }
    out.push(cur);
    return out.join('\n');
  }).join('\n');
}

export function Cmd({ cmd, api, prompt = true, wrap = true }: { cmd: string; api?: string; prompt?: boolean; wrap?: boolean }) {
  const text = wrap ? prettyCmd(cmd) : cmd;
  return (
    <div className="cmd">
      {api && <div><span className="lbl">[Engine API]</span>{api}</div>}
      {api && <div className="lbl" style={{ marginTop: 4 }}>[대응 CLI]</div>}
      {(() => { let inDoc = false; return text.split('\n').map((l, i) => { const showP = prompt && !inDoc && !l.startsWith('  ') && !l.startsWith('#'); if (/<<\s*'?EOF/.test(l)) inDoc = true; else if (l.trim() === 'EOF') inDoc = false; return <div key={i}>{showP ? <span className="p">$ </span> : null}{l}</div>; }); })()}
      <CopyBtn text={cmd} />
    </div>
  );
}

export function Callout({ kind = 'info', children, title }: { kind?: 'info' | 'warn' | 'err' | 'ok'; children: ReactNode; title?: ReactNode }) {
  const I = { info: Info, warn: AlertTriangle, err: XCircle, ok: CheckCircle2 }[kind];
  return <div className={'callout ' + kind}><I /><div>{title && <b>{title} </b>}{children}</div></div>;
}

export function Empty({ title, children, mood = 'think' }: { title: ReactNode; children?: ReactNode; mood?: 'ok' | 'happy' | 'sad' | 'think' }) {
  return <div className="empty"><Cat mood={mood} /><h3>{title}</h3>{children}</div>;
}

export function Dialog({ title, children, footer, onClose, wide }: { title: ReactNode; children: ReactNode; footer?: ReactNode; onClose: () => void; wide?: boolean }) {
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, [onClose]);
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={'dialog' + (wide ? ' wide' : '')} role="dialog" aria-modal="true">
        <div className="dh"><h2>{title}</h2><button className="btn ghost icon" onClick={onClose} aria-label={t('c.close')}><X /></button></div>
        <div className="db">{children}</div>
        {footer && <div className="df">{footer}</div>}
      </div>
    </div>
  );
}

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: [T, ReactNode][]; value: T; onChange: (v: T) => void }) {
  return <div className="tabs" role="tablist">{tabs.map(([k, l]) => <button key={k} role="tab" aria-selected={k === value} className={k === value ? 'on' : ''} onClick={() => onChange(k)}>{l}</button>)}</div>;
}

export function Kpi({ label, value, sub, onClick }: { label: ReactNode; value: ReactNode; sub?: ReactNode; onClick?: () => void }) {
  return <div className="card kpi" onClick={onClick} style={onClick ? { cursor: 'pointer' } : undefined}><span className="l">{label}</span><span className="v">{value}</span>{sub && <span className="s">{sub}</span>}</div>;
}
export function Meter({ pct, label }: { pct: number; label?: string }) {
  const p = Math.max(0, Math.min(100, pct || 0));
  return <div className={'meter' + (p > 90 ? ' err' : p > 75 ? ' warn' : '')} role="meter" aria-valuenow={Math.round(p)} aria-label={label}><i style={{ width: p + '%' }} /></div>;
}

export function StateBadge({ state, health }: { state: string; health?: string }) {
  const k = state === 'running' ? (health === 'unhealthy' ? 'err' : 'ok') : state === 'paused' || state === 'restarting' ? 'warn' : state === 'dead' ? 'err' : undefined;
  return <Badge kind={k}><span className={'dot ' + (k ?? '')} style={{ width: 6, height: 6, boxShadow: 'none' }} />{state}{health ? ` · ${health}` : ''}</Badge>;
}

/** Simple SVG line chart for live series. */
export function Spark({ data, max, height = 60, color = 'var(--dac-primary)', label, fmt = (v: number) => v.toFixed(1) }: { data: number[]; max?: number; height?: number; color?: string; label?: string; fmt?: (v: number) => string }) {
  const W = 300; const m = max ?? Math.max(1, ...data) * 1.15;
  const pts = data.map((v, i) => `${(i / Math.max(1, data.length - 1)) * W},${height - (v / m) * (height - 4) - 2}`).join(' ');
  const last = data[data.length - 1];
  return (
    <div>
      {label && <div className="row small"><span className="muted">{label}</span><span className="spacer" /><b className="mono">{last !== undefined ? fmt(last) : '—'}</b></div>}
      <svg viewBox={`0 0 ${W} ${height}`} preserveAspectRatio="none" style={{ width: '100%', height }} role="img" aria-label={label}>
        <line x1="0" y1={height - 1} x2={W} y2={height - 1} stroke="var(--border)" />
        {data.length > 1 && <><polyline points={`0,${height} ${pts} ${W},${height}`} fill={color} opacity=".12" stroke="none" /><polyline points={pts} fill="none" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke" /></>}
      </svg>
    </div>
  );
}

export function JsonView({ data, max = 600 }: { data: unknown; max?: number }) {
  return <pre className="log json" style={{ maxHeight: max }}>{JSON.stringify(data, null, 2)}</pre>;
}

/** Docker-dependent screens show this instead of being disabled. */
export function NeedDocker({ children }: { children: ReactNode }) {
  const s = useStatus();
  useT();
  if (!s) return <div className="empty">{t('c.loading')}</div>;
  if (s.engine === 'ok') return <>{children}</>;
  return <DockerGate s={s} />;
}
export function DockerGate({ s }: { s: Status }) {
  const [busy, setBusy] = useState(false);
  if (s.engine === 'no-permission') return (
    <Card><div className="empty"><Cat mood="sad" /><h3>{t('noPerm.title')}</h3>
      <p style={{ maxWidth: 620 }}>{t('noPerm.body')} 로그아웃 후 다시 로그인하거나, DAC를 <code>sg docker</code>로 다시 시작하면 됩니다.</p>
      <div className="row">
        {s.group.member && <button className="btn primary" disabled={busy} onClick={async () => { setBusy(true); await post('/system/relaunch').catch(() => {}); setTimeout(() => location.reload(), 3500); }}><Power />DAC 재시작 (sg docker)</button>}
        <button className="btn" onClick={() => go('troubleshooting/socket-permission')}><ShieldAlert />원인 알아보기</button>
      </div>
      <Cmd cmd={'newgrp docker   # 현재 셸에만 적용\nsg docker -c ./run.sh'} />
    </div></Card>
  );
  if (s.engine === 'stopped') return (
    <Card><div className="empty"><Cat mood="sad" /><h3>{t('stopped.title')}</h3><p className="small mono">{s.detail}</p>
      <div className="row"><button className="btn primary" onClick={() => go('install/manage')}><Server />서비스 관리</button><button className="btn" onClick={() => refreshStatus(true)}>{t('c.refresh')}</button></div>
      <Cmd cmd="sudo systemctl start docker" /></div></Card>
  );
  return (
    <Card><div className="empty"><Cat mood="think" /><h3>{t('needDocker.title')}</h3><p>{t('needDocker.body')}</p>
      <div className="row"><button className="btn primary" onClick={() => go('install')}><Download />{t('needDocker.go')}</button><button className="btn" onClick={() => go('learn')}><BookOpen />Learning Center</button></div></div></Card>
  );
}

export function Field({ label, hint, children }: { label: ReactNode; hint?: ReactNode; children: ReactNode }) {
  return <label className="field">{label}{children}{hint && <span className="hint">{hint}</span>}</label>;
}

export function KV({ rows }: { rows: [ReactNode, ReactNode][] }) {
  return <table className="t" style={{ border: 0 }}><tbody>{rows.map(([k, v], i) => <tr key={i}><td className="muted nowrap" style={{ width: '1%', paddingLeft: 0 }}>{k}</td><td style={{ wordBreak: 'break-all' }}>{v ?? '—'}</td></tr>)}</tbody></table>;
}
