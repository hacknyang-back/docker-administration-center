#!/usr/bin/env python3
"""Regenerate docs/REFERENCE_MAPPING.md from content/references.yaml and every place that cites a ref id."""
import os, re, yaml, glob, collections
os.chdir(os.path.join(os.path.dirname(__file__), '..'))
refs = yaml.safe_load(open('content/references.yaml'))
refs = refs['references'] if isinstance(refs, dict) else refs
ids = {r['id'] for r in refs}
use = collections.defaultdict(set)
files = [f for g in ('apps/**/*.ts', 'apps/**/*.tsx', 'packages/**/*.ts', 'content/**/*.yaml', 'content/**/*.md', 'templates/**/template.yaml') for f in glob.glob(g, recursive=True) if 'references.yaml' not in f]
for f in files:
    t = open(f, encoding='utf8').read()
    for i in ids:
        if re.search(r"['\"\[\s,]" + re.escape(i) + r"['\"\],\s]", t): use[i].add(f)
def area(f):
    for k, v in [('content/easy', 'Easy Center'), ('content/learn', 'Learning'), ('content/troubleshooting', 'Troubleshooting'), ('templates/', 'Templates'), ('packages/actions', 'Action Registry'), ('content/', 'Content'), ('apps/web/src/pages/', 'UI: ' + os.path.basename(f).split('.')[0]), ('apps/server', 'Server')]:
        if f.startswith(k): return v
    return f
out = ['# 공식 레퍼런스 매핑 (REFERENCE_MAPPING)', '', '> 자동 생성: `python3 scripts/gen-reference-mapping.py` — 원본은 `content/references.yaml` (URL 검증: `npm run check-references`).', '',
       f'레퍼런스 {len(refs)}개 · 고유 URL {len({r["url"] for r in refs})}개 · 사용처가 있는 항목 {sum(1 for r in refs if use[r["id"]])}개', '', '| ID | 제목 | 사용 영역 |', '|---|---|---|']
for r in sorted(refs, key=lambda r: r['id']):
    a = sorted({area(f) for f in use[r['id']]})
    title = r['title']['ko'] if isinstance(r['title'], dict) else r['title']
    out.append(f"| [`{r['id']}`]({r['url']}) | {title} | {', '.join(a) or '—'} |")
open('docs/REFERENCE_MAPPING.md', 'w').write('\n'.join(out) + '\n')
print(len(refs), sum(1 for r in refs if use[r['id']]))
