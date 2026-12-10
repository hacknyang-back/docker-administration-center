# 테스트 보고 (TEST_REPORT)

실행일: 2026-12-05 (가짜 Engine) · **2026-12-09 (실제 Engine)** · **2026-12-10 (기능 실증 감사, 실제 Engine)** · **2026-12-10 (보안 검증, §9)** · **2026-12-10 (v0.2.0 릴리스 회귀, §10)** · **2026-12-10 (교육 그림 정확성, §11·§12, v0.2.1)** · Ubuntu 22.04.5 (VMware), Node 26, Docker Engine 29.10.1 (API 1.57), Compose 5.8.1, Buildx 0.39.1

> 2·3절은 **가짜 Engine** 결과, **4절과 8절이 실제 Docker Engine 실측**입니다. 4절에서 "미검증"으로 적은 항목은 아직 실제 환경에서 확인하지 않은 것입니다. 8절(2026-12-10 기능 감사)이 확인한 항목은 4.4·4.5보다 우선합니다.

## 1. 자동 테스트

| 종류 | 명령 | 결과 |
|---|---|---|
| 단위 테스트 (Vitest) | `npm test` | **35/35 통과** (8 파일, 2026-12-10) — Dockerfile lint, 빌드 로그 파서, Compose lint, 비밀 마스킹, line diff, 토폴로지 통신 근거 추출, 보안(§9) |
| 타입 검사 | `npm run typecheck` | 오류 0 |
| 웹 빌드 | `npm run build` | 성공 |
| 레퍼런스 | `npm run check-references` | 126 URL 실접속 OK, ID 무결성 OK (2026-12-10) |
| 템플릿 이미지 태그 | Docker Hub API | 14/14 존재 |

## 2. 전 화면 감사 (Playwright Chromium, `tests/e2e/audit.ts`)

- 대상: 메뉴 21개 + 상세 화면 8개 (easy 단계, learn 모듈, 트러블슈팅 항목, 템플릿, Compose/Dockerfile 프로젝트, 컨테이너·이미지 상세)
- 조합: 폭 1024 / 1280 / 1440 / 1920 × 라이트·다크 × ko·en = **464 화면**
- 검사: 요소 넘침, 한 단어가 글자 단위로 끊기는 줄바꿈, 페이지 가로 스크롤, 콘솔 오류
- 결과: **464 화면, 문제 0**
- 자동 검사로 못 잡는 부분은 스크린샷을 직접 보고 수정: Compose 구성도 글자 크기·겹침, 레지스트리 장면 영역 폭, 템플릿 정렬·README 위치, 모니터링 타임라인 글자 크기

## 3. 기능 흐름 (가짜 Engine)

| 흐름 | 확인 내용 | 결과 |
|---|---|---|
| 설치 마법사 → root 확인 창 | CLI 미리보기, 비밀번호 입력란 (`tests/e2e/flow-install.ts`, 실제 서버 7480) | PASS |
| 실시간 stats | Monitoring·컨테이너 상세에서 CPU/메모리/PIDs 갱신 | PASS (가짜 Engine 스트림 버그 수정 후) |
| 이벤트 스트림 | WebSocket 수신 → 목록·타임라인 표시 | PASS |
| 템플릿 복사·검증 | `/templates/three-tier/copy` → Compose Studio 열림, verify 결과 표시 | PASS (verify는 실제 컨테이너가 없어 미통과로 정상 표시) |
| 비밀 마스킹 | `MYSQL_ROOT_PASSWORD=…`, `"token":"…"`, `password: …` | PASS (단위 테스트) |

## 4. 실제 Docker Engine 실측 (2026-12-09)

### 4.1 자동 실측 — `npm run e2e:real` (`tests/e2e/real-engine.ts`) → **49/49 통과**

DAC 밖(일반 터미널)에서 `docker compose up`으로 띄운 3-Tier(nginx → python → redis, front/back(internal) 네트워크, named volume, bind mount, 임시 포트)와 DAC Action을 함께 검증합니다. 실습 자원 라벨(`com.hacknyang.dac.managed=true`, `lab=verify`)을 붙이고 끝나면 모두 지웁니다.

