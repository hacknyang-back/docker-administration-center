// Checks every URL in content/references.yaml (needs network) and that every ref ID used in code/content exists.
// Usage: npm run check-references [-- --offline]
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import YAML from 'yaml';

const root = new URL('..', import.meta.url).pathname;
const refs: { id: string; url: string }[] = YAML.parse(readFileSync(join(root, 'content/references.yaml'), 'utf8'));
const ids = new Set(refs.map((r) => r.id));
let bad = 0;

const dup = refs.map((r) => r.id).filter((x, i, a) => a.indexOf(x) !== i);
if (dup.length) { console.log('✗ duplicate ids:', dup.join(', ')); bad++; }

// every `refs: [...]` / `ref: x` used in code or content must exist
const walk = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? (f === 'node_modules' ? [] : walk(p)) : [p]; });
const files = ['packages', 'apps/server', 'content', 'templates'].flatMap((d) => { try { return walk(join(root, d)); } catch { return []; } }).filter((f) => /\.(ts|tsx|ya?ml|md)$/.test(f) && !f.endsWith('references.yaml'));
for (const f of files) {
  const s = readFileSync(f, 'utf8');
  // template refs like `cli-container-${v}`: check each expansion is listed
  for (const m of s.matchAll(/`(cli-[a-z]+-)\$\{v\}`/g)) if (![...ids].some((i) => i.startsWith(m[1]))) { console.log('✗ no refs for prefix', m[1]); bad++; }
  for (const m of s.matchAll(/\brefs:\s*\[([^\]]*)\]/g)) for (const id of m[1].split(',').map((x) => x.trim().replace(/['"]/g, '')).filter((x) => x && !x.includes('${'))) if (!ids.has(id)) { console.log(`✗ unknown ref "${id}" in ${f.slice(root.length)}`); bad++; }
}

if (!process.argv.includes('--offline')) {
  const urls = [...new Set(refs.map((r) => r.url))];
  const res = await Promise.all(urls.map(async (u) => {
    try { const r = await fetch(u, { method: 'GET', redirect: 'follow', signal: AbortSignal.timeout(15000) }); return [u, r.status, r.url] as const; }
    catch (e) { return [u, 0, String(e)] as const; }
  }));
  for (const [u, st, final] of res) {
    if (st !== 200) { console.log(`✗ ${st} ${u}`); bad++; }
    else if (final.replace(/\/$/, '') !== u.replace(/\/$/, '')) console.log(`~ redirect ${u} → ${final}`);
  }
  console.log(`${urls.length} URLs checked`);
}
console.log(bad ? `${bad} problem(s)` : 'all references OK');
process.exit(bad ? 1 : 0);
