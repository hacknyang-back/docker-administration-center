import { useMemo, useState } from 'react';
import { Plus, Play, Square, RotateCw, Pause, Trash2, TerminalSquare, ScrollText, Search, ExternalLink, Zap, Copy, FileCode2, ArrowLeft, Globe } from 'lucide-react';
import { runCli } from '../../../../packages/actions/registry';
import { SCENES } from '../../../../packages/visual/scenes/index';
import { useApi, get, post, shortId, fmtBytes, fmtAgo } from '../lib/api';
import { go, toast } from '../lib/state';
import { PageHead, Card, NeedDocker, StateBadge, Cmd, Dialog, Field, Tabs, KV, JsonView, Badge, Callout, Empty, RealBadge } from '../components/ui';
import { runAction, LogBox } from '../components/actions';
import { ScenePlayer } from '../components/ScenePlayer';
import { XTerm } from '../components/XTerm';
import { LogStream } from '../components/LogStream';
import { StatsPanel } from '../components/StatsPanel';

export default function Containers({ route }: { route: { parts: string[] } }) {
  return <div className="page"><NeedDocker>{route.parts[1] ? <Detail id={route.parts[1]} tab={route.parts[2]} /> : <List />}</NeedDocker></div>;
}

function List() {
  const { data, reload } = useApi<any[]>('/docker/containers/json?all=1', 5000);
  const [q, setQ] = useState('');
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [create, setCreate] = useState(false);
  const rows = useMemo(() => (data ?? []).filter((c) => (c.Names[0] + c.Image + c.State).toLowerCase().includes(q.toLowerCase())), [data, q]);
  const act = async (id: string, a: string, args: any = {}) => { await runAction('container.' + a, { id, name: id, ...args }).catch(() => {}); reload(); };
  const bulk = async (a: string) => { for (const id of sel) await runAction('container.' + a, { id, name: id, force: true }).catch(() => {}); setSel(new Set()); reload(); };
  return (
    <>
      <PageHead title="컨테이너" desc="실행 중인 프로세스와 그 격리 환경. 모든 버튼은 실제 docker 명령(Engine API)으로 실행됩니다." learn={['container-lifecycle', 'port-mapping']}
        actions={<><button className="btn primary" onClick={() => setCreate(true)}><Plus />컨테이너 실행</button></>} />
      <Card pad={false}>
        <div className="row" style={{ padding: 12 }}>
          <div className="row" style={{ flex: 1, maxWidth: 360, position: 'relative' }}><Search size={16} style={{ position: 'absolute', left: 10, color: 'var(--muted)' }} /><input className="input" style={{ paddingLeft: 32 }} placeholder="이름, 이미지, 상태로 필터" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <span className="spacer" />
          {sel.size > 0 && <><span className="small muted">{sel.size}개 선택</span><button className="btn sm" onClick={() => bulk('start')}><Play />시작</button><button className="btn sm" onClick={() => bulk('stop')}><Square />중지</button><button className="btn sm danger" onClick={() => bulk('remove')}><Trash2 />삭제</button></>}
          <button className="btn sm" onClick={() => runAction('container.prune').then(reload).catch(() => {})}>중지된 컨테이너 정리</button>
          <RealBadge />
        </div>
        <div className="table-wrap" style={{ border: 0, borderTop: '1px solid var(--border)', borderRadius: 0 }}>
          <table className="t">
            <thead><tr><th style={{ width: 30 }}><input type="checkbox" aria-label="전체 선택" checked={rows.length > 0 && sel.size === rows.length} onChange={(e) => setSel(e.target.checked ? new Set(rows.map((r) => r.Names[0].slice(1))) : new Set())} /></th><th>이름</th><th>상태</th><th>이미지</th><th>포트</th><th>생성</th><th /></tr></thead>
            <tbody>
              {rows.map((c) => {
                const name = c.Names[0].slice(1); const running = c.State === 'running';
                const health = /\((healthy|unhealthy|health: starting)\)/.exec(c.Status)?.[1];
                return (
                  <tr key={c.Id} className={sel.has(name) ? 'sel' : ''}>
                    <td><input type="checkbox" aria-label={name} checked={sel.has(name)} onChange={(e) => { const s = new Set(sel); e.target.checked ? s.add(name) : s.delete(name); setSel(s); }} /></td>
                    <td><a href={'#/containers/' + name}><b>{name}</b></a><div className="small muted mono">{shortId(c.Id)}{c.Labels?.['com.docker.compose.project'] && <> · compose: {c.Labels['com.docker.compose.project']}</>}{c.Labels?.['com.hacknyang.dac.managed'] && <> · <Badge>DAC 실습</Badge></>}</div></td>
                    <td><StateBadge state={c.State} health={health} /><div className="small muted">{c.Status}</div></td>
                    <td><span className="ellipsis mono small" title={c.Image}>{c.Image}</span></td>
                    <td className="small mono">{(c.Ports ?? []).filter((p: any) => p.PublicPort).map((p: any) => <div key={p.IP + p.PublicPort}>{p.IP === '0.0.0.0' || p.IP === '::' ? '' : p.IP + ':'}{p.PublicPort}→{p.PrivatePort}/{p.Type} {p.IP !== '::' && <a href={`http://127.0.0.1:${p.PublicPort}`} target="_blank" rel="noreferrer" aria-label="열기"><ExternalLink size={12} /></a>}</div>)}</td>
                    <td className="small muted nowrap">{fmtAgo(c.Created * 1000)}</td>
                    <td className="actions">
                      {running ? <button className="btn sm icon" title="중지" aria-label="중지" onClick={() => act(name, 'stop')}><Square /></button> : <button className="btn sm icon" title="시작" aria-label="시작" onClick={() => act(name, 'start')}><Play /></button>}{' '}
                      <button className="btn sm icon" title="재시작" aria-label="재시작" onClick={() => act(name, 'restart')}><RotateCw /></button>{' '}
                      <button className="btn sm icon" title="로그" aria-label="로그" onClick={() => go(`containers/${name}/logs`)}><ScrollText /></button>{' '}
                      <button className="btn sm icon" title="터미널" aria-label="터미널" disabled={!running} onClick={() => go(`containers/${name}/terminal`)}><TerminalSquare /></button>{' '}
                      <button className="btn sm icon danger" title="삭제" aria-label="삭제" onClick={() => act(name, 'remove', { force: running })}><Trash2 /></button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {data && !rows.length && <Empty title="컨테이너가 없습니다" mood="think"><p>nginx를 실행해 볼까요? <button className="btn sm primary" onClick={() => setCreate(true)}>컨테이너 실행</button></p></Empty>}
        </div>
      </Card>
      <div className="grid g2 mt"><ScenePlayer scene={SCENES['scene-lifecycle']} /><ScenePlayer scene={SCENES['scene-architecture']} /></div>
      {create && <RunDialog onClose={() => { setCreate(false); reload(); }} />}
    </>
  );
}

// ── docker run builder: form ↔ live CLI, paste-to-parse, → compose
const empty = { image: 'nginx:alpine', name: '', ports: ['127.0.0.1:8080:80'], env: {} as Record<string, string>, volumes: [] as string[], network: '', restart: 'no', memory: '', cpus: '', cmd: '', rm: false, init: false, readOnly: false, noNewPrivileges: false, healthCmd: '', user: '', workdir: '', labels: {} as Record<string, string>, detach: true };
export function parseDockerRun(cmd: string) {
  const toks = cmd.replace(/\\\n/g, ' ').match(/(?:'[^']*'|"[^"]*"|\S)+/g)?.map((t) => t.replace(/^['"]|['"]$/g, '')) ?? [];
  const a: any = { ...empty, ports: [], env: {}, volumes: [], labels: {}, image: '' };
  let i = toks.findIndex((t) => t === 'run'); if (i < 0) i = 0; i++;
  const val = () => toks[++i];
  for (; i < toks.length; i++) {
    const t = toks[i];
    const [flag, inline] = t.includes('=') && t.startsWith('--') ? [t.slice(0, t.indexOf('=')), t.slice(t.indexOf('=') + 1)] : [t, undefined];
    const v = () => inline ?? val();
    if (flag === '-d' || flag === '--detach') a.detach = true;
    else if (flag === '-it' || flag === '-ti') a.it = true;
    else if (flag === '--rm') a.rm = true;
    else if (flag === '--name') a.name = v();
    else if (flag === '-p' || flag === '--publish') a.ports.push(v());
    else if (flag === '-e' || flag === '--env') { const [k, ...r] = v().split('='); a.env[k] = r.join('='); }
    else if (flag === '-v' || flag === '--volume') a.volumes.push(v());
    else if (flag === '--network' || flag === '--net') a.network = v();
    else if (flag === '--restart') a.restart = v();
    else if (flag === '-m' || flag === '--memory') a.memory = v();
    else if (flag === '--cpus') a.cpus = v();
    else if (flag === '-u' || flag === '--user') a.user = v();
    else if (flag === '-w' || flag === '--workdir') a.workdir = v();
    else if (flag === '--init') a.init = true;
    else if (flag === '--read-only') a.readOnly = true;
    else if (flag === '-l' || flag === '--label') { const [k, ...r] = v().split('='); a.labels[k] = r.join('='); }
    else if (flag === '--health-cmd') a.healthCmd = v();
    else if (t.startsWith('-')) { /* unsupported flag: keep going */ }
    else { a.image = t; a.cmd = toks.slice(i + 1).join(' '); break; }
  }
  return a;
}
export function toCompose(a: any) {
  const svc = a.name || 'app';
  const lines = ['services:', `  ${svc}:`, `    image: ${a.image}`];
  if (a.cmd) lines.push(`    command: ${JSON.stringify(a.cmd)}`);
  if (a.ports?.length) lines.push('    ports:', ...a.ports.map((p: string) => `      - "${p}"`));
  const env = Object.entries(a.env ?? {}).filter(([k]) => k);
  if (env.length) lines.push('    environment:', ...env.map(([k, v]) => `      ${k}: ${JSON.stringify(v)}`));
  if (a.volumes?.length) lines.push('    volumes:', ...a.volumes.map((v: string) => `      - ${v}`));
  if (a.restart && a.restart !== 'no') lines.push(`    restart: ${a.restart}`);
  if (a.memory || a.cpus) lines.push('    deploy:', '      resources:', '        limits:', ...(a.cpus ? [`          cpus: "${a.cpus}"`] : []), ...(a.memory ? [`          memory: ${a.memory}`] : []));
  if (a.healthCmd) lines.push('    healthcheck:', `      test: ["CMD-SHELL", ${JSON.stringify(a.healthCmd)}]`, '      interval: 10s');
  if (a.init) lines.push('    init: true'); if (a.readOnly) lines.push('    read_only: true');
  if (a.network) lines.push('    networks: [' + a.network + ']', 'networks:', `  ${a.network}:`, '    external: true');
  const named = (a.volumes ?? []).map((v: string) => v.split(':')[0]).filter((v: string) => v && !v.startsWith('/') && !v.startsWith('.') && !v.startsWith('~'));
  if (named.length) lines.push('volumes:', ...named.map((v: string) => `  ${v}:`));
  return lines.join('\n') + '\n';
}

export function RunDialog({ onClose, init }: { onClose: () => void; init?: Partial<typeof empty> }) {
  const [a, setA] = useState<any>({ ...empty, ...init });
  const [tab, setTab] = useState<'basic' | 'net' | 'storage' | 'res' | 'sec'>('basic');
  const [paste, setPaste] = useState('');
  const [busy, setBusy] = useState(false);
  const { data: nets } = useApi<any[]>('/docker/networks');
  const { data: vols } = useApi<any>('/docker/volumes');
  const set = (k: string, v: unknown) => setA({ ...a, [k]: v });
  const listEdit = (k: 'ports' | 'volumes', ph: string) => (
    <div className="col">{[...a[k], ''].map((v: string, i: number) => <input key={i} className="input mono" placeholder={ph} value={v} onChange={(e) => { const xs = [...a[k]]; xs[i] = e.target.value; set(k, xs.filter((x, j) => x || j < xs.length - 1).filter(Boolean)); }} />)}</div>
  );
  const run = async () => {
    setBusy(true);
    try { await runAction('container.run', { ...a, name: a.name || undefined, env: a.env, cmd: a.cmd || undefined }); onClose(); }
    catch { setBusy(false); }
  };
  const cli = runCli({ ...a, cmd: a.cmd || undefined, name: a.name || undefined });
  const publicPort = (a.ports ?? []).some((p: string) => p.split(':').length === 2);
  return (
    <Dialog title="컨테이너 실행 (docker run)" wide onClose={onClose} footer={<>
      <button className="btn" onClick={() => { localStorage.setItem('dac.composeImport', toCompose(a)); go('compose'); onClose(); toast('info', 'Compose Studio로 보냈습니다: 이 설정이 compose.yaml 서비스가 됩니다'); }}><FileCode2 />Compose로 변환</button>
      <span className="spacer" /><button className="btn" onClick={onClose}>취소</button><button className="btn primary" disabled={!a.image || busy} onClick={run}><Play />실행</button></>}>
      <Tabs tabs={[['basic', '기본'], ['net', '네트워크'], ['storage', '저장소'], ['res', '자원·재시작'], ['sec', '보안·상태']]} value={tab} onChange={setTab} />
      {tab === 'basic' && <div className="form-grid">
        <Field label="이미지" hint="예: nginx:alpine, redis:7, busybox"><input className="input mono" value={a.image} onChange={(e) => set('image', e.target.value)} /></Field>
        <Field label="이름" hint="생략하면 Docker가 임의 이름 생성"><input className="input mono" value={a.name} onChange={(e) => set('name', e.target.value)} /></Field>
        <Field label="명령 (CMD 덮어쓰기)"><input className="input mono" value={a.cmd} onChange={(e) => set('cmd', e.target.value)} /></Field>
        <Field label="환경 변수" hint="KEY=VALUE 한 줄에 하나"><textarea className="input" rows={3} value={Object.entries(a.env).map(([k, v]) => `${k}=${v}`).join('\n')} onChange={(e) => set('env', Object.fromEntries(e.target.value.split('\n').filter((l) => l.includes('=')).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)])))} /></Field>
        <label className="check"><input type="checkbox" checked={a.rm} onChange={(e) => set('rm', e.target.checked)} />--rm (종료 시 자동 삭제)</label>
        <label className="check"><input type="checkbox" checked={a.init} onChange={(e) => set('init', e.target.checked)} />--init (PID 1 신호 처리)</label>
      </div>}
      {tab === 'net' && <div className="form-grid">
        <Field label="포트 게시 -p" hint="127.0.0.1:8080:80 = 이 VM에서만 접속 (권장)">{listEdit('ports', '127.0.0.1:8080:80')}</Field>
        <Field label="네트워크"><select className="input" value={a.network} onChange={(e) => set('network', e.target.value)}><option value="">기본 bridge</option>{nets?.map((n) => <option key={n.Id} value={n.Name}>{n.Name} ({n.Driver})</option>)}</select></Field>
        {publicPort && <div style={{ gridColumn: '1/-1' }}><Callout kind="warn">호스트 IP 없이 게시하면 0.0.0.0(모든 인터페이스)에 열리고 ufw 규칙을 우회합니다.</Callout></div>}
      </div>}
      {tab === 'storage' && <div className="form-grid">
        <Field label="볼륨 / 바인드 -v" hint="dac-data:/data (볼륨) · /home/me/site:/usr/share/nginx/html:ro (바인드)">{listEdit('volumes', 'dac-data:/data')}</Field>
        <div className="small muted">기존 볼륨: {vols?.Volumes?.map((v: any) => v.Name).slice(0, 8).join(', ') || '없음'}</div>
      </div>}
      {tab === 'res' && <div className="form-grid">
        <Field label="재시작 정책"><select className="input" value={a.restart} onChange={(e) => set('restart', e.target.value)}>{['no', 'on-failure', 'on-failure:3', 'always', 'unless-stopped'].map((r) => <option key={r}>{r}</option>)}</select></Field>
        <Field label="메모리 제한 --memory" hint="예: 256m (초과 시 OOM, Exit 137)"><input className="input mono" value={a.memory} onChange={(e) => set('memory', e.target.value)} /></Field>
        <Field label="CPU --cpus" hint="예: 0.5 = 코어 반 개"><input className="input mono" value={a.cpus} onChange={(e) => set('cpus', e.target.value)} /></Field>
      </div>}
      {tab === 'sec' && <div className="form-grid">
        <Field label="사용자 --user" hint="예: 1000:1000 (비 root 실행)"><input className="input mono" value={a.user} onChange={(e) => set('user', e.target.value)} /></Field>
        <Field label="Healthcheck 명령" hint="예: wget -qO- localhost || exit 1"><input className="input mono" value={a.healthCmd} onChange={(e) => set('healthCmd', e.target.value)} /></Field>
        <label className="check"><input type="checkbox" checked={a.readOnly} onChange={(e) => set('readOnly', e.target.checked)} />--read-only 루트 파일시스템</label>
        <label className="check"><input type="checkbox" checked={a.noNewPrivileges} onChange={(e) => set('noNewPrivileges', e.target.checked)} />no-new-privileges</label>
      </div>}
      <div><div className="row small muted" style={{ marginBottom: 4 }}>실시간으로 만들어지는 명령 <span className="spacer" /><Badge>GUI = CLI</Badge></div><Cmd cmd={cli} /></div>
      <details><summary className="small">docker run 명령 붙여 넣어 폼으로 불러오기</summary>
        <div className="row mt"><input className="input mono" style={{ flex: 1 }} placeholder="docker run -d --name web -p 8080:80 nginx" value={paste} onChange={(e) => setPaste(e.target.value)} /><button className="btn" onClick={() => { setA({ ...empty, ...parseDockerRun(paste) }); setTab('basic'); }}><Copy />불러오기</button></div>
      </details>
    </Dialog>
  );
}

