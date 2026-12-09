# 회귀 검증 보고 (REGRESSION_REPORT)

이 문서는 2026-12-10에 수정을 모두 반영한 뒤 실행한 회귀 검증 기록입니다. 기능 목록과 상태는 [FUNCTIONAL_AUDIT.md](FUNCTIONAL_AUDIT.md)에, 결함 기록은 [REMEDIATION_REPORT.md](REMEDIATION_REPORT.md)에 있습니다.

## 1. 기존 테스트

| 테스트 | 수정 전 (`f66a99c`) | 수정 후 | 종류 |
|---|---|---|---|
| `npm test` (Vitest) | 6개 파일 15건 | 7개 파일 **25건 통과** (기존 15건 유지, 추가 10건) | 단위 · 가짜 Engine |
| `npm run typecheck` | 통과 | 통과 | 정적 |
| `npm run build` | 통과 | 통과 | 빌드 |
| `npm run check-references -- --offline` | 통과 | 통과 (ID만, URL 접속 안 함) | 콘텐츠 |
| `npm run e2e:real` (8012, 실제 Engine) | 49/49 | **49/49** | 실측 |
| 전 화면 감사 `tests/e2e/audit.ts` (가짜 Engine, × 1440·420 × 라이트·다크 × ko·en) | UI/UX 단계: 31개 경로 248화면 문제 0 | 기본 24개 경로 192화면 중 190화면 문제 0. 대시보드 2화면은 재감사 8/8 문제 0 | 화면 · 가짜 Engine |
| UI 상호작용 점검(모바일 서랍, 명령 팔레트, 필터 칩, 검색, 확인 창, 포커스, 테마·언어) | 21/21 | **21/21** | 실측(8012) |

대시보드 2화면의 문제는 `net::ERR_NETWORK_CHANGED`였습니다. 같은 시각에 기능 감사가 Docker 네트워크(브리지 인터페이스)를 만들고 지우면서 Chromium이 네트워크 변경을 감지한 것입니다. 기능 감사가 끝난 뒤 대시보드만 다시 감사해(8화면) 문제가 0인 것을 확인했습니다.

삭제하거나 기준을 낮춘 테스트는 없습니다. `functional-audit.ts`의 cap-drop 검사 기대값은 `NET_RAW`에서 `CAP_NET_RAW`로 바꿨습니다. 이것은 기준 완화가 아니라, CLI가 실제로 저장하는 표기에 맞춘 것입니다(DEF-18).

## 2. 추가 테스트

- `tests/unit/remediation.test.ts`: 8건. 가짜 Engine Unix 소켓을 쓰며, 결함별 회귀 테스트입니다.
- `tests/unit/mask.test.ts`: +2건
- `tests/e2e/functional-audit.ts` (`npm run e2e:functional`): 실제 Engine 감사입니다. 15개 영역, 248개 검사로 이루어져 있습니다.

### 최종 실행 (수정 전부 반영, 8012, 2026-12-10)

| 영역 | 결과 | 내용 |
|---|---|---|
| engine | 22/22 | 버전·API·Context·프록시·토큰·설정 바인딩·심볼릭 링크·리디렉션·설치 상태 |
| containers | 38/38 | 처음 실행은 37/38: cap-drop 기대값이 수정 전 표기였습니다. 기대값을 고쳐 다시 실행해 38/38 |
| images | 24/24 | pull·취소·Build Checks·빌드·취소·재빌드·prune |
| netvol | 30/30 | subnet·internal·DNS·격리·볼륨 영속성(SHA-256)·백업·복원·prune |
| registry | 11/11 | 로컬 + htpasswd 레지스트리 login → push → pull → logout |
| compose | 24/24 | config = CLI, up --wait, 요청 흐름, 로그, 재배포 후 데이터 유지, build·pull, 취소 |
| recovery | 5/5 | Scenario E |
| templates | 32/32 | 15종 모두 up → 검증 → down -v |
| monitoring | 4/4 | df·호스트·이벤트·보안표 |
| jobs | 4/4 | 중복 실행·History·jobs WS·끝난 작업 취소 |
| easy | 23/23 | 20단계 + 진행률 + stale |
| content | 5/5 | 학습 39개·레퍼런스 ID·daemon.json 검증·Hub 조회 |
| trouble | 8/8 | 실제 오류 문구 → 항목 |
| sync | 9/9 | Scenario F |
| ui | 8/8 | Playwright: 목록 반영·Inspect 마스킹·History·정리 미리보기 = 실제 |
| cleanup | 1/1 | 감사 컨테이너 0 |
| **합계** | **248/248** | 첫 실행 247/248, 위 1건 재실행 |

