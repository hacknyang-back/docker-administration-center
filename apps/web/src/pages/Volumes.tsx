import { useState } from 'react';
import { Plus, Trash2, FolderOpen, Archive, RotateCcw, FlaskConical, Play } from 'lucide-react';
import { SCENES } from '../../../../packages/visual/scenes/index';
import { useApi, get, fmtBytes, fmtAgo } from '../lib/api';
import { PageHead, Card, NeedDocker, Cmd, Badge, Dialog, Field, Callout, RealBadge, KV, CatTip } from '../components/ui';
import { runAction, LogBox } from '../components/actions';
import { ScenePlayer } from '../components/ScenePlayer';

export default function Volumes() {
  const { data, reload } = useApi<any>('/docker/volumes', 8000);
  const { data: df, reload: rdf } = useApi<any>('/docker/system/df', 15000);
  const { data: cs } = useApi<any[]>('/docker/containers/json?all=1', 8000);
  const { data: backups, reload: rb } = useApi<any[]>('/backups');
  const [name, setName] = useState('');
  const [sel, setSel] = useState<string | null>(null);
  const [browse, setBrowse] = useState<any>(null);
  const [prune, setPrune] = useState(false);
  const usage = Object.fromEntries((df?.Volumes ?? []).map((v: any) => [v.Name, v.UsageData]));
  const usedBy = (v: string) => (cs ?? []).filter((c) => c.Mounts?.some((m: any) => m.Name === v));
  const vols = data?.Volumes ?? [];
  const refresh = () => { reload(); rdf(); rb(); };
  return (
    <div className="page"><NeedDocker>
      <PageHead title="볼륨 · 저장소" desc="컨테이너를 지워도 남아야 하는 데이터는 볼륨에. Named Volume, Bind Mount, tmpfs의 차이를 직접 확인하세요." learn={['volumes', 'writable-layer', 'storage-drivers']}
        actions={<><div className="row"><input className="input mono" style={{ width: 180 }} placeholder="새 볼륨 이름" value={name} onChange={(e) => setName(e.target.value)} /><button className="btn primary" disabled={!name} onClick={() => runAction('volume.create', { name }).then(() => { setName(''); refresh(); }).catch(() => {})}><Plus />생성</button></div><button className="btn" onClick={() => setPrune(true)}>정리</button></>} />
      <div className="grid g-side">
        <Card pad={false}>
          <div className="table-wrap" style={{ border: 0 }}><table className="t"><thead><tr><th>이름</th><th>드라이버</th><th>크기</th><th>사용 중인 컨테이너</th><th>생성</th><th /></tr></thead><tbody>
            {vols.map((v: any) => { const u = usedBy(v.Name); const anon = /^[0-9a-f]{64}$/.test(v.Name); return (
              <tr key={v.Name} className={sel === v.Name ? 'sel' : ''} onClick={() => setSel(v.Name)}>
                <td><b className="mono" title={v.Name}>{anon ? v.Name.slice(0, 12) + '…' : v.Name}</b> {anon && <Badge>익명</Badge>} {v.Labels?.['com.docker.compose.project'] && <Badge>compose</Badge>} {v.Labels?.['com.hacknyang.dac.managed'] && <Badge>DAC</Badge>}</td>
                <td className="small">{v.Driver}</td><td className="nowrap small">{usage[v.Name]?.Size >= 0 ? fmtBytes(usage[v.Name].Size) : '—'}</td>
                <td className="small">{u.length ? u.map((c) => c.Names[0].slice(1)).join(', ') : <span className="muted">사용 안 함</span>}</td>
                <td className="small muted nowrap">{v.CreatedAt ? fmtAgo(Date.parse(v.CreatedAt)) : ''}</td>
                <td className="actions">
                  <button className="btn sm icon" aria-label="내용 보기" title="내용 보기" onClick={async (e) => { e.stopPropagation(); setBrowse({ name: v.Name, loading: true }); setBrowse({ name: v.Name, ...(await get(`/volumes/${encodeURIComponent(v.Name)}/browse`)) }); }}><FolderOpen /></button>{' '}
                  <button className="btn sm icon" aria-label="백업" title="백업" onClick={(e) => { e.stopPropagation(); runAction('volume.backup', { name: v.Name }).then(rb).catch(() => {}); }}><Archive /></button>{' '}
                  <button className="btn sm icon danger" aria-label="삭제" title="삭제" onClick={(e) => { e.stopPropagation(); runAction('volume.remove', { name: v.Name }, { warning: u.length ? `사용 중: ${u.map((c) => c.Names[0].slice(1)).join(', ')}` : undefined }).then(refresh).catch(() => {}); }}><Trash2 /></button>
                </td></tr>); })}
          </tbody></table></div>
          {!vols.length && <div className="empty small">볼륨이 없습니다.</div>}
        </Card>
        <div className="col" style={{ gap: 16 }}>
          {sel && <VolDetail name={sel} />}
          <Card title="백업 파일" icon={<Archive size={16} />} extra={<code className="small muted">~/dac-workspace/backups</code>}>
            {(backups ?? []).length === 0 && <p className="small muted">아직 백업이 없습니다. 표의 📦 버튼으로 만드세요.</p>}
            {(backups ?? []).map((b) => <div key={b.file} className="row small" style={{ flexWrap: 'nowrap' }}><code className="ellipsis">{b.file}</code><span className="muted nowrap">{fmtBytes(b.size)}</span>
              <button className="btn sm" disabled={!sel} title={sel ? `${sel}에 복원` : '복원할 볼륨을 먼저 선택'} onClick={() => runAction('volume.restore', { name: sel, file: b.file, dir: '~/dac-workspace/backups' }).catch(() => {})}><RotateCcw />복원</button></div>)}
            <Cmd cmd={'docker run --rm -v dac-data:/data:ro -v ~/dac-workspace/backups:/backup busybox \\\n  tar czf /backup/dac-data.tar.gz -C /data .'} wrap={false} />
          </Card>
        </div>
      </div>
      <PersistenceLab onChange={refresh} />
      <div className="grid g2 mt"><ScenePlayer scene={SCENES['scene-volumes']} /><Card title="-v 와 --mount 문법 비교"><Cmd cmd={'# 짧은 문법\ndocker run -v dac-data:/data nginx\ndocker run -v $HOME/site:/usr/share/nginx/html:ro nginx\n# 긴 문법 (명시적, 권장)\ndocker run --mount type=volume,src=dac-data,dst=/data nginx\ndocker run --mount type=bind,src=$HOME/site,dst=/usr/share/nginx/html,readonly nginx\ndocker run --mount type=tmpfs,dst=/tmp,tmpfs-size=64m nginx'} wrap={false} />
        <p className="small mt">차이: <code>-v</code>는 호스트 경로가 없으면 <b>디렉터리를 새로 만들고</b>, <code>--mount</code>는 <b>오류</b>를 냅니다. 이미지 안의 내용이 있는 경로에 빈 볼륨을 연결하면 내용이 볼륨으로 복사되지만, bind mount는 그 경로를 가립니다.</p>
        <p className="small muted">Engine 29 신규 설치의 이미지 데이터는 containerd snapshotter(overlayfs)가, 볼륨 데이터는 <code>/var/lib/docker/volumes</code>가 관리합니다.</p></Card></div>
      {browse && <Dialog title={`볼륨 내용: ${browse.name}`} onClose={() => setBrowse(null)}><LogBox text={browse.loading ? '임시 busybox 컨테이너로 읽는 중…' : browse.out} max={420} /><Cmd cmd={`docker run --rm -v ${browse.name}:/data:ro busybox find /data -maxdepth 3`} /></Dialog>}
      {prune && <Dialog title="볼륨 정리 미리보기" onClose={() => setPrune(false)} footer={<><button className="btn" onClick={() => setPrune(false)}>닫기</button><button className="btn danger solid" onClick={() => runAction('volume.prune', { all: false }).then(() => { setPrune(false); refresh(); }).catch(() => {})}>익명 볼륨 정리</button><button className="btn danger" onClick={() => runAction('volume.prune', { all: true }).then(() => { setPrune(false); refresh(); }).catch(() => {})}>--all (이름 있는 것도)</button></>}>
        <p className="small">사용하지 않는 볼륨: 기본은 <b>익명 볼륨</b>만, <code>--all</code>은 이름 있는 볼륨까지 삭제합니다. 데이터는 되돌릴 수 없습니다.</p>
        <div className="log">{vols.filter((v: any) => !usedBy(v.Name).length).map((v: any) => `${/^[0-9a-f]{64}$/.test(v.Name) ? '[익명] ' : '[이름] '}${v.Name}  ${fmtBytes(usage[v.Name]?.Size)}`).join('\n') || '없음'}</div>
      </Dialog>}
    </NeedDocker></div>
  );
}

