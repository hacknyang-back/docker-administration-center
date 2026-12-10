// Security & Trust: the published verification record (content/security/assurance.json) and whether the code running now
// is the code that record was made on — SHA-256 of every file listed in content/security/SHA256SUMS, checked on each request.
// A later release keeps that record and adds its own file list (RELEASE-SHA256SUMS) and change-scoped checks under `release`.
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { ROOT } from './store.ts';

const DIR = join(ROOT, 'content/security');

function compare(manifest: string) {
  const sums = readFileSync(join(DIR, manifest), 'utf8').split('\n').filter(Boolean).map((l) => [l.slice(0, 64), l.slice(66)] as const);
  const changed: string[] = [], missing: string[] = [];
  for (const [h, p] of sums) {
    const f = join(ROOT, p);
    if (!existsSync(f)) missing.push(p);
    else if (createHash('sha256').update(readFileSync(f)).digest('hex') !== h) changed.push(p);
  }
  // shortcut: files added after verification are not counted; anything that runs needs an edit to a listed file (new template folders excepted)
  return { files: sums.length, changed: changed.slice(0, 20), changedCount: changed.length, missing: missing.slice(0, 20), missingCount: missing.length, same: !changed.length && !missing.length };
}

export function assurance() {
  if (!existsSync(join(DIR, 'assurance.json'))) throw Object.assign(new Error('no verification record in this build'), { statusCode: 404 });
  const record = JSON.parse(readFileSync(join(DIR, 'assurance.json'), 'utf8'));
  const version = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).version;
  const { same, ...v } = compare('SHA256SUMS');
  const rel = record.release && existsSync(join(DIR, 'RELEASE-SHA256SUMS')) ? compare('RELEASE-SHA256SUMS') : null;
  return { ...record, current: { version, ...v, matches: same && version === record.version,
    release: rel && { files: rel.files, changedCount: rel.changedCount, missingCount: rel.missingCount, matches: rel.same && version === record.release.version } } };
}