function Detail({ id, tab = 'overview' }: { id: string; tab?: string }) {
  const { data: c, error, reload } = useApi<any>(`/docker/containers/${encodeURIComponent(id)}/json`, 4000);
  if (error) return <><button className="btn ghost" onClick={() => go('containers')}><ArrowLeft />목록</button><Callout kind="err">{error.message}</Callout></>;
  if (!c) return <div className="muted">불러오는 중…</div>;
  const name = c.Name.slice(1); const st = c.State;
  const act = (a: string, args: any = {}) => runAction('container.' + a, { id: name, name, ...args }).then(reload).catch(() => {});
  return (
    <>
      <button className="btn ghost sm" onClick={() => go('containers')}><ArrowLeft />컨테이너 목록</button>
      <PageHead title={<span className="row">{name}<StateBadge state={st.Status} health={st.Health?.Status} /></span>} desc={<span className="mono small">{c.Id.slice(0, 24)} · {c.Config.Image}</span>} learn={['container-lifecycle', 'writable-layer']}
        actions={<>
          {st.Running && !st.Paused && <><button className="btn" onClick={() => act('stop')}><Square />중지</button><button className="btn" onClick={() => act('pause')}><Pause />일시정지</button></>}
          {st.Paused && <button className="btn" onClick={() => act('unpause')}><Play />재개</button>}
          {!st.Running && <button className="btn primary" onClick={() => act('start')}><Play />시작</button>}
          <button className="btn" onClick={() => act('restart')}><RotateCw />재시작</button>
          <button className="btn" onClick={() => act('kill', { signal: 'SIGKILL' })}><Zap />Kill</button>
          <button className="btn danger" onClick={() => runAction('container.remove', { name, force: st.Running }).then(() => go('containers')).catch(() => {})}><Trash2 />삭제</button>
        </>} />
      <Tabs tabs={[['overview', '개요'], ['logs', '로그'], ['terminal', '터미널'], ['stats', '자원'], ['inspect', 'Inspect'], ['fs', '파일·변경'], ['top', '프로세스']]} value={tab as any} onChange={(t) => go(`containers/${name}/${t}`)} />
      {tab === 'overview' && <Overview c={c} reload={reload} />}
      {tab === 'logs' && <LogStream id={name} />}
      {tab === 'terminal' && (st.Running ? <XTerm id={name} /> : <Callout kind="info">실행 중인 컨테이너에서만 터미널을 열 수 있습니다.</Callout>)}
      {tab === 'stats' && (st.Running ? <StatsPanel id={name} limit={c.HostConfig.Memory} /> : <Callout kind="info">실행 중이 아닙니다.</Callout>)}
      {tab === 'inspect' && <Card title="docker container inspect" extra={<code className="small muted">GET /containers/{'{id}'}/json</code>}><JsonView data={c} max={700} /></Card>}
      {tab === 'fs' && <FsTab name={name} running={st.Running} />}
      {tab === 'top' && <TopTab name={name} running={st.Running} />}
    </>
  );
}

