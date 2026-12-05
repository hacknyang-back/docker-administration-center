# CLAUDE.md — DAC 작업 규칙

요구사항 원본: `docs/REQUIREMENTS.md` (v2.0). 진행 상태: `PROJECT_STATUS.md`. 사람이 할 일: `docs/USER_ACTIONS.md`.

## 구조

```
apps/server/        Fastify 5 (Node 26이 .ts를 직접 실행 — import 경로에 .ts, 지울 수 있는 타입 문법만)
  main.ts           127.0.0.1 바인딩, 토큰 쿠키, Host/Origin 검사
  actions.ts        Action Registry 핸들러 (ID → Engine API / docker CLI / helper)
  adapters/         docker.ts (Unix socket, API 버전 협상), system.ts
  lib/              jobs(작업 실행·마스킹), privileged(sudo -S / helper), verify(검증 조건), content, store(SQLite)
  routes/           api.ts (/api/*), ws.ts (/ws/logs|stats|events|exec|jobs)
apps/web/src/       React 19 + Vite 8. pages/*.tsx = 메뉴 1개, components/ = 공용
packages/actions/   registry.ts — 모든 작업의 메타데이터(제목, CLI, API, 위험도, 권한, refs, learn)
packages/lint/      dockerfile / compose / buildlog / diff (순수 함수, 단위 테스트 대상)
packages/visual/    개념 애니메이션 장면 데이터
privileged/         dac-helper.sh (고정 작업 ID만), setup-helper.sh
content/            references.yaml(유일한 URL 출처), learn/*.md, easy/*.yaml, troubleshooting/*.yaml, …
templates/<id>/     프로젝트 템플릿 15종 (template.yaml + 파일)
tests/unit          Vitest · tests/e2e/audit.ts 전 화면 감사 · tests/fixtures/fake-engine.ts
```

## 명령

| 목적 | 명령 |
|---|---|
| 개발 | `npm run dev` |
| 빌드 | `npm run build` |
| 단위 테스트 | `npm test` |
| 타입 | `npm run typecheck` |
| 레퍼런스 URL 검증 | `npm run check-references` (`--offline`: ID만) |
| Docker 없이 실행 | `npm run mock` → 127.0.0.1:7481 |
| 화면 감사 | `npm run e2e:mock -- --routes dashboard,containers --widths 1440 --themes light,dark --langs ko,en` |
| 매핑 문서 재생성 | `python3 scripts/gen-reference-mapping.py` |

콘텐츠(content/)는 DAC_DEV 가 없으면 메모리에 캐시됩니다 → 바꾼 뒤 서버 재시작.

## 새 작업(Action) 추가

1. `packages/actions/registry.ts`에 `C({...})`(docker socket) 또는 `R({...})`(root) 추가: `id`, `title{ko,en}`, `cli(a)`, `api(a)`, `risk`, `refs`, `learn`.
2. `apps/server/actions.ts`에 같은 ID의 핸들러. 인자는 `need()`로 검증. root 작업은 `runHelper(id, arg, pw, …)`.
3. root 작업이면 `privileged/dac-helper.sh`의 `case`에도 같은 ID 추가 (인자는 고정 형식만).
4. 웹에서는 `runAction(id, args)` — 위험/root 작업은 확인 창이 자동으로 뜹니다.

## 콘텐츠 추가

- 레퍼런스: `content/references.yaml`에 id/title/url 추가 → `npm run check-references`.
- 학습 모듈: `content/learn/<id>.ko.md` (front matter: id, area, title, level, oneLiner, scenes, labs, related, refs).
- 트러블슈팅: `content/troubleshooting/*.yaml` (match 정규식, checks, fixes, refs).
- 템플릿: `templates/<id>/template.yaml` + 파일. 이미지 태그는 Docker Hub에서 존재 확인.

## 금지 사항

- 웹에서 임의 호스트 셸/임의 root 명령 실행 기능을 만들지 않는다. root는 helper의 고정 작업 ID만.
- sudo 비밀번호를 저장·로그·DB에 남기지 않는다 (작업 args에서 `password` 삭제, 로그는 `mask()`).
- 레퍼런스 URL을 추측하지 않는다 — `content/references.yaml`에 있고 검증된 것만.
- Docker/이미지 버전을 하드코딩하지 않는다 — Engine API 협상값, Docker Hub 조회값 사용.
- 0.0.0.0 바인딩 금지. 실습 포트도 기본 `127.0.0.1:`.
- 사용자 개인 정보(이메일 등)를 외부 요청에 넣지 않는다.
- 실습 자원에는 라벨 `com.hacknyang.dac.managed=true`(+ lab/step)를 붙인다.
