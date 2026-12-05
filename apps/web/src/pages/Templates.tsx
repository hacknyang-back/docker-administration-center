import { useState } from 'react';
import { ArrowLeft, Copy, ShieldCheck, CheckCircle2, Circle, Boxes, FileText } from 'lucide-react';
import { useApi, get, post } from '../lib/api';
import { go, toast, useStatus } from '../lib/state';
import { PageHead, Card, Badge, Callout, Dialog, Field, KV, ConceptBadge, RealBadge, Empty } from '../components/ui';
import { Markdown } from '../components/Markdown';

const LEVEL: Record<string, [string, 'ok' | 'info' | 'warn']> = { beginner: ['입문', 'ok'], intermediate: ['중급', 'info'], advanced: ['고급', 'warn'] };

export default function Templates({ route }: { route: { parts: string[] } }) {
  const { data } = useApi<any[]>('/templates');
  const t = data?.find((x) => x.dir === route.parts[1]);
  return <div className="page">{route.parts[1] ? (data ? (t ? <Detail t={t} /> : <Empty title="템플릿을 찾을 수 없습니다" mood="sad" />) : null) : <Index list={data ?? []} />}</div>;
}

function Index({ list }: { list: any[] }) {
  return (
    <>
      <PageHead title="프로젝트 템플릿" desc="공식 이미지로 만든 실습 프로젝트 15종. 작업 폴더(~/dac-workspace)에 복사해 바로 실행하고 마음껏 고치세요. 원본은 바뀌지 않습니다." learn={['compose-model']} />
      <div className="grid g3">{[...list].sort((a, b) => (a.order ?? 99) - (b.order ?? 99)).map((t) => (
        <a key={t.dir} href={'#/templates/' + t.dir} className="card learn-card">
          <div className="row" style={{ flexWrap: 'nowrap' }}><Boxes size={18} style={{ color: 'var(--dac-primary)', flex: 'none' }} /><b style={{ flex: 1 }}>{t.title}</b><Badge kind={LEVEL[t.level]?.[1]}>{LEVEL[t.level]?.[0]}</Badge></div>
          <p className="small muted" style={{ margin: '6px 0' }}>{t.summary}</p>
          <div className="row small">{t.images.map((i: string) => <code key={i}>{i}</code>)}{t.ports?.map((p: number) => <Badge key={p}>:{p}</Badge>)}</div>
        </a>))}</div>
    </>
  );
}

function Detail({ t }: { t: any }) {
  const s = useStatus();
  const { data: files } = useApi<{ path: string; content: string }[]>(`/templates/${t.dir}/files`);
  const [sel, setSel] = useState('compose.yaml');
  const [copy, setCopy] = useState(false);
  const [ver, setVer] = useState<any>(null);
  const readme = files?.find((f) => f.path === 'README.md')?.content ?? '';
  const shown = files?.find((f) => f.path === sel);
  return (
    <>
      <button className="btn ghost sm" onClick={() => go('templates')}><ArrowLeft />템플릿</button>
      <PageHead title={<span className="row">{t.title}<Badge kind={LEVEL[t.level]?.[1]}>{LEVEL[t.level]?.[0]}</Badge></span>} desc={t.summary} learn={t.learn}
        actions={<><button className="btn primary" onClick={() => setCopy(true)}><Copy />작업 폴더로 복사</button><button className="btn" disabled={s?.engine !== 'ok'} onClick={async () => setVer(await post(`/templates/${t.dir}/verify`))}><ShieldCheck />동작 검증</button></>} />
      <div className="grid g-side">
        <div className="col" style={{ gap: 16, minWidth: 0 }}>
          {t.flow && <Card title="요청 흐름" extra={<ConceptBadge />}><Flow nodes={t.flow} /></Card>}
          <Card><Markdown text={readme} /></Card>
          <Card title="파일" icon={<FileText size={16} />}>
            <div className="row mb">{files?.filter((f) => f.path !== 'template.yaml').map((f) => <button key={f.path} className={'btn sm ' + (f.path === sel ? 'primary' : '')} onClick={() => setSel(f.path)}>{f.path}</button>)}</div>
            {shown && <pre className="log" style={{ maxHeight: 420 }}>{shown.content}</pre>}
          </Card>
        </div>
        <div className="col" style={{ gap: 16 }}>
          <Card title="정보"><KV rows={[['Compose 프로젝트', <code>{t.project}</code>], ['이미지', t.images.join(', ')], ['호스트 포트', t.ports?.length ? t.ports.map((p: number) => `127.0.0.1:${p}`).join(', ') : '없음 (내부 전용)']]} /></Card>
          {ver && <Card title="검증 결과" extra={<RealBadge />}>
            {ver.results.map((c: any) => <div key={c.cond} className="row small" style={{ flexWrap: 'nowrap' }}>{c.ok ? <CheckCircle2 size={16} className="ok-c" /> : <Circle size={16} className="muted" />}<code className="ellipsis">{c.cond}</code></div>)}
            <Callout kind={ver.ok ? 'ok' : 'warn'}>{ver.ok ? '컨테이너가 실행될 뿐 아니라 실제로 응답합니다.' : '아직 통과하지 못했습니다. 복사 → Compose Studio에서 up 한 뒤 다시 검증하세요.'}</Callout>
          </Card>}
        </div>
      </div>
      {copy && <CopyDialog t={t} onClose={() => setCopy(false)} />}
    </>
  );
}

