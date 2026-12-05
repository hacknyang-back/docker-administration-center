import { useEffect, useState } from 'react';
import { Cpu, MemoryStick, HardDrive, Network, Clock, Box, Layers, Share2, Boxes, Sparkles, ArrowRight } from 'lucide-react';
import { useApi, get, fmtBytes, fmtAgo, fmtDur, useWs } from '../lib/api';
import { useStatus, go } from '../lib/state';
import { L } from '../lib/i18n';
import { PageHead, Card, Kpi, Meter, Spark, Badge, RealBadge, DockerGate, CatTip, KV } from '../components/ui';

export default function Dashboard() {
  const s = useStatus();
  const { data: sys } = useApi<any>('/system', 15000);
  const [cpu, setCpu] = useState<number[]>([]);
  useEffect(() => { const t = setInterval(async () => { const r = await get('/system/cpu').catch(() => null); if (r) setCpu((c) => [...c.slice(-59), r.cpu]); }, 2000); return () => clearInterval(t); }, []);
  const { data: easy } = useApi<any[]>('/easy');
  const next = easy?.find((x) => x.progress?.status !== 'done');
  const done = easy?.filter((x) => x.progress?.status === 'done').length ?? 0;

  return (
    <div className="page">
      <PageHead title="대시보드" desc="이 VM과 Docker의 지금 상태를 실제 데이터로 보여줍니다." learn={['docker-overview', 'docker-architecture']} />
      {easy && next && (
        <div className="mb"><CatTip mood={done ? 'happy' : 'ok'}>
          <div className="row"><b>{done === 0 ? 'Docker 여행을 시작해 볼까요?' : `잘하고 있어요! ${done}/${easy.length} 단계 완료`}</b><span className="spacer" />
            <button className="btn primary sm" onClick={() => go('easy/' + next.id)}><Sparkles />다음 실습: {L(next.title)}<ArrowRight /></button></div>
          <div className="meter mt" style={{ maxWidth: 420 }}><i style={{ width: `${(100 * done) / easy.length}%` }} /></div>
        </CatTip></div>
      )}
      <div className="row mb"><h2>시스템</h2><RealBadge /></div>
      {sys && (
        <div className="grid g4">
          <Card title="운영체제" icon={<Clock size={16} />}><KV rows={[['OS', sys.os.name], ['Kernel', <code>{sys.kernel}</code>], ['가상화', <Badge kind={sys.virt !== 'none' ? 'info' : undefined}>{sys.virt}</Badge>], ['가동 시간', fmtDur(sys.uptime)], ['아키텍처', sys.arch]]} /></Card>
          <Card title={`CPU · ${sys.cpu.cores} cores`} icon={<Cpu size={16} />}><Spark data={cpu} max={100} label="사용률 %" height={70} /><div className="small muted mt ellipsis" title={sys.cpu.model}>{sys.cpu.model}</div><div className="small muted">load {sys.cpu.load.map((l: number) => l.toFixed(2)).join(' · ')}</div></Card>
          <Card title="메모리" icon={<MemoryStick size={16} />}>
            <div className="col">
              <div className="row small"><span>RAM</span><span className="spacer" /><b>{fmtBytes(sys.mem.total - sys.mem.available)} / {fmtBytes(sys.mem.total)}</b></div>
              <Meter pct={(100 * (sys.mem.total - sys.mem.available)) / sys.mem.total} label="RAM" />
              <div className="row small"><span>Swap</span><span className="spacer" /><b>{fmtBytes(sys.mem.swapTotal - sys.mem.swapFree)} / {fmtBytes(sys.mem.swapTotal)}</b></div>
              <Meter pct={sys.mem.swapTotal ? (100 * (sys.mem.swapTotal - sys.mem.swapFree)) / sys.mem.swapTotal : 0} label="Swap" />
            </div>
          </Card>
          <Card title="디스크 · 네트워크" icon={<HardDrive size={16} />}>
            <div className="col">
              {sys.disks.map((d: any) => <div key={d.path}><div className="row small"><code>{d.path}</code><span className="spacer" /><b>{fmtBytes(d.avail)} 여유</b></div><Meter pct={(100 * d.used) / d.size} label={d.path} /></div>)}
              {sys.nets.filter((n: any) => n.addrs.length).slice(0, 4).map((n: any) => <div key={n.name} className="row small" style={{ flexWrap: 'nowrap' }}><Network size={14} /><code className="nowrap">{n.name}</code><span className="ellipsis muted">{n.addrs[0]}</span></div>)}
            </div>
          </Card>
        </div>
      )}
      <div className="row mb mt2"><h2>Docker</h2>{s?.engine === 'ok' && <RealBadge />}</div>
      {s && s.engine !== 'ok' ? <DockerGate s={s} /> : s ? <DockerSection /> : null}
    </div>
  );
}