function VolDetail({ name }: { name: string }) {
  const { data: v } = useApi<any>(`/docker/volumes/${encodeURIComponent(name)}`);
  if (!v) return null;
  return <Card title={`볼륨: ${name}`} extra={<RealBadge />}><KV rows={[['Driver', v.Driver], ['Mountpoint', <code className="small">{v.Mountpoint}</code>], ['Scope', v.Scope], ['Labels', <code className="small">{Object.entries(v.Labels ?? {}).map(([k, x]) => `${k}=${x}`).join('\n') || '—'}</code>], ['Options', JSON.stringify(v.Options ?? {})]]} />
    <p className="small muted">Mountpoint는 root만 읽을 수 있습니다. 내용은 임시 컨테이너로 보는 것이 안전합니다.</p></Card>;
}

/** 14.2 hands-on: write data → rm → recreate → is it still there? (with and without a volume) */
function PersistenceLab({ onChange }: { onChange: () => void }) {
  const [mode, setMode] = useState<'volume' | 'none'>('volume');
  const [log, setLog] = useState<string[]>([]);
  const [step, setStep] = useState(0);
  const c = 'dac-persist';
  const vol = mode === 'volume' ? ['dac-persist-data:/data'] : [];
  const add = (s: string) => setLog((l) => [...l, s]);
  const steps = [
    { t: '1. 컨테이너 생성', run: async () => { await runAction('container.remove', { name: c, force: true }, { quiet: true }).catch(() => {}); await runAction('container.run', { image: 'busybox', name: c, volumes: vol, cmd: 'mkdir -p /data && sleep 3600', lab: 'storage', step: 'persist' }, { quiet: true }); add(`$ docker run -d --name ${c}${vol.length ? ' -v ' + vol[0] : ''} busybox sleep 3600`); } },
    { t: '2. 데이터 저장', run: async () => { const r = await runAction('container.exec', { name: c, cmd: `echo "저장 시각 $(date +%T)" > /data/hello.txt && cat /data/hello.txt` }, { quiet: true }); add(`$ docker exec ${c} sh -c 'echo ... > /data/hello.txt'\n${r.out}`); } },
    { t: '3. 컨테이너 삭제', run: async () => { await runAction('container.remove', { name: c, force: true }, { quiet: true, confirm: false }).catch(async () => {}); add(`$ docker rm -f ${c}`); } },
    { t: '4. 컨테이너 재생성', run: async () => { await runAction('container.run', { image: 'busybox', name: c, volumes: vol, cmd: 'mkdir -p /data && sleep 3600', lab: 'storage', step: 'persist' }, { quiet: true }); add(`$ docker run -d --name ${c}${vol.length ? ' -v ' + vol[0] : ''} busybox sleep 3600`); } },
    { t: '5. 데이터 확인', run: async () => { const r = await runAction('container.exec', { name: c, cmd: 'cat /data/hello.txt 2>&1 || true' }, { quiet: true }); add(`$ docker exec ${c} cat /data/hello.txt\n${r.out}`); add(/저장 시각/.test(r.out) ? '✅ 데이터가 살아 있습니다! (볼륨에 저장됨)' : '❌ 데이터가 사라졌습니다 (쓰기 레이어와 함께 삭제됨)'); } },
  ];
  const next = async () => { try { await steps[step].run(); setStep(step + 1); onChange(); } catch (e) { add('오류: ' + (e as Error).message); } };
  return (
    <Card className="mt" title="실습: 컨테이너를 지우면 데이터는?" icon={<FlaskConical size={16} />} extra={<RealBadge />}>
      <div className="grid g2">
        <div className="col">
          <div className="row"><span className="small muted">저장 방식</span><button className={'btn sm ' + (mode === 'volume' ? 'primary' : '')} onClick={() => { setMode('volume'); setStep(0); setLog([]); }}>Named Volume 사용</button><button className={'btn sm ' + (mode === 'none' ? 'primary' : '')} onClick={() => { setMode('none'); setStep(0); setLog([]); }}>볼륨 없이</button></div>
          <div className="steps">{steps.map((s, i) => <div key={i} className={'step' + (i === step ? ' on' : '')}><span className={'n ' + (i < step ? 'ok' : '')}>{i + 1}</span><span>{s.t}</span><span /></div>)}</div>
          <div className="row">{step < steps.length ? <button className="btn primary" onClick={next}><Play />{steps[step].t} 실행</button> : <button className="btn" onClick={() => { setStep(0); setLog([]); }}>다시 하기</button>}</div>
          <CatTip mood={log.some((l) => l.startsWith('✅')) ? 'happy' : log.some((l) => l.startsWith('❌')) ? 'sad' : 'think'}>두 방식으로 모두 해 보고 결과를 비교해 보세요. 3단계에서 삭제 확인 창이 뜹니다.</CatTip>
        </div>
        <LogBox text={log.join('\n')} max={320} />
      </div>
    </Card>
  );
}

export { Field, Callout };
