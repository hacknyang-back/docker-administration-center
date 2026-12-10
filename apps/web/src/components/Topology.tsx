// Real topology drawn only from Engine state (GET /api/topology), refreshed on Docker events.
// Three kinds of lines are kept visually distinct:
//   Docker fact (network membership, mounts, ports)  — solid, from inspect
//   config evidence (env / bind-mounted file / cmd)  — dashed amber, "unverified"
//   verified communication (TCP probe from the source container's netns) — solid green / red on failure
import { useEffect, useRef, useState } from 'react';
import { Network, Radio, FileCode2 } from 'lucide-react';
import { useApi, useWs, resumeEvents } from '../lib/api';
import { go } from '../lib/state';
import { Badge, Card, RealBadge, Cmd } from './ui';
import { runAction } from './actions';

type C = { id: string; name: string; image: string; state: string; health?: string; project?: string; service?: string; number?: string; workingDir?: string; configFiles?: string;
  networks: { name: string; ip: string }[]; mounts: { type: string; name?: string; source: string; dest: string; rw: boolean }[]; ports: { host: string; target: string }[] };
type Hint = { from: string; to: string; host: string; port?: string; via: 'env' | 'file' | 'cmd'; where: string; text?: string };
type Topo = { at: number; containers: C[]; networks: { name: string; driver: string; internal: boolean; project?: string; subnet?: string }[]; hints: Hint[] };
type Probe = { ok?: boolean; running?: boolean; out?: string; at?: number };

const probes = new Map<string, Probe>(); // survives page changes; keyed by source container *id* so a recreated container is unverified again
const pkey = (c: C | undefined, h: Hint) => `${c?.id}|${h.host}|${h.port}`;
const stateColor = (c: C) => c.health === 'unhealthy' || c.state === 'dead' ? 'var(--err)' : c.state === 'running' ? 'var(--ok)' : ['restarting', 'paused', 'created'].includes(c.state) ? 'var(--warn)' : 'var(--muted)';

/** All real projects (or one, with `project`), live. */
export function Topology({ project, onOpen }: { project?: string; onOpen?: (c: C) => void }) {
  const { data, reload, error } = useApi<Topo>('/topology', 15000);
  const t = useRef<ReturnType<typeof setTimeout>>(undefined);
  useWs('/events', (e) => { if (['container', 'network', 'volume'].includes(e?.Type)) { clearTimeout(t.current); t.current = setTimeout(reload, 700); } }, resumeEvents);
  const [, bump] = useState(0);
  useEffect(() => () => clearTimeout(t.current), []);
  if (error) return <Card title="실제 토폴로지"><p className="small muted">{error.message}</p></Card>;
  if (!data) return <Card title="실제 토폴로지"><p className="small muted">Engine에서 읽는 중…</p></Card>;
  const groups = new Map<string, C[]>();
  for (const c of data.containers) { const k = c.project ?? ''; if (project !== undefined && k !== project) continue; groups.set(k, [...(groups.get(k) ?? []), c]); }
  const keys = [...groups.keys()].sort((a, b) => (a ? 0 : 1) - (b ? 0 : 1) || a.localeCompare(b));
  const probe = async (h: Hint) => {
    const src = data.containers.find((c) => c.name === h.from); const k = pkey(src, h);
    probes.set(k, { running: true }); bump((n) => n + 1);
    try { const r: any = await runAction('network.test', { network: `container:${h.from}`, kind: 'tcp', target: h.host, port: h.port }, { quiet: true }); probes.set(k, { ok: r.ok, out: r.out, at: Date.now() }); }
    catch (e) { probes.set(k, { ok: false, out: (e as Error).message, at: Date.now() }); }
    bump((n) => n + 1);
  };
  return (
    <div className="col" style={{ gap: 16 }}>
      {!keys.length && <Card title="실제 토폴로지" extra={<RealBadge />}><p className="small muted">{project ? `프로젝트 ${project}의 컨테이너가 없습니다 (up 하면 여기에 나타납니다).` : '컨테이너가 없습니다.'}</p></Card>}
      {keys.map((k) => <Block key={k} project={k} cs={groups.get(k)!} topo={data} onProbe={probe} onOpen={onOpen} />)}
      <p className="small muted">실선 = Docker 사실(inspect) · <span style={{ color: 'var(--warn)' }}>점선 = 설정 파일·환경 변수 근거(미검증)</span> · <span style={{ color: 'var(--ok)' }}>초록 = TCP 포트 연결 성공(앱 정상 동작은 별도 확인)</span> · <span style={{ color: 'var(--err)' }}>빨강 = 연결 실패</span> · 갱신 {new Date(data.at).toLocaleTimeString()} (Docker 이벤트 시 자동)</p>
    </div>
  );
}