const STATES = ['created', 'running', 'paused', 'restarting', 'exited', 'dead'];
function Overview({ c, reload }: { c: any; reload: () => void }) {
  const st = c.State; const name = c.Name.slice(1);
  const ports = Object.entries(c.NetworkSettings.Ports ?? {}).flatMap(([k, bs]: any) => (bs ?? []).map((b: any) => ({ k, ...b })));
  const [rename, setRename] = useState(name);
  const [restart, setRestart] = useState(c.HostConfig.RestartPolicy?.Name || 'no');
  const [check, setCheck] = useState<any>(null);
  const exitHint: Record<number, string> = { 0: '정상 종료', 1: '애플리케이션 오류', 125: 'docker run 자체 실패', 126: '명령을 실행할 수 없음(권한)', 127: '명령을 찾을 수 없음', 137: 'SIGKILL (OOM 또는 kill)', 139: 'Segmentation fault', 143: 'SIGTERM으로 정상 종료' };
  return (
    <div className="grid g2">
      <Card title="상태 전이" extra={<RealBadge />}>
        <div className="row" style={{ gap: 6 }}>{STATES.map((s, i) => <span key={s} className="row" style={{ gap: 6 }}><Badge kind={st.Status === s ? (s === 'running' ? 'ok' : s === 'exited' || s === 'dead' ? 'err' : 'warn') : undefined}>{st.Status === s ? '● ' : ''}{s}</Badge>{i < STATES.length - 1 && <span className="muted">→</span>}</span>)}</div>
        <KV rows={[['Exit Code', st.Running ? '—' : <>{st.ExitCode} <span className="muted small">{exitHint[st.ExitCode]}</span></>], ['OOMKilled', String(st.OOMKilled)], ['Restart Count', c.RestartCount], ['Health', st.Health ? <>{st.Health.Status} · 실패 연속 {st.Health.FailingStreak}</> : '없음'], ['PID (호스트)', st.Pid || '—'], ['시작', st.StartedAt?.slice(0, 19).replace('T', ' ')], ['종료', st.FinishedAt?.startsWith('0001') ? '—' : st.FinishedAt?.slice(0, 19).replace('T', ' ')]]} />
        {st.Health?.Log?.length > 0 && <details><summary className="small">최근 healthcheck 결과</summary><LogBox text={st.Health.Log.map((l: any) => `[${l.ExitCode}] ${l.Output}`).join('\n')} max={160} /></details>}
      </Card>
      <Card title="관계" extra={<RealBadge />}><Relation c={c} /></Card>
      <Card title="포트 · 접속 확인">
        {ports.length ? ports.map((p) => (
          <div key={p.k + p.HostPort} className="row mb"><code>{p.HostIp || '0.0.0.0'}:{p.HostPort} → {p.k}</code>
            <button className="btn sm" onClick={async () => setCheck(await post('/http-check', { url: `http://127.0.0.1:${p.HostPort}` }))}><Globe />HTTP 확인</button>
            <a className="btn sm" href={`http://127.0.0.1:${p.HostPort}`} target="_blank" rel="noreferrer"><ExternalLink />열기</a></div>)) : <p className="small muted">게시된 포트가 없습니다. EXPOSE만으로는 호스트에서 접속할 수 없어요.</p>}
        {check && <Callout kind={check.ok && check.status < 400 ? 'ok' : 'err'}>HTTP {check.status || '연결 실패'} · {check.ms}ms <code className="small">{check.body.slice(0, 120)}</code></Callout>}
      </Card>
      <Card title="설정 변경 (rename · update)">
        <div className="row"><input className="input mono" style={{ maxWidth: 240 }} value={rename} onChange={(e) => setRename(e.target.value)} /><button className="btn" disabled={rename === name} onClick={() => runAction('container.rename', { name, newName: rename }).then(() => go('containers/' + rename)).catch(() => {})}>이름 변경</button></div>
        <div className="row mt"><select className="input" style={{ maxWidth: 240 }} value={restart} onChange={(e) => setRestart(e.target.value)}>{['no', 'on-failure', 'always', 'unless-stopped'].map((r) => <option key={r}>{r}</option>)}</select><button className="btn" onClick={() => runAction('container.update', { name, restart }).then(reload).catch(() => {})}>재시작 정책 적용</button></div>
        <KV rows={[['이미지', <code>{c.Config.Image}</code>], ['명령', <code>{[...(c.Config.Entrypoint ?? []), ...(c.Config.Cmd ?? [])].join(' ')}</code>], ['메모리 제한', c.HostConfig.Memory ? fmtBytes(c.HostConfig.Memory) : '무제한'], ['CPU', c.HostConfig.NanoCpus ? c.HostConfig.NanoCpus / 1e9 + ' cores' : '무제한'], ['로그 드라이버', c.HostConfig.LogConfig?.Type]]} />
      </Card>
    </div>
  );
}

