// Build-context preview. shortcut: simplified .dockerignore matcher (*, **, ?, !negation); the real build is authoritative.
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';

export function toRegex(pattern: string) {
  let p = pattern.replace(/^\/+|\/+$/g, '');
  let re = '';
  for (let i = 0; i < p.length; i++) {
    const c = p[i];
    if (c === '*') { if (p[i + 1] === '*') { re += '.*'; i++; if (p[i + 1] === '/') i++; } else re += '[^/]*'; }
    else if (c === '?') re += '[^/]';
    else re += c.replace(/[.+^${}()|[\]\\]/g, '\\$&');
  }
  return new RegExp(`^${re}(/.*)?$`);
}

export function makeMatcher(text: string) {
  const rules = text.split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'))
    .map((l) => ({ neg: l.startsWith('!'), re: toRegex(l.replace(/^!/, '')) }));
  return (path: string) => { let ignored = false; for (const r of rules) if (r.re.test(path)) ignored = !r.neg; return ignored; };
}

export function contextFiles(root: string) {
  const ig = existsSync(join(root, '.dockerignore')) ? readFileSync(join(root, '.dockerignore'), 'utf8') : '';
  const ignored = makeMatcher(ig);
  const included: { path: string; size: number }[] = [];
  const excluded: { path: string; size: number }[] = [];
  const walk = (d: string) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const full = join(d, e.name); const rel = relative(root, full);
      if (e.isDirectory()) { if (ignored(rel)) { excluded.push({ path: rel + '/', size: 0 }); continue; } walk(full); }
      else (ignored(rel) ? excluded : included).push({ path: rel, size: statSync(full).size });
      if (included.length + excluded.length > 5000) return;
    }
  };
  walk(root);
  const sum = (xs: { size: number }[]) => xs.reduce((s, x) => s + x.size, 0);
  return { dockerignore: ig, included, excluded, includedBytes: sum(included), excludedBytes: sum(excluded) };
}