| 영역 | 확인한 것 |
|---|---|
| 핵심 작업 (DAC Action → Engine 재확인) | image.pull(job), network.create/remove, volume.create/remove, container.run(포트 127.0.0.1·네트워크·볼륨), 포트 실제 응답, logs WebSocket(접근 로그), stats WebSocket, stop/start, volume.backup(파일 생성), **build.run(buildx --load)**, image.remove |
| 외부 자원 자동 발견 | CLI `docker run` 컨테이너 → 독립 컨테이너로 표시, CLI `docker compose` 프로젝트 → 프로젝트 경계·working_dir·config_files |
| 토폴로지 = inspect | 서비스별 네트워크, internal 표시, named volume·bind mount, **실제 바인딩된 임시 포트** |
| 설정 근거 | nginx.conf(bind) `proxy_pass http://app:8000` → web→app:8000, 환경 변수 키 `CACHE_HOST` → app→cache:6379 (값은 응답에 포함 안 됨) |
| 통신 검증 | 실제 요청 host→nginx→app→cache 성공, TCP 확인 web→app ✓ · app→cache ✓ · **web→cache ✗ (internal 네트워크, DNS 없음)** · 잘못된 포트 400 |
| 실시간 반영 | CLI `--scale app=3` / `compose stop cache` → API에 반영, UI는 새로고침 없이 `app ×2` 표시 (Docker 이벤트) |
| Studio 파일 | 외부 프로젝트 compose.yaml 열기·저장, 외부 수정 후 오래된 저장 → 409·디스크 보존, 기존 파일 무조건 쓰기 → 409, 워크스페이스·알려진 프로젝트 밖 경로 400, 저장 후 단일 파일 bind mount에 즉시 반영(제자리 쓰기), 외부 프로젝트 폴더에서 compose config |
| 웹 터미널 PTY | 바이너리 프레임, `TERM=xterm-256color`, busybox vi로 한글 파일 작성, **vim** 대체 화면 진입·저장 |

추가로 브라우저에서 확인: 깨끗한 편집기는 외부 변경을 자동으로 불러오고, 저장 안 한 편집이 있으면 충돌 안내(차이 보기·디스크 불러오기·덮어쓰기)가 뜨며 일반 저장은 거부됨.

### 4.2 실측에서 발견해 고친 문제

| 문제 | 원인 | 수정 |
|---|---|---|
| **모든 빌드 실패** `invalid BUILDX_NO_DEFAULT_ATTESTATIONS` | CLI 실행 환경에 빈 값을 넣음 → Buildx 0.39가 bool로 파싱 실패 | 변수 제거 |
| Compose 프로젝트 목록이 긴 경로에서 글자 단위로 줄바꿈 | 표 레이아웃 | 고정 레이아웃 + 말줄임, 열기 버튼 |
| 터미널 출력 한글 깨짐 가능성 | 청크마다 UTF-8 디코딩 | 바이너리 프레임, xterm.js가 디코딩 |
| vi/vim 등 전체 화면 프로그램 | exec 세션에 TERM 없음 | `TERM=xterm-256color`, 연결 직후 크기 동기화 |
| 아키텍처 실제 구성 탭 첫 렌더 오류 | 상태 로딩 전 null 접근 | 로딩 대기 |
| 임시 포트(`127.0.0.1::80`)가 빈 포트로 표시 | 요청값(PortBindings)만 읽음 | 실행 중이면 실제 바인딩(NetworkSettings.Ports) |
| Studio 저장이 외부 변경을 덮어씀 | 무조건 쓰기 | 해시 기반 충돌 검사(409) + 충돌 안내 |
| CLI로 만든 프로젝트를 Studio에서 열 수 없음 | 워크스페이스만 허용 | Engine이 아는 Compose working_dir 안은 허용 |

### 4.3 화면 감사 (실제 Engine, 1440 × 라이트·다크, 24개 화면) → 48 화면 문제 0

### 4.4 미검증 (실제 환경에서 아직 확인하지 않음)

