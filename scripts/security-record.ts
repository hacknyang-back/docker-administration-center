// Security & Trust record — one source (content/security/assurance.json) for the web page and the public document.
//   node scripts/security-record.ts manifest <commit>   SHA-256 of the shipped source files → content/security/SHA256SUMS,
//                                                       and verifiedCommit/sourceDigest in assurance.json (run on the verified commit)
//   node scripts/security-record.ts release <version>   a later release: SHA-256 of its files → content/security/RELEASE-SHA256SUMS and
//                                                       release.{version,tag,sourceFiles,sourceDigest}; the verified record is left as it is
//   node scripts/security-record.ts report              assurance.json → docs/SECURITY_AND_TRUST.md
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const REC = join(ROOT, 'content/security/assurance.json');
const SUMS = join(ROOT, 'content/security/SHA256SUMS');
const RELEASE_SUMS = join(ROOT, 'content/security/RELEASE-SHA256SUMS');
const sha = (b: Buffer | string) => createHash('sha256').update(b).digest('hex');
const [cmd, commit] = process.argv.slice(2);
const r = JSON.parse(readFileSync(REC, 'utf8'));

// what DAC runs or serves; tests and docs are not part of it, and the record itself cannot hash itself
const listFiles = () => execFileSync('git', ['ls-files', 'apps', 'packages', 'privileged', 'templates', 'content', 'scripts', 'run.sh', 'install.sh', 'package.json', 'package-lock.json', 'tsconfig.json'], { cwd: ROOT, encoding: 'utf8' })
  .split('\n').filter((f) => f && !f.startsWith('content/security/'));
const manifestText = (files: string[]) => files.map((f) => `${sha(readFileSync(join(ROOT, f)))}  ${f}`).join('\n') + '\n';

