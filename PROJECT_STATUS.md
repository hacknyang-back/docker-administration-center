# PROJECT_STATUS

갱신: 2026-12-10 · 버전 0.1.0 (+ Unreleased) · 브랜치 `master`

## 현재 단계

**실제 Docker Engine 실측 단계.** Docker 29.10.1이 설치되어 핵심 운영·외부 자원 발견·Compose 토폴로지·Studio 파일 충돌·웹 터미널 PTY를 실제 Engine에서 검증했습니다 (`npm run e2e:real` 49/49, 상세: `docs/TEST_REPORT.md` §4).
제품 원칙(실제 상태 = CLI = GUI = 시각화)은 `CLAUDE.md` 맨 위에 있습니다.
UI/UX 고도화(기능 추가 없음) 완료: 변경 전후 캡처, 개선 노트, 검증 결과는 `docs/ui/README.md`에 있습니다 (전 화면 감사 248 화면 문제 0, e2e:real 49/49).
**기능 실증 감사 완료 (2026-12-10)**: 기능 102개 중 83개를 실제 Engine에서 L4 이상으로 확인했습니다(PASS 52, FIXED 31). 결함 36건을 수정했고, `e2e:functional` 248/248입니다. root helper 작업은 BLOCKED입니다. 상세: `docs/verification/`.

| 단계 | 구현 | 화면 검증 (가짜 Engine) | 실제 Docker 실측 |
|---|---|---|---|
| M0 기반 | ✅ | ✅ | — (Docker 불필요) |
| M1 설치 센터 | ✅ | ✅ 확인 창·CLI 미리보기까지 E2E | ⏳ Docker가 DAC 밖에서 설치됨 → 깨끗한 VM에서 재실측 필요 |
| M2 핵심 운영 | ✅ | ✅ | ✅ 컨테이너·이미지·네트워크·볼륨·로그·stats·터미널(vi/vim) |
| M3 Dockerfile·Build·Registry | ✅ | ✅ | ✅ 빌드·Build Checks·재빌드·취소, 로컬·인증 레지스트리 · Docker Hub push ⏳(계정) |
| M4 Compose·Templates | ✅ | ✅ | ✅ config = CLI, 배포·재배포·데이터 유지, 템플릿 15종 |
| M5 교육 | ✅ | ✅ | ✅ Easy 20단계 verify, 학습 39개 열기 |
| M6 Engine·Monitoring | ✅ | ✅ | ◐ 모니터링·이벤트·보안표·Context·정리 ✅ · daemon.json 적용·서비스 ⏳(sudo) |
| M7 문서·감사 | ✅ | ✅ 전 화면 감사 | — |

## 환경

| 항목 | 값 |
|---|---|
| OS | Ubuntu 22.04.5 LTS (jammy), kernel 6.8, VMware, amd64, 4 vCPU, 7.7 GB |
| Node.js | 26.x (TS 직접 실행) |
| Docker | Engine 29.10.1 (API 1.57), Compose 5.8.1, Buildx 0.39.1 — DAC 밖에서 설치됨 |
| 테스트 브라우저 | Playwright Chromium (`~/.cache/ms-playwright`) |

## 차단 요소

1. 깨끗한 Ubuntu → DAC 설치 센터로 Docker 설치 실측은 스냅샷 복원과 sudo가 필요 (USER_ACTIONS #1·#2·#6).
2. Playwright MCP 플러그인은 `/opt/google/chrome`을 요구 → 프로젝트 로컬 Chromium 스크립트로 대체 중 (USER_ACTIONS #7, 선택).

## 미완료 / 알려진 한계

- 실제 환경 미검증 항목: `docs/TEST_REPORT.md` §4.4.
- 통신 근거는 환경 변수·명령·bind mount 파일만 읽음 (이미지 안의 설정 파일은 읽지 않음 → TCP 확인으로 직접 검증).
- 영어(en) 모드: 메뉴, 상단 상태, 화면 제목·설명, 공용 컴포넌트, 확인 창, 대시보드, 주요 목록은 번역됨. 설치·Engine·Compose·Dockerfile·터미널 본문과 학습 콘텐츠는 한국어.
- CSP 헤더 없음 (약화하지 않음, 추가는 별도 보안 작업). `docs/ui/README.md` '발견한 문제와 미해결 사항'.
- Compose Watch는 설명과 명령 안내만 (DAC가 watch 프로세스를 띄우지 않음).
- Docker Scout, SSH 원격 Context, Rootless 설치는 소개만.
- 방화벽 규칙 변경 기능 없음 (요구사항상 읽기 전용).

## 다음 작업

1. 깨끗한 VM 스냅샷 + sudo: 설치 센터 → Docker 설치 → docker 그룹 → `sg docker`, 서비스 관리, daemon.json 적용·복원, 제거. root 관련 수정(DEF-13, 32, 35)도 이때 실측합니다.
2. `docs/verification/REMEDIATION_REPORT.md`의 남은 제한(터미널에서 바꾼 원격 Context 표시, 파일 쓰기 TOCTOU, Engine 상태 시간 초과)을 검토합니다.
3. v0.2.0 태그.