function DockerSection() {
  const { data: info } = useApi<any>('/docker/info', 10000);
  const { data: df } = useApi<any>('/docker/system/df', 30000);
  const { data: compose } = useApi<any>('/cli/compose-ls', 30000);
  const { data: jobs } = useApi<any[]>('/jobs?limit=8', 10000);
  const { data: nets } = useApi<any[]>('/docker/networks', 30000);
  const [events, setEvents] = useState<any[]>([]);
  useWs('/events', (e) => e.Type && setEvents((x) => [e, ...x].slice(0, 30)));
  if (!info) return null;
  const sumSize = (xs: any[] = [], k = 'Size') => xs.reduce((a, x) => a + (x[k] ?? x.UsageData?.Size ?? 0), 0);
  const dfRows = df ? [
    { label: '이미지', size: df.LayersSize ?? sumSize(df.Images), reclaim: sumSize((df.Images ?? []).filter((i: any) => !i.Containers)), n: df.Images?.length ?? 0 },
    { label: '컨테이너(쓰기 레이어)', size: sumSize(df.Containers, 'SizeRw'), reclaim: sumSize((df.Containers ?? []).filter((c: any) => c.State !== 'running'), 'SizeRw'), n: df.Containers?.length ?? 0 },
    { label: '로컬 볼륨', size: (df.Volumes ?? []).reduce((a: number, v: any) => a + Math.max(0, v.UsageData?.Size ?? 0), 0), reclaim: (df.Volumes ?? []).filter((v: any) => !v.UsageData?.RefCount).reduce((a: number, v: any) => a + Math.max(0, v.UsageData?.Size ?? 0), 0), n: df.Volumes?.length ?? 0 },
    { label: '빌드 캐시', size: sumSize(df.BuildCache), reclaim: sumSize((df.BuildCache ?? []).filter((b: any) => !b.InUse)), n: df.BuildCache?.length ?? 0 },
  ] : [];
  const maxDf = Math.max(1, ...dfRows.map((r) => r.size));
  return (
    <>
      <div className="grid g4">
        <Kpi label="실행 중 컨테이너" value={info.ContainersRunning} sub={`중지 ${info.ContainersStopped} · 일시정지 ${info.ContainersPaused}`} onClick={() => go('containers')} />
        <Kpi label="이미지" value={info.Images} sub={`dangling ${(df?.Images ?? []).filter((i: any) => !i.RepoTags?.length || i.RepoTags?.[0] === '<none>:<none>').length}`} onClick={() => go('images')} />
        <Kpi label="볼륨 · 네트워크" value={`${df?.Volumes?.length ?? '—'} · ${nets?.length ?? '—'}`} sub={`사용자 정의 네트워크 ${(nets ?? []).filter((n) => !['bridge', 'host', 'none'].includes(n.Name)).length}개`} onClick={() => go('volumes')} />
        <Kpi label="Compose 프로젝트" value={Array.isArray(compose?.data) ? compose.data.length : 0} sub={Array.isArray(compose?.data) ? compose.data.map((p: any) => p.Name).join(', ') || '없음' : '—'} onClick={() => go('compose')} />
      </div>
      <div className="grid g-side mt">
        <Card title="Docker 디스크 사용량" extra={<code className="small muted">GET /system/df</code>}>
          <div className="col" style={{ gap: 12 }}>
            {dfRows.map((r) => <div key={r.label}>
              <div className="row small"><b>{r.label}</b><span className="muted">{r.n}개</span><span className="spacer" /><span>{fmtBytes(r.size)}</span><span className="muted">회수 가능 {fmtBytes(r.reclaim)}</span></div>
              <div className="meter" style={{ height: 10 }}><i style={{ width: `${(100 * r.size) / maxDf}%` }} /></div>
            </div>)}
            <div className="small muted">Engine 29의 containerd image store에서는 이미지 데이터가 <code>/var/lib/containerd</code>에도 저장됩니다. Storage: <code>{info.Driver}</code> · Docker Root: <code>{info.DockerRootDir}</code></div>
            <div><button className="btn sm" onClick={() => go('engine/prune')}>자원 정리로 이동</button></div>
          </div>
        </Card>
        <Card title="실시간 Docker 이벤트" extra={<code className="small muted">GET /events</code>}>
          <div className="col" style={{ gap: 4, maxHeight: 260, overflowY: 'auto' }}>
            {events.length === 0 && <div className="small muted">아직 이벤트가 없습니다. 컨테이너를 실행해 보세요.</div>}
            {events.map((e, i) => <div key={i} className="row small" style={{ flexWrap: 'nowrap' }}><span className="muted mono nowrap">{new Date(e.time * 1000).toLocaleTimeString()}</span><Badge>{e.Type}</Badge><b className="nowrap">{e.Action}</b><span className="ellipsis muted">{e.Actor?.Attributes?.name ?? e.Actor?.ID?.slice(0, 12)}</span></div>)}
          </div>
        </Card>
      </div>
      <Card title="최근 작업" className="mt" extra={<a href="#/history" className="small">전체 기록</a>}>
        <div className="col" style={{ gap: 4 }}>
          {(jobs ?? []).map((j) => <div key={j.id} className="row small" style={{ flexWrap: 'nowrap' }}><span className={'dot ' + (j.status === 'success' ? 'ok' : j.status === 'failed' ? 'err' : 'run')} /><b className="nowrap">{j.title}</b><code className="ellipsis muted">{j.cli.split('\n')[0]}</code><span className="spacer" /><span className="muted nowrap">{fmtAgo(j.started_at)}</span></div>)}
          {!jobs?.length && <div className="small muted">아직 실행한 작업이 없습니다.</div>}
        </div>
      </Card>
      <div className="grid g4 mt">
        <Kpi label="Server Version" value={<span style={{ fontSize: 18 }}>{info.ServerVersion}</span>} sub={`${info.OperatingSystem}`} />
        <Kpi label="Storage / Snapshotter" value={<span style={{ fontSize: 18 }}>{info.Driver}</span>} sub={(info.DriverStatus ?? []).map((d: string[]) => d.join(': ')).join(' · ') || '—'} />
        <Kpi label="Cgroup" value={<span style={{ fontSize: 18 }}>v{info.CgroupVersion}</span>} sub={`driver: ${info.CgroupDriver}`} />
        <Kpi label="Runtime" value={<span style={{ fontSize: 18 }}>{info.DefaultRuntime}</span>} sub={`logging: ${info.LoggingDriver}`} />
      </div>
      <div className="small muted mt"><Box size={12} /> <Layers size={12} /> <Share2 size={12} /> <Boxes size={12} /> 모든 수치는 Engine API에서 지금 읽은 값입니다.</div>
    </>
  );
}
