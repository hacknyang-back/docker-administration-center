// Live container logs (follow) with search, pause, timestamps, stdout/stderr colouring.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, Trash2 } from 'lucide-react';
import { useWs } from '../lib/api';
import { Cmd, Card } from './ui';

export function LogStream({ id, compact }: { id: string; compact?: boolean }) {
  const [lines, setLines] = useState<{ s: string; d: string }[]>([]);
  const [paused, setPaused] = useState(false);
  const [q, setQ] = useState('');
  const [ts, setTs] = useState(false);
  const [tail, setTail] = useState(200);
  const buf = useRef<{ s: string; d: string }[]>([]);
  useEffect(() => { setLines([]); buf.current = []; }, [id, ts, tail]);
  useWs(`/logs/${encodeURIComponent(id)}?tail=${tail}${ts ? '&timestamps=1' : ''}`, (m) => {
    if (m.d) { const parts = m.d.split('\n').filter((x: string, i: number, a: string[]) => x || i < a.length - 1).map((d: string) => ({ s: m.s, d })); buf.current = [...buf.current, ...parts].slice(-3000); if (!paused) setLines(buf.current); }
    if (m.error) setLines((l) => [...l, { s: 'err', d: '[DAC] ' + m.error }]);
  });
  useEffect(() => { if (!paused) setLines(buf.current); }, [paused]);
  const shown = useMemo(() => (q ? lines.filter((l) => l.d.toLowerCase().includes(q.toLowerCase())) : lines), [lines, q]);
  const ref = useRef<HTMLPreElement>(null);
  useEffect(() => { if (!paused && ref.current) ref.current.scrollTop = ref.current.scrollHeight; }, [shown, paused]);
  const body = (
    <>
      <div className="row mb">
        <input className="input" style={{ maxWidth: 260 }} placeholder="로그 검색" value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="btn sm" onClick={() => setPaused(!paused)}>{paused ? <Play /> : <Pause />}{paused ? '재개' : '일시정지'}</button>
        <button className="btn sm ghost" onClick={() => { buf.current = []; setLines([]); }}><Trash2 />화면 지우기</button>
        <label className="check small"><input type="checkbox" checked={ts} onChange={(e) => setTs(e.target.checked)} />timestamps</label>
        <label className="small row" style={{ gap: 4 }}>tail<select className="input" style={{ width: 80, height: 28 }} value={tail} onChange={(e) => setTail(+e.target.value)}>{[50, 200, 1000].map((n) => <option key={n}>{n}</option>)}</select></label>
        <span className="small muted">{shown.length}줄 · <span style={{ color: '#FCA5A5' }}>■</span> stderr</span>
      </div>
      <pre ref={ref} className="log" style={{ maxHeight: compact ? 300 : 520, minHeight: 200 }}>{shown.map((l, i) => <div key={i} className={l.s === 'err' ? 'err' : ''}>{l.d}</div>)}</pre>
      {!compact && <Cmd cmd={`docker container logs -f --tail ${tail}${ts ? ' -t' : ''} ${id}`} />}
    </>
  );
  return compact ? body : <Card title="실시간 로그" extra={<code className="small muted">GET /containers/{'{id}'}/logs?follow=1</code>}>{body}</Card>;
}