/** Container ↔ image / networks / volumes / ports relationship diagram (real data). */
function Relation({ c }: { c: any }) {
  const nets = Object.entries(c.NetworkSettings.Networks ?? {});
  const mounts = c.Mounts ?? [];
  const ports = Object.entries(c.NetworkSettings.Ports ?? {}).flatMap(([k, bs]: any) => (bs ?? []).map((b: any) => `${b.HostPort}→${k}`));
  const rows = Math.max(nets.length, mounts.length, 1);
  const cy = Math.max(rows * 31 + 92, 150); const H = Math.max(rows * 62 + 110, cy + 80); const W = 560;
  const rowY = (i: number, n: number) => cy - (n * 62 - 10) / 2 + i * 62;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', maxWidth: W * 1.25 }} role="img" aria-label="컨테이너 관계도">
      <rect x={195} y={8} width={170} height={48} rx={8} fill="#E0F2FE" stroke="#0284C7" /><text x={280} y={30} textAnchor="middle" style={{ fontSize: 13, fill: '#0F1B2D', fontFamily: 'var(--mono)' }}>{c.Config.Image.slice(0, 20)}</text><text x={280} y={47} textAnchor="middle" style={{ fontSize: 11, fill: '#0369A1' }}>image</text>
      <line x1={280} y1={56} x2={280} y2={cy - 36} stroke="#94A3B8" strokeDasharray="4 3" />
      <rect x={195} y={cy - 36} width={170} height={72} rx={12} fill="#DCFCE7" stroke="#16A34A" strokeWidth={2} />
      <text x={280} y={cy - 4} textAnchor="middle" style={{ fontSize: 15, fontWeight: 700, fill: '#0F1B2D' }}>{c.Name.slice(1).slice(0, 18)}</text>
      <text x={280} y={cy + 18} textAnchor="middle" style={{ fontSize: 12, fill: '#166534', fontFamily: 'var(--mono)' }}>{c.State.Status}</text>
      {nets.map(([n, v]: any, i) => { const y = rowY(i, nets.length); return <g key={n}><rect x={4} y={y} width={150} height={52} rx={8} fill="#FEF3C7" stroke="#D97706" /><text x={79} y={y + 22} textAnchor="middle" style={{ fontSize: 13, fontWeight: 600, fill: '#0F1B2D' }}>{n.slice(0, 18)}</text><text x={79} y={y + 40} textAnchor="middle" style={{ fontSize: 11.5, fill: '#92400E', fontFamily: 'var(--mono)' }}>{v.IPAddress || '—'}</text><line x1={154} y1={y + 26} x2={195} y2={cy} stroke="#D97706" /></g>; })}
      {mounts.map((m: any, i: number) => { const y = rowY(i, mounts.length); return <g key={i}><rect x={406} y={y} width={150} height={52} rx={8} fill={m.Type === 'volume' ? '#F3E8FF' : '#F1F5F9'} stroke={m.Type === 'volume' ? '#9333EA' : '#64748B'} /><text x={481} y={y + 22} textAnchor="middle" style={{ fontSize: 13, fontWeight: 600, fill: '#0F1B2D' }}>{(m.Name ?? m.Source).slice(0, 18)}</text><text x={481} y={y + 40} textAnchor="middle" style={{ fontSize: 11, fill: '#475569', fontFamily: 'var(--mono)' }}>{m.Type} → {m.Destination.slice(0, 14)}</text><line x1={365} y1={cy} x2={406} y2={y + 26} stroke="#9333EA" /></g>; })}
      {!mounts.length && <text x={481} y={cy + 4} textAnchor="middle" style={{ fontSize: 12, fill: '#64748B' }}>볼륨 없음</text>}
      {ports.length > 0 && <text x={280} y={H - 16} textAnchor="middle" style={{ fontSize: 13, fill: '#1A73BD', fontFamily: 'var(--mono)' }}>host:{ports.join(', ')}</text>}
    </svg>
  );
}

