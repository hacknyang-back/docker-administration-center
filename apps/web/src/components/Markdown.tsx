// Minimal markdown for learn modules: ##/### headings, - lists, ```code```, **bold**, `code`. Builds React nodes (no innerHTML).
import type { ReactNode } from 'react';
import { Cmd } from './ui';

function inline(s: string): ReactNode[] {
  return s.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).filter(Boolean).map((p, i) =>
    p.startsWith('**') ? <b key={i}>{p.slice(2, -2)}</b> : p.startsWith('`') ? <code key={i}>{p.slice(1, -1)}</code> : p);
}

export function Markdown({ text }: { text: string }) {
  const out: ReactNode[] = [];
  const lines = text.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (l.startsWith('```')) { const buf: string[] = []; while (++i < lines.length && !lines[i].startsWith('```')) buf.push(lines[i]); out.push(<Cmd key={i} cmd={buf.join('\n')} />); }
    else if (l.startsWith('### ')) out.push(<h3 key={i}>{inline(l.slice(4))}</h3>);
    else if (l.startsWith('## ')) out.push(<h2 key={i}>{inline(l.slice(3))}</h2>);
    else if (l.startsWith('- ')) { const items: string[] = []; for (; i < lines.length && lines[i].startsWith('- '); i++) items.push(lines[i].slice(2)); i--; out.push(<ul key={i}>{items.map((x, j) => <li key={j}>{inline(x)}</li>)}</ul>); }
    else if (l.trim()) out.push(<p key={i}>{inline(l)}</p>);
  }
  return <div className="prose">{out}</div>;
}
