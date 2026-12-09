// Editor ↔ disk sync for Studio files. The file may also be edited outside DAC (vi, git, another tab):
// clean editor → silently follow the disk; dirty editor → show a conflict bar, never overwrite without the user's choice.
import { useCallback, useEffect, useRef, useState } from 'react';
import { lineDiff } from '../../../../packages/lint/diff';
import { get, put, ApiError } from '../lib/api';
import { toast } from '../lib/state';
import { Callout } from './ui';

type Disk = { exists: boolean; content: string; hash: string | null };

export function useFile(path: string, starter = '') {
  const [text, setText] = useState<string | null>(null);
  const [saved, setSaved] = useState('');
  const [exists, setExists] = useState(false);
  const [external, setExternal] = useState<Disk | null>(null);
  const base = useRef<string | null>(null); // hash of the disk copy the editor is based on
  const st = useRef({ text, saved }); st.current = { text, saved };
  const read = async (): Promise<Disk> => { const r = await get(`/files?path=${encodeURIComponent(path)}`); return { exists: r.exists !== false, content: r.content ?? '', hash: r.hash ?? null }; };
  const adopt = (d: Disk) => { base.current = d.hash; setExists(d.exists); setText(d.exists ? d.content : starter); setSaved(d.exists ? d.content : ''); setExternal(null); };
  useEffect(() => {
    let alive = true;
    read().then((d) => alive && adopt(d)).catch((e) => toast('err', (e as Error).message));
    const t = setInterval(async () => {
      const d = await read().catch(() => null);
      if (!alive || !d || d.hash === base.current) return;
      const { text: cur, saved: sv } = st.current;
      if (cur === null || cur === sv || cur === d.content) { adopt(d); toast('info', `${path.split('/').pop()}: DAC 밖에서 바뀐 내용을 불러왔습니다`); }
      else setExternal(d);
    }, 3000);
    return () => { alive = false; clearInterval(t); };
  }, [path]);
  /** Throws on conflict (caller should stop, e.g. not run `compose up` on a stale file). */
  const save = useCallback(async (overwrite = false) => {
    try {
      const r = await put('/files', { path, content: st.current.text, base: base.current, overwrite });
      base.current = r.hash; setSaved(st.current.text ?? ''); setExists(true); setExternal(null);
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) { const d = await read(); setExternal(d); }
      throw e;
    }
  }, [path]);
  return { text, setText, saved, dirty: text !== null && text !== saved, exists, external, save, loadDisk: () => external && adopt(external) };
}

export function ConflictBar({ f, name }: { f: ReturnType<typeof useFile>; name: string }) {
  const [show, setShow] = useState(false);
  if (!f.external) return null;
  const d = f.external;
  return (
    <Callout kind="warn" title={`${name}이(가) DAC 밖에서 ${d.exists ? '변경' : '삭제'}되었습니다`}>
      <p className="small">편집기에 저장하지 않은 내용이 있어 자동으로 불러오지 않았습니다. 그대로 저장하면 바깥의 변경을 덮어씁니다.</p>
      <div className="row">
        <button className="btn sm" onClick={f.loadDisk}>디스크 내용 불러오기 (내 편집 버림)</button>
        <button className="btn sm danger" onClick={() => f.save(true).then(() => toast('ok', `${name} 덮어씀`)).catch(() => {})}>내 내용으로 덮어쓰기</button>
        {d.exists && <button className="btn sm ghost" onClick={() => setShow(!show)}>{show ? '차이 숨기기' : '차이 보기 (디스크 → 편집기)'}</button>}
      </div>
      {show && <pre className="log small mt" style={{ maxHeight: 260 }}>{lineDiff(d.content, f.text ?? '').filter((l) => l.op !== ' ').map((l, i) => <div key={i} style={{ color: l.op === '+' ? 'var(--ok)' : 'var(--err)' }}>{l.op} {l.text}</div>)}</pre>}
    </Callout>
  );
}
