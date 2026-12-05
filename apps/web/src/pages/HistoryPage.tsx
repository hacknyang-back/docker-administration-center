import { useState } from 'react';
import { RotateCw } from 'lucide-react';
import { useApi, fmtAgo } from '../lib/api';
import { jobDrawer } from '../lib/state';
import { PageHead, Card, Badge, Empty, Cmd } from '../components/ui';

const KIND: Record<string, 'ok' | 'err' | 'warn' | 'info'> = { success: 'ok', failed: 'err', cancelled: 'warn', interrupted: 'warn', running: 'info', queued: 'info' };
export default function HistoryPage() {
  const { data, reload } = useApi<any[]>('/jobs?limit=300', 5000);
  const [q, setQ] = useState('');
  const [st, setSt] = useState('');
  const rows = (data ?? []).filter((j) => (!st || j.status === st) && (!q || (j.title + j.action + j.cli).toLowerCase().includes(q.toLowerCase())));
  return (
    <div className="page">
      <PageHead title="작업 기록" desc="DAC가 실행한 모든 작업과 실제 명령, 결과. 비밀번호와 토큰은 기록 전에 가려집니다." actions={<button className="btn" onClick={reload}><RotateCw />새로고침</button>} />
      <div className="row mb"><input className="input" style={{ maxWidth: 280 }} placeholder="작업, 명령 검색" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="input" style={{ width: 160 }} value={st} onChange={(e) => setSt(e.target.value)}><option value="">모든 상태</option>{Object.keys(KIND).map((k) => <option key={k}>{k}</option>)}</select></div>
      <Card pad={false}>
        <div className="table-wrap" style={{ border: 0 }}><table className="t"><thead><tr><th>시각</th><th>작업</th><th>상태</th><th>권한</th><th>명령</th><th>시간</th></tr></thead><tbody>
          {rows.map((j) => <tr key={j.id} onClick={() => jobDrawer.set(j.id)} style={{ cursor: 'pointer' }}>
            <td className="small nowrap muted">{fmtAgo(j.started_at)}</td><td><b>{j.title}</b><div className="small muted mono">{j.action}</div></td>
            <td><Badge kind={KIND[j.status]}>{j.status}</Badge></td><td>{j.privilege === 'root' ? <Badge kind="warn">sudo</Badge> : <span className="small muted">user</span>}</td>
            <td style={{ maxWidth: 420 }}><code className="small ellipsis" style={{ display: 'block' }} title={j.cli}>{j.cli}</code></td>
            <td className="small nowrap">{j.ended_at ? ((j.ended_at - j.started_at) / 1000).toFixed(1) + 's' : '—'}</td></tr>)}
        </tbody></table></div>
        {data && !rows.length && <Empty title="기록이 없습니다" />}
      </Card>
      <p className="small muted mt">기록은 <code>~/.local/share/dac/dac.db</code>(SQLite)에 저장됩니다. 줄을 누르면 전체 로그를 볼 수 있어요.</p>
      <Cmd cmd={'sqlite3 ~/.local/share/dac/dac.db "select action,status,cli from jobs order by started_at desc limit 5"'} />
    </div>
  );
}
