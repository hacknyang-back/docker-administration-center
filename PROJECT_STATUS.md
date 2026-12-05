# PROJECT_STATUS

갱신: 2026-12-05 · 버전 0.1.0 · 브랜치 `master`

## 현재 단계

**M0–M7 기능 구현 완료, 실제 Docker 실측 대기.** 모든 Docker 화면은 가짜 Engine(`tests/fixtures/fake-engine.ts`)으로 동작·화면 검증을 마쳤습니다.
이 VM에는 아직 Docker가 설치되어 있지 않습니다(`/var/run/docker.sock` 없음) → 사용자 작업 #2·#3 후 실측합니다.

| 단계 | 구현 | 화면 검증 (가짜 Engine) | 실제 Docker 실측 |
|---|---|---|---|
| M0 기반 | ✅ | ✅ | — (Docker 불필요) |
| M1 설치 센터 | ✅ | ✅ 확인 창·CLI 미리보기까지 E2E | ⏳ 사용자가 sudo로 설치 실행 필요 |
| M2 핵심 운영 | ✅ | ✅ | ⏳ |
| M3 Dockerfile·Build·Registry | ✅ | ✅ | ⏳ (빌드·캐시·로컬 레지스트리) |
| M4 Compose·Templates | ✅ | ✅ | ⏳ (3-Tier 연동 검증) |
| M5 교육 | ✅ | ✅ | ⏳ (Easy 단계 verify 조건) |
| M6 Engine·Monitoring | ✅ | ✅ | ⏳ (daemon.json 적용·복원) |
| M7 문서·감사 | ✅ | ✅ 전 화면 감사 | — |

## 환경

| 항목 | 값 |
|---|---|
| OS | Ubuntu 22.04.5 LTS (jammy), kernel 6.8, VMware, amd64, 4 vCPU, 7.7 GB |
| Node.js | 26.x (TS 직접 실행) |
| Docker | **미설치** |
| 테스트 브라우저 | Playwright Chromium (`~/.cache/ms-playwright`) |

## 차단 요소

1. Docker 설치는 sudo 비밀번호가 필요해 사용자가 DAC 설치 센터에서 직접 시작해야 함 (USER_ACTIONS #2).
2. Playwright MCP 플러그인은 `/opt/google/chrome`을 요구 → 프로젝트 로컬 Chromium 스크립트로 대체 중 (USER_ACTIONS #7, 선택).

## 미완료 / 알려진 한계

- 실제 Docker 환경 실측 전체 (위 표의 ⏳).
- 영어(en) 모드는 공통 UI(메뉴·버튼·배지)만 번역, 각 페이지 본문·학습 콘텐츠는 한국어.
- Compose Watch는 설명과 명령 안내만 (DAC가 watch 프로세스를 띄우지 않음).
- Docker Scout, SSH 원격 Context, Rootless 설치는 소개만.
- 방화벽 규칙 변경 기능 없음 (요구사항상 읽기 전용).

## 다음 작업

1. 사용자: Docker 설치(#2) → docker 그룹 적용(#3).
2. 실측: `docs/TEST_REPORT.md` §4 체크리스트 순서대로 (Easy 20단계 → 템플릿 15종 → daemon.json 적용·복원).
3. 실측에서 나온 차이 수정 후 v0.2.0 태그.