원본 결과(비밀 값은 가림)는 [evidence/functional-audit-final.json](evidence/functional-audit-final.json)과 [evidence/functional-audit-final-containers-rerun.json](evidence/functional-audit-final-containers-rerun.json)에 있습니다.

### 별도 실측 (스크립트 밖)

| 확인 | 결과 |
|---|---|
| 소켓 없는 DAC(8013) | 화면 `Daemon 중지` + 원인·복구 안내, 작업 503·failed, `/cli/compose-ls` `data:null`, Easy 정리 검증 실패(DEF-07, 25) |
| 소켓 권한 000(8014) | 화면 `socket 권한 없음`, 작업 403. 원인 안내 수정 전후 캡처(DEF-36) |
| Engine 연결 단절·복귀(소켓 프록시, 8017) | 이벤트 피드 재연결, 중복 0(DEF-23) |
| DAC 재시작 중 빌드 | 작업 `interrupted`, 빌드 프로세스 0(DEF-14) |
| 원격 Context | DAC의 compose/build는 로컬 Engine을 향함. DAC에서 tcp Context 전환은 거부(DEF-08) |
| 설정 API로 바인딩 변경 | 루프백 127.0.0.2로 재현 → 수정 후 127.0.0.1 유지(DEF-09) |
| 포그라운드 실행 | hello-world 출력·exit 0·컨테이너 0. `exit 4`는 failed(DEF-12) |
| 실습 정리 일부 실패 | 화면에 "DAC 실습 자원만 정리 실패: 1 lab resource(s) still in use…" 오류 알림(DEF-11, [캡처](evidence/lab-cleanup-partial-failure-toast.webp)) |
| 자격 증명 헬퍼 없음 | CLI와 DAC 모두 "error getting credentials" 실패(DEF-28) |
| `registry.has`에 일반 HTTP 서버 | 템플릿 검증 `ok:false`(DEF-30) |

## 3. 실제 설치 및 실행

- Docker 설치 자체(설치 센터의 `install.apt`)는 **BLOCKED**입니다.
  - Docker는 DAC 밖에서 이미 설치되어 정상 동작 중입니다.
  - 요청서가 정상 Docker의 강제 제거를 금지합니다.
  - sudo 비밀번호도 쓰지 않았습니다.
- 대신 설치 센터의 읽기 기능을 각 명령 결과와 대조했습니다.
  - 패키지 5종 설치 상태 = `dpkg-query`
  - 서비스 상태 = `systemctl is-active docker`
  - 그룹 = `id -nG`
- 깨끗한 VM에서 설치부터 다시 실측하는 일은 [USER_ACTIONS](../USER_ACTIONS.md)의 기존 항목으로 남아 있습니다.

## 4. 통합 시나리오