function FsTab({ name, running }: { name: string; running: boolean }) {
  const { data: changes } = useApi<any[]>(`/docker/containers/${name}/changes`);
  const [path, setPath] = useState('/');
  const { data: ls } = useApi<any>(running ? `/containers/${name}/fs?path=${encodeURIComponent(path)}` : null);
  return (
    <div className="grid g2">
      <Card title="쓰기 레이어 변경 사항 (docker container diff)" extra={<code className="small muted">GET /containers/{'{id}'}/changes</code>}>
        <p className="small muted">C=수정 · A=추가 · D=삭제. 이미지에서 바뀐 파일만 컨테이너의 쓰기 레이어에 있습니다 (Copy-on-Write).</p>
        <div className="log" style={{ maxHeight: 400 }}>{(changes ?? []).map((ch) => `${['C', 'A', 'D'][ch.Kind]} ${ch.Path}`).join('\n') || '변경 없음'}</div>
      </Card>
      <Card title="파일 탐색 (ls -la)">
        {running ? <><div className="row"><input className="input mono" value={path} onChange={(e) => setPath(e.target.value)} /></div><LogBox text={ls?.out ?? ''} max={380} /></> : <p className="muted small">실행 중일 때만 탐색할 수 있습니다.</p>}
        <Cmd cmd={`docker container cp ${name}:/etc/hostname ./hostname\ndocker container cp ./index.html ${name}:/usr/share/nginx/html/`} />
      </Card>
    </div>
  );
}

function TopTab({ name, running }: { name: string; running: boolean }) {
  const { data } = useApi<any>(running ? `/docker/containers/${name}/top` : null, 3000);
  if (!running) return <Callout kind="info">실행 중이 아닙니다.</Callout>;
  return (
    <Card title="docker container top" extra={<code className="small muted">GET /containers/{'{id}'}/top</code>}>
      <p className="small muted">호스트에서 본 PID입니다. 컨테이너 안에서는 첫 프로세스가 PID 1로 보입니다(pid namespace).</p>
      <div className="table-wrap"><table className="t"><thead><tr>{data?.Titles?.map((t: string) => <th key={t}>{t}</th>)}</tr></thead><tbody>{data?.Processes?.map((p: string[], i: number) => <tr key={i}>{p.map((x, j) => <td key={j} className="mono small">{x}</td>)}</tr>)}</tbody></table></div>
    </Card>
  );
}

export { get };