| 항목 | 이유 / 필요한 것 |
|---|---|
| 깨끗한 Ubuntu에서 DAC 설치 → 설치 센터로 Docker 설치 | 이 VM의 Docker는 DAC 밖에서 설치됨(DAC 작업 기록 없음). 스냅샷 복원 후 재실측 필요 (USER_ACTIONS #1·#6) |
| docker 그룹 적용·`sg docker` 재실행, 서비스 관리, 제거 | 위와 같음 (sudo 필요) |
| Easy Center 20단계, 템플릿 15종 up·verify | 미실행 |
| 빌드 캐시(두 번째 빌드 CACHED), multi-stage 크기 | 빌드 성공만 확인 |
| 로컬 레지스트리 push/pull, Docker Hub 로그인 | 미실행 |
| daemon.json 적용·복원, Engine 재시작 | sudo 필요 |
| 시스템 정리 미리보기 vs 실제 회수량 | 미실행 |
| 브라우저 xterm.js에서 직접 vim 조작 | WebSocket PTY 경로로 검증, 브라우저 키 입력은 미검증 |
| 이미지에 구워진 설정 파일(bind mount 아닌 것)의 통신 근거 | 의도적으로 읽지 않음 → 해당 통신은 근거 없음으로 표시, TCP 확인은 가능 |

### 4.5 남은 실측 체크리스트

1. 설치 센터: 사전 점검 → APT 설치 → hello-world → docker 그룹 → `sg docker` 재실행
2. 대시보드/아키텍처: 실제 Engine·API·Compose·Buildx 버전 표시
3. Easy Center 1→20단계 각각 "확인" 통과, 19단계 정리 후 실습 자원 0개
4. 템플릿 15종: 복사 → up → 동작 검증 통과 (2-Tier/3-Tier는 앱 간 실제 응답, 3-Tier 재시작 후 방문 수 유지)
5. Build Center: easy-app 두 번 빌드 → 두 번째 CACHED 증가, multi-stage 크기 감소
6. 로컬 레지스트리: push → catalog → 삭제 후 pull
7. Engine: daemon.json 로그 회전 적용 → 재시작 → `docker info` 반영 → 잘못된 값으로 적용 시 검증 실패·변경 없음
8. 시스템 정리: 미리보기 수치와 실제 회수량 비교
9. 제거(스냅샷 권장): 패키지 → 데이터 → 저장소

## 5. UI/UX 고도화 회귀 검증 (2026-12-09, 실제 Engine)

웹 화면만 바꾼 작업(서버·API·Action·테스트 변경 없음)의 회귀 검증입니다. 상세 내용과 변경 전후 캡처는 `docs/ui/README.md`에 있습니다.

| 항목 | 결과 |
|---|---|
| `npm test` / `typecheck` / `build` | 15/15 · 오류 0 · 성공 |
| `npm run e2e:real` (테스트 인스턴스 8012) | **49/49** (실측) |
| 전 화면 감사: 31개 경로 × 1440·420 × 라이트·다크 × ko·en | 변경 전 155 화면 중 20개 문제(모두 420px) → 변경 후 **248 화면 문제 0**, 콘솔 오류 0 |
| 상호작용 (Playwright) | 21/21: 모바일 서랍, Ctrl+K, 필터 칩, 결과 없음 → 초기화, 삭제 확인 창 취소(실제 삭제 안 함), Tab 포커스 윤곽선, 테마·언어 전환 |
| 명도 대비 (계산) | 주요 글자/배경 조합 모두 4.5:1 이상 |
| 미검증 | 1024·1280·1920 폭 재캡처, 실제 모바일 기기·터치, 학습 콘텐츠 본문 영어 |

## 6. 보안 검토

| 항목 | 확인 |
|---|---|
| 바인딩 | 127.0.0.1 고정. 설정 화면에는 호스트 항목이 없지만 2026-12-09까지는 설정 **API**로 `host`를 저장할 수 있었음 → 2026-12-10 수정: `DAC_HOST` 환경 변수만 (DEF-09) |
| 인증 | 토큰 쿠키(HttpOnly, SameSite=Strict) 또는 Bearer, 토큰 파일 0600으로 생성 |
| DNS rebinding / CSRF | Host 허용 목록, 교차 Origin 거부 (421/403) |
| root 실행 | helper 고정 작업 ID만, 웹 호스트 셸 없음 |
| 비밀번호 | sudo `-S` stdin 1회, 작업 args에서 삭제, 로그 마스킹 |
| 사용자 입력 → CLI | 배열 인자로만 실행(셸 미경유). `--format` 실습은 고정 명령 4개 + 길이·형식 제한 |
| 실습 자원 정리 | 라벨 필터 한정 |
| CSP | 2026-12-10 보안 검증에서 추가: `script-src 'self'`, `style-src 'self' 'unsafe-inline'`(CodeMirror·xterm.js), `frame-ancestors 'none'` 외 보안 헤더. 상세 §9 |

## 7. 재현 방법

```bash
npm run e2e:functional -- --base http://127.0.0.1:8012   # 실제 Engine 기능 감사 (8절). 별도 DATA_DIR·워크스페이스·DOCKER_CONFIG로 띄운 DAC 권장
npm run e2e:real -- --base http://127.0.0.1:8002   # 실제 Engine (이미지 pull·apk add vim에 네트워크 필요, --no-vim/--no-browser/--no-core)
npm test && npm run typecheck && npm run build
npm run mock &                    # 가짜 Engine + DAC(7481)
npm run e2e:mock -- --widths 1024,1280,1440,1920 --langs ko,en --out /tmp/dac-audit
```

## 8. 기능 실증 감사와 수정 (2026-12-10, 실제 Engine)

요청서 "Deep Functional Audit & Remediation v1.0"에 따라 구현된 기능 102개를 실제 Engine에서 감사했습니다. 결함 36건을 고치고 다시 확인했습니다. 상세 내용은 아래 문서에 있습니다.

- [기능 감사](verification/FUNCTIONAL_AUDIT.md): 환경, 6단계 수준, FUNC 인벤토리, 시나리오 A–F
- [수정 보고](verification/REMEDIATION_REPORT.md): DEF-01~36
- [회귀 보고](verification/REGRESSION_REPORT.md): 결과, 자원 보존·정리

| 구분 | 항목 | 결과 |
|---|---|---|
| **실측** | `npm run e2e:functional` (15개 영역) | **248/248** (첫 실행 247: 기대값 1건 정정 후 재실행) |
| **실측** | `npm run e2e:real` | 49/49 |
| **실측** | UI 상호작용 | 21/21 |
| **실측** | 장애 재현(소켓 없음·권한 000·연결 단절·원격 Context·DAC 재시작) | 모두 기대 동작 (회귀 보고 §2) |
| 가짜 Engine | `npm test` | 25/25 (기존 15 + 추가 10) |
| 가짜 Engine | 전 화면 감사 192화면 | 문제 0 (네트워크 변경 오류 2화면은 재감사로 확인) |
| **미검증** | root helper 작업 전부, 호스트 전체 정리, Docker Hub push, DAC 재시작(sg docker), 포트 변경 | BLOCKED / NOT TESTED |
| **코드만** | DEF-13, 24, 26, 27, 29, 32, 33, 35 | PARTIAL |

4.4절의 미검증 항목 가운데 다음은 8절에서 실측했습니다.

- 템플릿 15종
- 로컬·인증 레지스트리
- 빌드 캐시와 재빌드
- Easy 20단계
- Context 전환
- 볼륨 백업·복원

## 9. 보안 검증 (2026-12-10)

상세: `docs/SECURITY_ASSURANCE_REPORT.md`(내부), 공개 요약: `docs/SECURITY_AND_TRUST.md`와 화면 **기타 → 보안 검증**(`#/trust`). 둘 다 `content/security/assurance.json`에서 나옵니다.

| 검사 | 결과 | 구분 |
|---|---|---|
| `tests/e2e/security-check.ts` (접근 32·헤더 5·입력 36) | 수정 전 57/68 → **73/73** | **실측** (실제 Engine, 격리 인스턴스) |
| `tests/e2e/helper-root-check.sh` (helper 27개) | 수정 전 13/24 → **27/27** (리뷰 후 3개 추가) | 실측 (네트워크 없는 컨테이너의 실제 root, apt·systemctl은 가짜) |
| `tests/unit/security.test.ts` (10개: 작업 ID, 경로·링크, 정규식 시간, DEF-13·26·27·29·32·33·35) | 통과 | **가짜 Engine·가짜 sudo** |
| DEF-24 터미널 중 Engine 연결 끊기 | DAC 계속 동작, 터미널에 오류 표시 | 실측 (실제 Engine) |
| `npm run e2e:real` (CSP 적용 상태) | 49/49 | 실측 |
| OWASP ZAP 2.17.1 능동 스캔 | High 2건 모두 오탐·의도된 기능으로 판단, 결함 1건(SEC-12) 수정 | 가짜 Engine |
| OWASP ZAP 수동 스캔 | 결함 1건(SEC-14) 수정 | 실측 (실제 Engine) |
| Gitleaks·Semgrep·ShellCheck·Bandit·npm audit·Trivy·ClamAV | 비밀 0, 의존성 취약점 0, 악성코드 0, 정적 경고는 오탐·해당 없음 | 정적 |
| TShark·strace | 루프백만, 인증 없는 200 없음, 외부 연결은 사용자가 누른 Hub·설치 스크립트만, sudo 0회 | 실측 |
| **미검증** | root helper 실제 sudo 실행, 실제 dockerd 중지(DEF-13), 템플릿 이미지 취약점, 작업·sudo·WebSocket 경로 퍼징 | BLOCKED · NOT TESTED |

## 10. v0.2.0 릴리스 회귀 (2026-12-10, STEP 06)

전 화면 감사·기능 감사(248개)·전문 보안 검사는 반복하지 않았습니다. 릴리스에서 바뀐 범위(version 값, 문서, 보안 기록)에 영향을 받는 것만 확인했습니다. 별도 표시가 없으면 사용자 DAC(127.0.0.1:8002, 실제 Engine 29.10.1)에서 읽기 전용으로 확인했습니다.

| 검사 | 방법 | 결과 | 구분 |
|---|---|---|---|
| 검증 커밋과의 차이 | `git diff b7f5d88 -- <실행 코드 범위> ':!content/security'` | `package.json` 1줄, `package-lock.json` 2줄의 version 값만 다름 | 정적 |
| 단위 테스트 · 타입 · 빌드 · 레퍼런스 ID | `npm test`, `npm run typecheck`, `npm run build`, `npm run check-references -- --offline` | 35/35 · 오류 0 · 통과 · 통과 | 정적 |
| 실행 버전 | `/api/meta`, 사이드바 표시 | 0.2.0 (서버는 package.json을 요청마다 읽어 재시작 없이 반영) | 실측 |
| 실행 중 무결성 | `/api/security/assurance`의 `current` | 파일 222개 일치, 변경·누락 0, 기록 버전 = 실행 버전 | 실측 |
| 변경 경고 | 릴리스 트리 사본을 격리 인스턴스(8014, 별도 데이터·작업 폴더)로 실행해 파일 1개 수정 | 수정 전 일치, 수정 후 `matches=false`, 화면에 "검증 이후 코드가 바뀌었습니다"와 파일 이름 표시. 사본에서 `sha256sum -c` 222개 OK | 실측 |
| 인증 · 접근 통제 | curl | 토큰 없음 401, 틀린 토큰 401, 다른 Host 421, 다른 Origin 403, 정상 토큰 200 | 실측 |
| 보안 헤더 | 응답 헤더 | CSP·nosniff·no-referrer·X-Frame-Options·COOP 5개 | 실측 |
| 주요 화면 18개 | `tests/e2e/audit.ts` 1440 라이트 ko: 대시보드·컨테이너·이미지·네트워크·볼륨·레지스트리·Dockerfile·Build·Compose·템플릿·모니터링·트러블슈팅·Engine·Easy·학습·작업 기록·아키텍처·보안 검증 | 레이아웃 문제 0, 콘솔 오류 0(CSP 위반 포함) | 실측 |
| GUI = CLI | `/api/docker/*` 목록 수와 `docker` CLI 비교 | 컨테이너 0/0, 이미지 7/7, 네트워크 3/3, 볼륨 0/0, Engine 29.10.1·API 1.57 일치 | 실측 |
| 기존 데이터 보존 | 토큰 파일·DB 읽기 전용 확인 | 토큰 2026-12-06 이후 변경 없음(600), DB `quick_check` ok | 실측 |
| 공개 전 민감정보 | Gitleaks 8.30.1(이력 18커밋, 추적 파일 전체), 토큰 문자열 검색, 스크린샷 검토 | 유출 0, 토큰 0. 상세: 보안 검증 보고 §8.2 | 정적 |

### 10.1 릴리스 파일과 공개 확인 (태그 `v0.2.0` = `af3c2ca`)

| 검사 | 결과 |
|---|---|
| 소스 압축 파일 = 태그 | `git archive v0.2.0`를 풀어 파일 406개의 git blob ID를 태그 트리와 비교 → 모두 같음. 압축 안에 `.security`·`node_modules`·`dist`·`.env`·토큰·DB 없음 |
| SHA-256 목록 | `SHA256SUMS`(압축 파일·파일 목록) 통과, 파일별 목록 406개 통과, 압축 안 `content/security/SHA256SUMS` 222개 통과 |
| 공개 후 다시 받기 | GitHub Release에서 새 폴더로 내려받아 `sha256sum -c SHA256SUMS` 통과. GitHub API의 파일 digest도 로컬 값과 같음 |
| GitHub 확인 | `master` = `af3c2ca`(Fast-forward, force 없음), 태그 `v0.2.0`, Release는 draft·pre-release 아님·latest. 렌더링된 README의 제목·버전 배지·Security & Trust 표·진행도 표 확인, README 이미지 22장 모두 200 |

GitHub가 자동으로 붙이는 "Source code" 압축 파일은 GitHub가 만든 것이라 위 `SHA256SUMS`에 들어 있지 않습니다. 태그와 릴리스 파일은 서명하지 않았습니다.

README용 새 캡처 5장 가운데 Dockerfile Studio·Build Center·템플릿·트러블슈팅은 격리 인스턴스(8013, 별도 데이터·작업 폴더, 실제 Engine 읽기만)에서, Security & Trust는 8002에서 찍었습니다. 8002에서 찍은 Dockerfile·Build 화면은 사용자 홈 경로가 보여 쓰지 않았습니다.

## 11. 교육 그림·애니메이션 기술 정확성 검토 (2026-12-10, STEP 07-A, v0.2.1에 포함)

v0.2.0(`339162a`)을 그대로 두고 별도 브랜치 `edu-accuracy`에서 진행했고, v0.2.1로 릴리스했습니다(§12). 링크 존재가 아니라 **그림의 구성 요소·화살표·단계 하나하나**를 아래 1차 근거와 대조했습니다. 이 절의 수치는 1차 검토 시점 기준이며, 이후 표현 보완과 릴리스 검증은 §12에 있습니다.

### 11.1 범위

| 대상 | 수 | 결과 |
|---|---|---|
| 개념 장면(ScenePlayer) | 15개 · 단계 82개(매개변수 조합 포함 재생 단계 94개) | 13개 수정 → 단계 87개 / 재생 97개, 2개(볼륨·방화벽) 변경 없음 |
| 아키텍처 "명령 흐름" 단계 애니메이션 | 3개 · 16단계 | 3개 수정(run 순서, pull 주체, build 문구) → 18단계 |
| 템플릿 요청 흐름도 | 15개 | 3개 수정(nginx-reverse-proxy, mysql, local-registry) |
| 실데이터 그림 | 7개(실제 구성 체인, 토폴로지, Compose 선언 구성도, 컨테이너 관계도, 네트워크 구성도+상세, 학습 지도, 이벤트 타임라인) | 3개 수정(체인 이름, 네트워크 상세 DNS 행, Compose 마운트 분류) |
| 함께 본 설명 | Easy 20단계 about/explain, 관련 학습 모듈 본문, Dockerfile 지시사항 도움말 | FROM 배지 1건 수정, 나머지 이상 없음 |

### 11.2 근거 (원문 확인)
OCI Image Spec `manifest.md`·`config.md`("Layers do not have configuration metadata…"), containerd `docs/content-flow.md`(content store vs snapshot, 레이어만 unpack), moby `daemon/monitor.go`(재시작 시 `SetRestarting`, 아니면 `SetStopped`)·`daemon/containerd/image_pull.go`(dockerd가 자기 resolver로 `client.Pull`)·`api/swagger.yaml`(상태 enum), Docker 문서 network `_index.md`(기본 bridge는 resolv.conf 사본, 사용자 정의는 127.0.0.11)·`port-publishing.md`·`packet-filtering-firewalls.md`(ufw)·storage drivers(CMD는 메타데이터만)·build cache·Compose `startup-order.md`·Ubuntu 설치/후속 설정·restart policy·Engine 29 릴리스 노트(containerd image store 신규 설치 기본, loopback 레지스트리), `dockerd --help`(`--userland-proxy`: loopback 트래픽, `--max-concurrent-downloads` 기본 3). 이 호스트 `docker info`: overlayfs `io.containerd.snapshotter.v1`.

### 11.3 발견한 오류와 수정

| # | 위치 | 수정 전 | 수정 후 |
|---|---|---|---|
| 1 | Pull 장면 | `layer 3 · config` — config를 파일시스템 레이어로 그림, 레이어가 바로 "content store(snapshot)"로 | 매니페스트 → **config(JSON) 1개 + layers[]** → content store(blob 원본, digest 검증) → snapshotter(**레이어만** 순서대로 풀기, config는 풀지 않음) |
| 2 | 아키텍처 장면 4단계, 명령 흐름 pull | containerd가 레지스트리에서 받음 | **dockerd**가 받아 containerd content store에 저장(containerd image store 기준) |
| 3 | 생애주기 | `exited → restarting` 화살표 | `running → restarting → running`, on-failure·수동 stop 조건 명시 |
| 4 | 이름 기반 DNS | 내장 DNS → api로 답이 가는 화살표, 기본 bridge도 내장 DNS에 묻는 것처럼 | 답은 묻는 web으로, 통신은 bridge 경유. 기본 bridge는 호스트 resolv.conf의 DNS 서버에 묻고 실패 |
| 5 | 포트 게시 | 127.0.0.1 접속도 iptables NAT로만 | loopback은 **docker-proxy** 중계, 외부만 nat DNAT. 0.0.0.0 게시는 ufw(INPUT)보다 먼저 처리 |
| 6 | 레이어 | "Dockerfile 명령마다 레이어" | FROM은 베이스 레이어, 파일시스템을 바꾸는 명령이 레이어(주로 RUN·COPY·ADD, 디렉터리를 만드는 WORKDIR 포함 — §12에서 보완), CMD·ENV는 config |
| 7 | 빌드 캐시 | CMD를 다시 실행되는 레이어로 표시(빨강) | CMD는 설정만 기록·실행 단계 아님 |
| 8 | Compose up | depends_on 없는 web을 "마지막에 시작", 화살표가 통신·의존 혼용 | web `depends_on: api`, 화살표 = depends_on, condition 없으면 "실행됨"까지만 대기 |
| 9 | 레지스트리 | `localhost:5000` 이미지를 "다른 서버"에서 그대로 pull | 다른 서버는 실제 주소 + TLS 또는 insecure-registries 필요 |
| 10 | 명령 흐름 run | 네트워크 준비가 create와 start 사이, start 요청이 마지막 | create(설정·쓰기 레이어·볼륨 → 201) → start → 네트워크 준비 → task/shim → runc → 204 |
| 11 | 네트워크 상세(실데이터) | host·none 네트워크도 "내장 DNS 127.0.0.11" | host = 호스트 DNS 설정, none = 없음 |
| 12 | Compose 선언 구성도(실데이터) | 익명 볼륨 `/var/cache/nginx`를 bind(▸)로, tmpfs를 `undefined`로 | ◆ (익명) / ○ tmpfs 구분 |
| 13 | 템플릿 흐름 | reverse-proxy `proxy → a → b`(직렬), mysql `db → init → data`, registry `CLI → registry` | `/a/→a · /b/→b`, `init → db → data`, `CLI → dockerd → registry` |
| 14 | Dockerfile 도움말 | FROM에 "메타데이터" 배지 | "베이스 이미지 레이어 · 새 스테이지" |
| 15 | 표현·정밀도 | VM 장면 "지금 이 DAC도 VMware VM 안에서 실행 중"(측정 안 한 단정), 근거 없는 수치(수십 MB·1초·1.1 GB·50 MB·30초+), seccomp/AppArmor 역할 혼동, OOM이면 항상 137, "오래된 docker.io", 체인 첫 칸 "docker CLI"(값은 DAC 협상값), rm 후 "볼륨 데이터는 남음" | 기준 환경 표현, 수치 제거, 역할 분리, 메인 프로세스일 때 137, "비공식 패키지", "CLI · DAC", 익명 볼륨은 rm -v 시 삭제 |
| 16 | 렌더링 | 반대 방향 화살표 라벨 겹침(pause/unpause, stop/start), 짧은 화살표 라벨이 박스에 가려짐(Compose·DNS), 팁 문장 잘림 | 렌더러 `off`(나란히 그리기)·라벨을 박스 위에, 문장 두 줄 |

### 11.4 브라우저 재검증 (격리 인스턴스 8013, 실제 Engine 29.10.1, 이 브랜치 빌드)

| 검사 | 결과 |
|---|---|
| 장면 단계별 자동 검사(15장면 × 모든 매개변수 × 모든 단계, 글자 상자 겹침·viewBox 밖) | 수정 전 94단계 중 36단계 검출(화살표 라벨 겹침 18, 팁 문장 viewBox 밖 9, 멀티 스테이지 라벨 겹침 2 등) → 수정 후 97단계, **화살표·캡션 관련 검출 0**, 콘솔 오류 0. 남은 검출은 수정 전에도 있던 영역 제목×부제 글자 상자 접촉 5종(21단계)이며, 캡처로 실제 글자가 겹치지 않음을 확인 |
| 화면 감사 `tests/e2e/audit.ts` (아키텍처·흐름·이미지·컨테이너·네트워크·볼륨·레지스트리·빌드·Compose·템플릿·학습 3개, 1440 × 라이트·다크) | 26화면 문제 0 |
| 템플릿 흐름 15종 | 모두 표시, 잘림 없음 |
| 네트워크 상세 DNS 행 | host = "없음 (호스트의 DNS 설정 사용)", bridge = "없음 (기본 bridge · 호스트 resolv.conf 사본)" |
| Compose 선언 구성도(익명 볼륨·tmpfs·bind·named가 섞인 YAML) | ▸ ./site · ◆ (익명) /var/cache/nginx · ○ /run · ◆ db-data |
| 단위 테스트 | 35 → **53** 통과 (9 파일, 장면 테스트 18개 추가; 같은 테스트를 수정 전 장면에 돌리면 회귀 3개 실패 확인) · typecheck·build·레퍼런스 ID 검사 통과 |

### 11.5 미검증
- 장면은 개념도입니다. 실제 Engine 동작과의 일치는 문서·소스로 확인했고, 장면 단계마다 이 호스트에서 패킷 경로(docker-proxy vs DNAT)나 재시작 상태 전이를 재현하지는 않았습니다(iptables 조회·dockerd 설정 확인에 root 필요).
- Engine 29의 nftables 방화벽 백엔드, rootless 모드, graphdriver(기존 overlay2) 저장소에서의 pull 경로는 장면에 반영하지 않았습니다(이 호스트는 iptables + containerd image store).
- 영어 캡션은 함께 고쳤지만 영어 화면 감사는 하지 않았습니다. 1440 외 너비는 이번 검사 범위 밖입니다.

## 12. 표현 보완과 v0.2.1 릴리스 회귀 (2026-12-10, STEP 07-A)

### 12.1 표현 보완 4건

| # | 수정 전 | 수정 후 | 근거 |
|---|---|---|---|
| 1 | "RUN·COPY·ADD만 레이어를 만든다" (장면, 이미지 history 안내, 학습·Easy, Dockerfile Studio) | 파일시스템을 바꾸는 명령이 레이어를 만든다 — 주로 RUN·COPY·ADD, 없는 디렉터리를 만드는 WORKDIR 등. Dockerfile Studio의 WORKDIR에 "디렉터리를 새로 만들면 레이어" 표시 | storage driver 문서 "Commands that modify the filesystem create a new layer", Dockerfile reference "If the WORKDIR doesn't exist, it will be created". **실측**: `FROM busybox` + `WORKDIR /dac-wd-new` 빌드 → 레이어 1 → 2, history에서 WORKDIR 8.19 kB (테스트 이미지는 바로 삭제) |
| 2 | docker-proxy·DNAT 경로를 조건 없이 서술 | 기본 설정(iptables 방화벽 백엔드, userland-proxy 사용)의 대표 동작임을 장면 첫 단계·DNAT 단계·방화벽 장면·명령 흐름·학습 모듈에 명시. nftables·userland-proxy=false·rootless·Docker Desktop은 경로가 다름 | `dockerd --help`(`--userland-proxy` 기본 true), 포트 게시·패킷 필터링 문서 |
| 3 | 기본 bridge는 "이름 해석/이름 기반 DNS가 없음" | 컨테이너 이름 자동 해석(서비스 검색)은 없고, 일반 도메인 이름은 호스트 resolv.conf 사본의 DNS 서버로 해석됨. 사용자 정의 네트워크의 내장 DNS는 컨테이너 이름을 답하고 그 밖의 이름은 호스트 DNS로 넘김(장면, 네트워크 상세·통신 테스트 안내, 학습·Easy·트러블슈팅). 장면의 실패 표시는 DNS 서버가 아니라 이름을 찾지 못한 web에 | 네트워크 문서(DNS) |
| 4 | 토폴로지 "초록 = TCP 연결 확인됨", 배지 `연결 확인됨` | "TCP 포트 연결 성공(앱 정상 동작은 별도 확인)", 배지 `TCP 연결 성공`, 표 아래 "응답·인증·데이터 정상 여부는 확인하지 않음" | `nc -z`는 연결 수립만 확인. `e2e:real`은 TCP 확인과 별도로 실제 요청(host → nginx → app → cache)을 검사 |

### 12.2 회귀 검사 (격리 인스턴스 8013, 실제 Engine 29.10.1, 릴리스 트리)

| 검사 | 결과 | 구분 |
|---|---|---|
| 단위 테스트 · 타입 검사 · 빌드 · 레퍼런스 ID | 53/53 · 통과 · 통과 · 통과 | 자동 |
| 장면 단계 자동 검사 (15장면 전 단계) | 97단계, 화살표·캡션 겹침·잘림 0, 콘솔 오류 0 (기존 영역 제목 접촉 5종 제외) | 실제 브라우저 |
| 화면 감사 (보안 검증, 이미지, Dockerfile, 네트워크, 아키텍처·명령 흐름, Compose, 템플릿, 학습 6개, Easy 2개, 트러블슈팅 × 라이트·다크) | 34화면 문제 0, 콘솔 오류·CSP 위반 0 | 실제 브라우저 |
| 바뀐 문구 표시 확인 (Dockerfile WORKDIR 배지·레이어 탭, 네트워크 상세 DNS 행, Easy 09·10, 학습 5개, 명령 흐름) | 모두 표시 | 실제 브라우저 |
| `e2e:real` (core·vim 설치 제외) | 30/30 — 토폴로지·설정 근거·TCP 확인·`TCP 연결 성공` 배지·실제 3-Tier 요청·파일 충돌 409·PTY vi. 전후 Docker 자원 차이 없음 | 실측 |
| `security-check` · npm audit · 변경분 패턴 검사 | 73/73 · 0건 · 0건 (`docs/SECURITY_ASSURANCE_REPORT.md` §8.3) | 실측 |
| 보안 검증 화면 무결성 | 실행 중 코드 = v0.2.1 파일 222개 일치, 검증 기록(v0.2.0) 대비 28개 다름 — 화면은 "공통 검사 결과는 `b7f5d88` 기준"으로 구분 표시 | 실측 |

### 12.3 8002 반영

사용자 인스턴스(127.0.0.1:8002)를 master(`4a2c8e6`, v0.2.1 파일)로 빌드하고 같은 실행 방식(`DAC_PORT=8002 DAC_OPEN_BROWSER=0`, 로그 추가 기록)으로 PID를 지정해 재시작했습니다. 반영 전에 DB를 백업하고 상태를 기록해 비교했습니다.

| 확인 | 결과 |
|---|---|
| 실행 버전 (`/api/meta`) | 0.2.1 |
| 바인딩 · 토큰 없는 API | 127.0.0.1:8002만 · 401 |
| 보안 검증 화면 | 실행 중 코드 = v0.2.1 파일 222개 일치, "공통 검사 결과는 `b7f5d88` 기준" 표시, 콘솔 오류 0 |
| 사용자 데이터 | DB 표별 행 수(작업 기록·진행도·설정) 반영 전후 같음, 접속 토큰 같음 |
| Docker 자원 | 컨테이너·볼륨·네트워크·이미지 목록 반영 전후 같음 |
| 주요 화면 8개 (대시보드, 보안 검증, 학습 3개, 네트워크, 명령 흐름, 템플릿) | 문제 0, 콘솔 오류 0 |

### 12.4 미검증
- §11.5의 항목(패킷 경로·재시작 전이의 호스트 재현, nftables·rootless·graphdriver 변형, 영어 화면 감사, 1440 외 너비).
- 외부 스캐너 10개 분야와 helper 실제 root 검사는 v0.2.1에서 다시 실행하지 않았습니다(결과는 `b7f5d88` 기준).
- `e2e:real`의 core 작업(이미지 pull·컨테이너 실행 등)과 vim 설치 검사는 이번에 실행하지 않았습니다. 해당 서버 코드는 바뀌지 않았습니다.