function Flow({ nodes }: { nodes: string[] }) {
  const W = 640; const w = Math.min(150, (W - 40) / nodes.length - 30);
  return (
    <svg viewBox={`0 0 ${W} 110`} style={{ width: '100%' }} role="img" aria-label={nodes.join(' → ')}>
      <defs><marker id="tf" markerWidth="7" markerHeight="7" refX="5" refY="3.5" orient="auto"><path d="M0,0 L7,3.5 L0,7 z" fill="#2496ED" /></marker></defs>
      {nodes.map((n, i) => { const x = 20 + i * ((W - 40) / nodes.length); return <g key={i}>
        <rect x={x} y={30} width={w} height={50} rx={10} fill={i === 0 ? '#E0F2FE' : i === nodes.length - 1 ? '#F3E8FF' : '#DCFCE7'} stroke="#94A3B8" />
        <text x={x + w / 2} y={60} textAnchor="middle" style={{ fontSize: 13, fontWeight: 650, fill: '#0F1B2D' }}>{n}</text>
        {i < nodes.length - 1 && <line x1={x + w + 4} y1={55} x2={x + (W - 40) / nodes.length - 6} y2={55} stroke="#2496ED" strokeWidth={2} markerEnd="url(#tf)" className="flow-dash" />}
      </g>; })}
    </svg>
  );
}

function CopyDialog({ t, onClose }: { t: any; onClose: () => void }) {
  const [name, setName] = useState(t.dir);
  const [busy, setBusy] = useState(false);
  const [conflict, setConflict] = useState<string | null>(null);
  const { data: free } = useApi<any>(t.ports?.length ? `/ports/free?from=${t.ports[0]}` : null);
  const taken = t.ports?.filter((p: number) => free?.taken?.includes(p)) ?? [];
  const doCopy = async (overwrite = false) => {
    setBusy(true);
    try { await post(`/templates/${t.dir}/copy`, { name, overwrite }); toast('ok', `~/dac-workspace/${name} 에 복사했습니다`); onClose(); go('compose/' + name); }
    catch (e: any) { if (e.status === 409) setConflict(name); else toast('err', e.message); }
    finally { setBusy(false); }
  };
  return (
    <Dialog title="작업 폴더로 복사" onClose={onClose} footer={<><button className="btn" onClick={onClose}>취소</button>
      {conflict ? <button className="btn danger" disabled={busy} onClick={() => doCopy(true)}>덮어쓰기</button> : <button className="btn primary" disabled={!name || busy} onClick={() => doCopy()}><Copy />복사하고 Compose Studio 열기</button>}</>}>
      <Field label="폴더 이름" hint={`~/dac-workspace/${name}`}><input className="input mono" value={name} onChange={(e) => { setName(e.target.value.replace(/[^\w.-]/g, '')); setConflict(null); }} /></Field>
      {conflict && <Callout kind="warn">이미 같은 이름의 폴더가 있습니다. 다른 이름을 쓰거나 덮어쓰세요 (내가 고친 파일이 사라집니다).</Callout>}
      {taken.length > 0 && <Callout kind="warn" title="포트가 이미 사용 중">{taken.join(', ')} 포트를 다른 프로그램(또는 이미 실행 중인 템플릿)이 쓰고 있습니다. 복사 후 compose.yaml 의 호스트 포트를 {free?.port} 처럼 비어 있는 번호로 바꾸세요.</Callout>}
      <p className="small muted">.env.example 이 있으면 .env 로 복사됩니다. 실제 비밀번호로 바꿔 쓰세요.</p>
    </Dialog>
  );
}

export { get };