A–F 여섯 시나리오를 모두 실제 Engine에서 통과했습니다. 흐름은 [FUNCTIONAL_AUDIT.md §4](FUNCTIONAL_AUDIT.md#4-통합-시나리오-요청서-18-실제-engine)에 있습니다.

## 5. 기존 Docker 자원 보존

감사 시작 전 기록과 정리 후 상태를 비교했습니다.

| 항목 | 시작 전 | 정리 후 |
|---|---|---|
| 이미지 | 7개 (python:3.13-alpine, postgres:16-alpine, alpine:latest, nginx:alpine, redis:7-alpine, busybox:latest, hello-world:latest), 661.4 MB | **같은 7개, 같은 이미지 ID**, 661.4 MB |
| 컨테이너 | 0 | 0 |
| 볼륨 | 0 | 0 |
| 네트워크 | bridge, host, none | bridge, host, none |
| 빌드 캐시 | 10개, 2.296 MB | **같은 10개**(생성 시각 13:38–14:36 UTC), 2.296 MB |
| Context | default | default (`~/.docker/config.json` 없음, 변경 없음) |
| 사용자 DAC(8002)·워크스페이스 `~/dac-workspace` | — | 감사가 쓰지 않음(감사 인스턴스는 별도 데이터·워크스페이스·`DOCKER_CONFIG`) |

## 6. 검증용 자원 정리

- **컨테이너·네트워크·볼륨**: 감사 스크립트가 정리했습니다(`aud<pid>-…`, `lab=audit|easy`, 템플릿 프로젝트). 수동 재현용 자원(aud-labnet, aud-ext, aud-tnet, shop-web 등)도 바로 지웠습니다.
- **이미지 19개**: 감사가 받거나 만든 이미지를 태그 단위로 삭제했습니다(강제 삭제 없음).
  - 받은 이미지: registry:2, httpd:2.4-alpine, wordpress:6, mariadb:11, mysql:8.4, postgres:17-alpine, node:22-alpine, python:3.12-slim, alpine:3.20, busybox:stable
  - 만든 이미지: 템플릿·Easy·감사 빌드 이미지
- **빌드 캐시 147개**: 감사 중에 생긴 기록만 ID로 지웠습니다.
  - 생성 시각이 감사 시작 이후이고, 다른 기록의 부모가 아닌 것부터 차례로 지웠습니다.
  - `docker buildx prune --filter id=<ID>`를 썼고, 공유 기록은 `--all`을 붙였습니다. 범위는 그 ID 하나뿐입니다.
  - 시작 전 10개는 그대로입니다.
- **임시 데이터**: 감사용 DAC 인스턴스(8012~8017)와 가짜 Engine(7481)을 종료했습니다. 임시 `DOCKER_CONFIG`(일회용 레지스트리 테스트 계정 포함)와 프록시 소켓을 삭제했습니다.
- **실행하지 않은 명령**: `docker system prune`, `docker builder prune`(전체), `docker volume prune`(전체)은 실행하지 않았습니다.

## 7. 남은 문제

- **BLOCKED 9건**: root helper 작업 전부(설치·서비스·daemon.json·방화벽·journal·제거·linger·postinstall), 호스트 전체 정리, Docker Hub login/push
- **코드로만 확인한 수정 8건**: DEF-13, 24, 26, 27, 29, 32, 33, 35
- **제한 사항**: 터미널에서 원격 Context로 바꾼 경우의 표시 차이, 파일 쓰기 TOCTOU, `engineState` 시간 초과 표시, `/ports/free`의 `ss` 실패 처리
- **알려진 제품 위험 유지**: 단일 토큰 권한, Easy 고정 이름. [KNOWN_ISSUES](../KNOWN_ISSUES.md) P0

## 8. 기능 완성도 평가

인벤토리 102개 기능의 상태는 다음과 같습니다.

| 상태 | 수 | 비율 |
|---|---|---|
| PASS | 52 | 51% |
| FIXED | 31 | 30% |
| PARTIAL | 5 | 5% |
| BLOCKED | 9 | 9% |
| N/A | 3 | 3% |
| NOT TESTED | 2 | 2% |

- **실측된 기능**: 83개(81%)를 실제 Engine에서 L4(실제 자원 상태) 이상으로 확인했습니다. 이 중 31개는 이번에 결함을 고친 뒤 다시 확인한 것입니다.
- **실측하지 못한 기능**: 대부분 root 권한이나 사용자 승인이 필요한 작업입니다. 이 부분이 다음 실측 대상입니다(깨끗한 VM 스냅샷 + sudo).
- **핵심 운영 경로**: 컨테이너·이미지·빌드·네트워크·볼륨·레지스트리·Compose·템플릿·Easy가 모두 이 기준을 충족했습니다. 실패가 성공으로 기록되던 경로(DEF-03, 05, 06, 11, 12, 13, 29)와 호스트 경계를 넘던 경로(DEF-01, 02, 09, 21, 35)를 닫았습니다.