const COL = 230, BOX_W = 200;
function Block({ project, cs, topo, onProbe, onOpen }: { project: string; cs: C[]; topo: Topo; onProbe: (h: Hint) => void; onOpen?: (c: C) => void }) {
  const svcKey = (c: C) => c.service ?? c.name;
  const byS = (s: string) => cs.filter((c) => svcKey(c) === s).sort((a, b) => a.name.localeCompare(b.name));
  const netNames = [...new Set(cs.flatMap((c) => c.networks.map((n) => n.name)))].sort((a, b) => Number(!topo.networks.find((n) => n.name === a)?.project) - Number(!topo.networks.find((n) => n.name === b)?.project) || a.localeCompare(b));
  const names = new Set(cs.map((c) => c.name));
  const hints = topo.hints.filter((h) => names.has(h.from));
  // one drawn edge per service pair + host:port (replicas share it)
  const edges = [...new Map(hints.map((h) => { const a = svcKey(cs.find((c) => c.name === h.from)!); const tc = topo.containers.find((c) => c.name === h.to); return [`${a}>${tc ? svcKey(tc) : h.to}|${h.host}:${h.port}`, { h, a, b: tc ? svcKey(tc) : h.to }]; })).values()];
  // order columns by request flow (entry → backend): rank = longest chain of evidence edges reaching the service
  const all = [...new Set(cs.map(svcKey))];
  const pairs = edges.filter((e) => all.includes(e.b) && e.a !== e.b);
  const rank = new Map(all.map((s) => [s, 0]));
  for (let i = 0; i < all.length; i++) for (const e of pairs) if (rank.get(e.b)! <= rank.get(e.a)!) rank.set(e.b, rank.get(e.a)! + 1); // ≤ n passes; cycles just stop growing
  const svcs = all.sort((a, b) => rank.get(a)! - rank.get(b)! || a.localeCompare(b));
  const inner = pairs;
  const W = Math.max(svcs.length * COL, 480), cx = (i: number) => (W - svcs.length * COL) / 2 + i * COL + COL / 2;
  const lvl = (e: { a: string; b: string }) => Math.abs(svcs.indexOf(e.a) - svcs.indexOf(e.b));
  const A = inner.length ? 36 + 26 * Math.max(...inner.map(lvl)) : 10;
  const maxRep = Math.max(...svcs.map((s) => byS(s).length)); const maxPorts = Math.max(...svcs.map((s) => new Set(byS(s).flatMap((c) => c.ports.map((p) => p.host + p.target))).size));
  const Hs = 52 + maxRep * 20 + maxPorts * 17;
  const mountsOf = (s: string) => [...new Map(byS(s).flatMap((c) => c.mounts).map((m) => [m.type + (m.name ?? m.source) + m.dest, m])).values()];
  const maxM = Math.max(0, ...svcs.map((s) => mountsOf(s).length));
  const NY = A + Hs + 26 + maxM * 19 + (maxM ? 12 : 0);
  const NS = 46; // per network: label line + bus
  const H = NY + netNames.length * NS;
  const cfg = cs.find((c) => c.configFiles);
  const run = cs.filter((c) => c.state === 'running').length;
  const status = (h: Hint) => probes.get(pkey(cs.find((c) => c.name === h.from), h));
  const eColor = (h: Hint) => { const p = status(h); return p?.ok ? 'var(--ok)' : p && !p.running ? 'var(--err)' : 'var(--warn)'; };
  return (
    <Card title={<span className="row"><Network size={16} />{project ? <>Compose 프로젝트 <b>{project}</b></> : 'Compose 밖 컨테이너 (docker run 등)'}</span>}
      extra={<span className="row"><Badge kind={run === cs.length ? 'ok' : run ? 'warn' : undefined}>{run}/{cs.length} running</Badge><RealBadge /></span>}>
      {cfg && <div className="row small mb" style={{ minWidth: 0 }}><FileCode2 size={14} /><code className="ellipsis" title={cfg.configFiles} style={{ flex: 1, minWidth: 0 }}>{cfg.configFiles}</code>{onOpen && <button className="btn sm" onClick={() => onOpen(cfg)}>Compose Studio에서 열기</button>}</div>}
      <div style={{ overflowX: 'auto' }}>
        <svg viewBox={`0 0 ${W} ${H}`} width={W} style={{ maxWidth: '100%', height: 'auto', display: 'block', margin: '0 auto' }} role="img" aria-label={`토폴로지 ${project || 'standalone'}`}>
          <defs>{['ok', 'warn', 'err'].map((k) => <marker key={k} id={`ar-${k}-${project}`} markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" style={{ fill: `var(--${k})` }} /></marker>)}</defs>
          {/* app-communication edges above the boxes */}
          {inner.map((e, k) => {
            const i = svcs.indexOf(e.a), j = svcs.indexOf(e.b), dir = j > i ? 1 : -1;
            const x1 = cx(i) + dir * 30, x2 = cx(j) - dir * 30, top = A - 18 - 26 * (lvl(e) - 1) - (k % 2) * 6;
            const p = status(e.h), col = eColor(e.h), mk = p?.ok ? 'ok' : p && !p.running ? 'err' : 'warn';
            return <g key={k}><title>{`${e.h.from} → ${e.h.host}:${e.h.port ?? '?'} · 근거: ${e.h.via} ${e.h.where}`}</title>
              <path d={`M${x1} ${A} C ${x1} ${top}, ${x2} ${top}, ${x2} ${A - 2}`} fill="none" style={{ stroke: col }} strokeWidth={2} strokeDasharray={p?.ok || (p && !p.running) ? undefined : '6 4'} markerEnd={`url(#ar-${mk}-${project})`} />
              <text x={(x1 + x2) / 2} y={top + 8} textAnchor="middle" style={{ stroke: 'var(--surface)', strokeWidth: 4, paintOrder: 'stroke', fontSize: 11.5, fontWeight: 650, fill: col, fontFamily: 'var(--mono)' }}>{e.h.host}:{e.h.port ?? '?'}{p?.ok ? ' ✓' : p && !p.running ? ' ✗' : ''}</text></g>;
          })}
          {/* network buses (drawn after the vertical drops so they sit on top) */}
          {svcs.map((s, i) => { const nets = new Set(byS(s).flatMap((c) => c.networks.map((n) => n.name))); const last = Math.max(-1, ...netNames.map((n, k) => (nets.has(n) ? k : -1)));
            return last >= 0 && <line key={s} x1={cx(i) - BOX_W / 2 + 14} y1={A + Hs} x2={cx(i) - BOX_W / 2 + 14} y2={NY + last * NS + 27} style={{ stroke: 'var(--border-strong)' }} strokeWidth={2} />; })}
          {netNames.map((n, k) => { const net = topo.networks.find((x) => x.name === n); const ext = !project || net?.project !== project; const y = NY + k * NS + 16;
            return <g key={n}><text x={8} y={y - 4} style={{ stroke: 'var(--surface)', strokeWidth: 4, paintOrder: 'stroke', fontSize: 11.5, fontWeight: 650, fill: 'var(--text-2)', fontFamily: 'var(--mono)' }}>⌁ {n}{net?.internal ? ' · internal' : ''}{ext && project ? ' · 외부 네트워크' : ''} · {net?.driver}{net?.subnet ? ' · ' + net.subnet : ''}</text>
              <rect x={4} y={y} width={W - 8} height={22} rx={11} style={{ fill: 'var(--warn-bg)', stroke: 'var(--warn)' }} strokeWidth={1} />
              {svcs.map((s, i) => { const ips = byS(s).flatMap((c) => c.networks.filter((x) => x.name === n).map((x) => x.ip)).filter(Boolean); const on = byS(s).some((c) => c.networks.some((x) => x.name === n));
                return on && <g key={s}><circle cx={cx(i) - BOX_W / 2 + 14} cy={y + 11} r={5} style={{ fill: 'var(--warn)' }} /><text x={cx(i) - BOX_W / 2 + 24} y={y + 15} style={{ fontSize: 10.5, fill: 'var(--text-2)', fontFamily: 'var(--mono)' }}>{ips.length === 1 ? ips[0] : ips.length ? `${ips.length} IPs` : ''}</text></g>; })}</g>; })}
          {svcs.map((s, i) => {
            const reps = byS(s), x = cx(i) - BOX_W / 2, ports = [...new Map(reps.flatMap((c) => c.ports).map((p) => [p.host + p.target, p])).values()];
            const worst = reps.find((c) => stateColor(c) === 'var(--err)') ?? reps.find((c) => c.state !== 'running') ?? reps[0];
            return <g key={s}>
              <rect x={x} y={A} width={BOX_W} height={Hs} rx={12} style={{ fill: 'var(--surface)', stroke: stateColor(worst) }} strokeWidth={2} />
              <text x={x + 12} y={A + 21} style={{ fontSize: 14.5, fontWeight: 700, fill: 'var(--text)' }}>{s}{reps.length > 1 ? ` ×${reps.length}` : ''}</text>
              <text x={x + 12} y={A + 38} style={{ fontSize: 11, fill: 'var(--muted)', fontFamily: 'var(--mono)' }}>{reps[0].image.length > 28 ? reps[0].image.slice(0, 27) + '…' : reps[0].image}</text>
              {reps.map((c, r) => <g key={c.id} style={{ cursor: 'pointer' }} onClick={() => go(`containers/${c.name}`)}><title>{`${c.name} · ${c.state}${c.health ? ' (' + c.health + ')' : ''}`}</title>
                <circle cx={x + 18} cy={A + 52 + r * 20} r={5} style={{ fill: stateColor(c) }} />
                <text x={x + 28} y={A + 56 + r * 20} style={{ fontSize: 11.5, fill: 'var(--text-2)', fontFamily: 'var(--mono)' }}>{c.number ? `#${c.number}` : c.name.length > 16 ? c.name.slice(0, 15) + '…' : c.name} {c.health && c.health !== 'healthy' ? c.health : c.state}{c.health === 'healthy' ? ' ♥' : ''}</text></g>)}
              {ports.map((p, r) => <text key={r} x={x + 12} y={A + 56 + reps.length * 20 + r * 17} style={{ fontSize: 11, fontWeight: 600, fill: 'var(--info)', fontFamily: 'var(--mono)' }}>⇄ {p.host}→{p.target}</text>)}
              {mountsOf(s).map((m, r) => { const label = `${m.type === 'volume' ? '◆ ' + m.name : m.type === 'bind' ? '▸ ' + m.source.split('/').pop() : '○ ' + m.type}→${m.dest}${m.rw ? '' : ' ro'}`;
                return <text key={r} x={x + 26} y={A + Hs + 20 + r * 19} style={{ fontSize: 10.5, fill: m.type === 'volume' ? '#9333EA' : 'var(--text-2)', fontFamily: 'var(--mono)' }}><title>{`${m.type} ${m.name ?? ''} ${m.source} → ${m.dest}`}</title>{label.length > 30 ? label.slice(0, 29) + '…' : label}</text>; })}
            </g>;
          })}
        </svg>
      </div>
      {edges.length > 0 && <div className="table-wrap mt"><table className="t stack"><thead><tr><th>통신 (설정 근거)</th><th>근거</th><th>상태</th><th><span className="sr-only">TCP 확인</span></th></tr></thead><tbody>
        {edges.map(({ h, a, b }, k) => { const p = status(h); return <tr key={k}>
          <td className="mono small cell-name">{a} → {b} <span className="muted">({h.host}:{h.port ?? '?'})</span></td>
          <td className="small" title={h.text} data-label="근거">{h.via === 'env' ? <>환경 변수 <code>{h.where}</code></> : h.via === 'cmd' ? '실행 명령' : <code className="ellipsis" style={{ display: 'inline-block', maxWidth: 260, verticalAlign: 'bottom' }}>{h.where.split('/').slice(-2).join('/')}</code>}</td>
          <td data-label="상태">{p?.running ? <Badge>확인 중…</Badge> : p ? (p.ok ? <Badge kind="ok">TCP 연결 성공</Badge> : <Badge kind="err">연결 실패</Badge>) : <Badge kind="warn">미검증</Badge>}</td>
          <td className="actions"><button className="btn sm" disabled={!h.port || p?.running} title={h.port ? '' : '포트를 알 수 없음'} onClick={() => onProbe(h)}><Radio />TCP 확인</button></td></tr>; })}
      </tbody></table></div>}
      {edges.length > 0 && <p className="small muted mt">TCP 확인은 대상 포트에 연결이 열리는지만 봅니다. 애플리케이션의 응답·인증·데이터가 정상인지는 확인하지 않습니다.</p>}
      {edges.length > 0 && <Cmd cmd={`docker run --rm --network container:${edges[0].h.from} busybox nc -z -w 3 ${edges[0].h.host} ${edges[0].h.port ?? '<port>'}`} />}
    </Card>
  );
}