if (cmd === 'manifest') {
  if (!commit) throw new Error('usage: manifest <commit>');
  const files = listFiles();
  const text = manifestText(files);
  writeFileSync(SUMS, text);
  Object.assign(r, { verifiedCommit: commit, sourceDigest: 'sha256:' + sha(text), sourceFiles: files.length });
  writeFileSync(REC, JSON.stringify(r, null, 2) + '\n');
  console.log(`${files.length} files → content/security/SHA256SUMS, digest sha256:${sha(text)}`);
} else if (cmd === 'release') {
  if (!commit) throw new Error('usage: release <version>');
  if (!r.release) throw new Error('add release.{date,basedOn,changes,checks,notRerun} to assurance.json first');
  const files = listFiles();
  const text = manifestText(files);
  writeFileSync(RELEASE_SUMS, text);
  Object.assign(r.release, { version: commit, tag: 'v' + commit, sourceFiles: files.length, sourceDigest: 'sha256:' + sha(text) });
  writeFileSync(REC, JSON.stringify(r, null, 2) + '\n');
  console.log(`${files.length} files → content/security/RELEASE-SHA256SUMS, digest sha256:${sha(text)}`);
} else if (cmd === 'report') {
  const refs: Record<string, string> = Object.fromEntries([...readFileSync(join(ROOT, 'content/references.yaml'), 'utf8').matchAll(/- id: (\S+)\n(?:.*\n)*?\s+url: (\S+)/g)].map((m) => [m[1], m[2]]));
  const cell = (s: unknown) => String(s ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');
  const tools = (ts: { name: string; version: string; ref?: string }[]) => ts.map((t) => (t.ref && refs[t.ref] ? `[${t.name}](${refs[t.ref]}) ${t.version}` : `${t.name} ${t.version}`)).join(', ');
  const counts = (xs: { status: string }[]) => Object.entries(xs.reduce((a: Record<string, number>, x) => ({ ...a, [x.status]: (a[x.status] ?? 0) + 1 }), {})).map(([k, v]) => `${k} ${v}`).join(' · ');
  const ran = r.checks.filter((c: any) => !['NOT TESTED', 'N/A', 'BLOCKED', 'DEFERRED'].includes(c.status)).length;
  const md = `# Security & Trust — ${r.product}

> 이 문서는 \`content/security/assurance.json\`에서 생성됩니다(\`node scripts/security-record.ts report\`). DAC 웹 화면 **보안 검증**(\`#/trust\`)도 같은 기록을 보여 줍니다.
> 홍보용 배지가 아니라 검증 기록입니다. 실행하지 않은 검사는 미검증으로 표시합니다.

## 요약

| 항목 | 값 |
|---|---|
| 제품 / 버전 | ${r.product} / ${r.version} |
| 검증 대상 커밋 | \`${r.verifiedCommit}\` |
| 소스 SHA-256 (파일 ${r.sourceFiles ?? '?'}개 목록의 해시) | \`${r.sourceDigest}\` |
| 최종 검사 | ${r.verifiedAt} |
| 환경 | ${cell(r.environment)} |
| 실제 실행한 공통 검사 | ${ran} / ${r.checks.length} |
| 공통 검사 상태 | ${counts(r.checks)} |
| DAC 특화 검사 상태 | ${counts(r.productChecks)} |
| 미해결 중대 위험 | ${r.openCritical}건 |

**${r.verdict.title}** ${r.verdict.text}

${r.verdict.conditions.map((c: string) => `- ${c}`).join('\n')}

${r.scope}
${r.release ? `
## 릴리스 무결성 — v${r.release.version}

위의 판정과 아래 공통 보안 검사 결과는 검증 커밋 \`${r.verifiedCommit}\` 기준입니다. 릴리스 \`${r.release.tag}\`(${r.release.date})는 그 기록을 그대로 두고 아래 값을 따로 가집니다.

| 항목 | 값 |
|---|---|
| 기준 검증 커밋 | \`${r.release.basedOn}\` |
| 검증 커밋 이후 바뀐 범위 | ${cell(r.release.changes)} |
| 릴리스 소스 SHA-256 (파일 ${r.release.sourceFiles}개 목록 \`content/security/RELEASE-SHA256SUMS\`의 해시) | \`${r.release.sourceDigest}\` |
| 다시 실행하지 않은 검사 | ${cell(r.release.notRerun)} |

이 릴리스에서 실행한 검사:

${r.release.checks.map((c: any) => `- **${c.name}** — ${c.result}`).join('\n')}

SHA-256은 파일이 손상·변경되지 않았는지 확인하는 값이며 배포자를 증명하는 서명이 아닙니다.
` : ''}
## 공통 보안 검증 10개 분야

| ID | 검사 | 도구 | 결과 | 일자 |
|---|---|---|---|---|
${r.checks.map((c: any) => `| ${c.id} | ${c.area} — ${cell(c.title)} | ${cell(tools(c.tools))} | **${c.status}** | ${c.date} |`).join('\n')}

${r.checks.map((c: any) => `### ${c.id} ${c.area} — ${c.status}

- **검사 대상**: ${c.what}
- **결과**: ${c.result}
- **발견한 문제**: ${c.found}
- **수정과 재검사**: ${c.fixed}
- **검증하지 못한 부분**: ${c.notTested}`).join('\n\n')}

## DAC 특화 검증

| ID | 항목 | 결과 | 방법과 근거 |
|---|---|---|---|
${r.productChecks.map((c: any) => `| ${c.id} | ${cell(c.title)} | **${c.status}** | ${cell(c.how)} ${cell(c.result)} |`).join('\n')}

## 발견 사항과 보완 이력

| ID | 문제 | 유형 · 심각도 | 위험 | 수정 | 재검사 | 남은 제한 |
|---|---|---|---|---|---|---|
${r.findings.map((f: any) => `| ${f.id} | ${cell(f.title)} | ${cell(f.category)} · ${f.severity} | ${cell(f.risk)} | ${f.fixed === null ? '수정 불필요' : f.fixed ? '수정됨' : '미수정'} ${cell(f.fixedIn)} | **${f.retest}** ${cell(f.retestHow)} | ${cell(f.limits)} |`).join('\n')}

## 남은 위험과 검증하지 못한 항목

| 상태 | 항목 | 이유 |
|---|---|---|
${r.residual.map((x: any) => `| **${x.status}** | ${cell(x.title)} | ${cell(x.why)} |`).join('\n')}

## 상태의 뜻

| 상태 | 의미 |
|---|---|
${Object.entries(r.statusMeaning).map(([k, v]) => `| ${k} | ${v} |`).join('\n')}

## 직접 다시 검증하기

\`\`\`bash
${r.reverify.join('\n')}
\`\`\`

관련 문서: ${r.documents.map((d: string) => `\`${d}\``).join(', ')}
`;
  writeFileSync(join(ROOT, 'docs/SECURITY_AND_TRUST.md'), md);
  console.log('docs/SECURITY_AND_TRUST.md written');
} else { console.error('usage: node scripts/security-record.ts manifest <commit> | release <version> | report'); process.exit(2); }
