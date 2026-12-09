# 기능 실증 감사 (FUNCTIONAL_AUDIT)

이 감사는 DAC 0.1.0 (`f66a99c` + 이번 수정)의 구현된 기능 전체를 실제 Docker Engine에서 실행하고, GUI·API·CLI·실제 자원 상태가 일치하는지 확인했습니다. 날짜는 2026-12-10입니다.

결함 기록은 [REMEDIATION_REPORT.md](REMEDIATION_REPORT.md)에, 회귀 결과와 정리 결과는 [REGRESSION_REPORT.md](REGRESSION_REPORT.md)에 있습니다.

## 1. 검증 환경

| 항목 | 값 |
|---|---|
| OS | Ubuntu 22.04.5 LTS (VM), kernel 6.8.0-149-generic, x86_64 |
| Docker Engine | 29.10.1, API 1.57 (최소 1.40). DAC 협상값도 1.57 |
| Compose / Buildx | v5.8.1 / v0.39.1 (BuildKit v0.35.1) |
| 저장소 | overlayfs + **containerd 이미지 저장소**, cgroup v2 (systemd) |
| 소켓 권한 | `/var/run/docker.sock` root:docker 0660. 실행 사용자는 docker 그룹 |
| sudo | 비밀번호 필요. 이번 감사에서 비밀번호를 쓰지 않음 |
| DAC 감사 인스턴스 | `127.0.0.1:8012`, 별도 데이터 폴더·워크스페이스·`DOCKER_CONFIG`(임시) |
| 사용자 DAC | `127.0.0.1:8002`. 감사 중 데이터에 손대지 않음 |
| 시작 시점 자원 | 이미지 7개, 컨테이너 0개, 사용자 볼륨 0개, 기본 네트워크 3개, 빌드 캐시 10개 |

참고할 Engine 특성이 두 가지 있습니다.

- containerd 저장소에서는 같은 태그로 다시 빌드해도 `<none>` 이미지가 남지 않습니다. 오류 문구도 기존 graphdriver와 다릅니다("failed to resolve reference … not found").
- 감사 검사와 트러블슈팅 문구는 두 저장소의 문구를 모두 다룹니다.

## 2. 방법

- **실행 도구**: `npm run e2e:functional -- --base http://127.0.0.1:8012` (`tests/e2e/functional-audit.ts`)
  - 모든 조작을 UI와 같은 경로로 실행합니다(REST 작업 → 작업 실행기, WebSocket, 파일 API).
  - 결과는 **docker CLI로 따로** 확인합니다. "요청이 200을 받았다"만으로 통과시키지 않습니다.
- **UI 수준**: 같은 스크립트의 `ui` 영역이 Playwright Chromium으로 실제 화면을 조작합니다.
  - 목록 반영, Inspect 마스킹, History 상태, 정리 미리보기 대 실제를 봅니다.
- **기존 실측**: `npm run e2e:real`(49개)로 외부 Compose 발견, 토폴로지, 파일 충돌, PTY vim을 확인합니다.
- **장애 재현**: 아래 조건으로 별도 DAC 인스턴스(8013~8017)를 띄웠습니다.
  - 소켓 없음
  - 소켓 권한 000
  - Engine 연결 단절(소켓 프록시 종료)
  - 원격 Context
  - DAC 재시작
- **자원 안전**:
  - 감사가 만드는 자원은 `aud<pid>-…` 이름이나 `com.hacknyang.dac.lab=audit|easy` 라벨만 씁니다.
  - prune은 대상 전부가 감사 자원인지 확인한 뒤에만 실행합니다.
  - 템플릿 프로젝트나 Easy 실습 자원이 이미 있으면 그 영역을 BLOCKED로 두고 건드리지 않습니다.
  - 호스트 전체 정리, root 작업, Docker 서비스 재시작, 공개 레지스트리 push는 실행하지 않았습니다(요청서 §20).

### 6단계 수준

| 수준 | 의미 | 이 감사에서의 근거 |
|---|---|---|
| L1 | UI 렌더 | 전 화면 감사(가짜 Engine) + UI 영역(실제 Engine) |
| L2 | 올바른 API/Action | 작업 기록의 `cli`/`api` 필드, Action Registry 일치 검사 |
| L3 | Engine API/CLI 실행 | 작업 상태·종료 코드, Engine 응답 |
| L4 | 실제 자원 상태 | `docker inspect`/`ps`/`network`/`volume`, HTTP 접속, 파일 해시 |
| L5 | GUI·로그·통계·토폴로지 반영 | logs/stats/events WebSocket, `/topology`, Playwright 화면 |
| L6 | 실패·복구·재실행 | 오류 주입, 취소, 재시작, 재배포 |

상태 표기는 다음과 같습니다.

- **PASS**: 실제 Engine에서 확인했습니다.
- **FIXED**: 결함을 고친 뒤 다시 확인했습니다.
  - 실측으로 확인하지 못한 수정은 PARTIAL로 둡니다.
- **PARTIAL**: 일부만 실측했거나, 가짜 Engine·단위 테스트·코드로만 확인했습니다.
- **BLOCKED**: 권한·승인·계정이 필요해 실행하지 않았습니다.
- **N/A**: Engine 상태와 무관합니다(개념도, 문서 등).
- **NOT TESTED**: 이번에 확인하지 않았습니다.

## 3. 기능 인벤토리

메뉴는 사이드바 21개 화면 기준입니다. "근거" 칸의 따옴표는 `functional-audit.ts` 검사 이름이고, 결함 번호는 REMEDIATION_REPORT의 DEF입니다.

### 설치 센터 · Engine

| ID | 메뉴 | 기능 | API / Action | 수준 | 근거 | 상태 |
|---|---|---|---|---|---|---|
| FUNC-001 | 설치 | 설치 상태(패키지·서비스·그룹) | `GET /install/state`, `/install/diagnostics` | L4 | "패키지 설치 상태 = dpkg-query", "docker 서비스 상태 = systemctl", "docker 그룹 진단 = id -nG" | PASS |
| FUNC-002 | 설치 | Docker 설치(apt) | `install.apt` (root) | — | sudo 필요, 정상 Docker 재설치 금지 | BLOCKED |
| FUNC-003 | 설치 | 설치 후 daemon 확인·재로그인 안내 | `install.apt` dac 단계 | — | DEF-13 (코드) | PARTIAL |
| FUNC-004 | 설치 | hello-world 실행(포그라운드) | `container.run {detach:false, rm:true}` | L6 | DEF-12: 출력·종료 코드 반영, 컨테이너 남지 않음 | FIXED |
| FUNC-005 | 설치 | docker 그룹 추가·~/.docker 소유권 | `postinstall.*` (root) | — | sudo 필요 | BLOCKED |
| FUNC-006 | 설치 | Docker 제거(purge/data/repo) | `uninstall.*` (root) | — | 정상 Docker 제거 금지(§20) | BLOCKED |
| FUNC-007 | 설치 | DAC 재시작(sg docker) | `POST /system/relaunch` | — | 실행 중인 감사 인스턴스를 바꿔 실행하지 않음 | NOT TESTED |
| FUNC-008 | 공통 | root 작업 비밀번호 확인 | `execute()` → `checkPassword` | L3 | "root 작업: 비밀번호 없이 → 401, sudo 실행 안 함", DEF-32 | PASS |
| FUNC-010 | Engine | 연결 상태·버전·API 협상 | `GET /status` | L4 | "Engine 버전 = docker version", "협상된 API 버전 = 서버 API 버전" | PASS |
| FUNC-011 | Engine | docker info(저장소·cgroup·root dir) | `GET /api/docker/info` | L4 | "info: storage driver·cgroup·root dir = docker info" | PASS |
| FUNC-012 | Engine | Compose·Buildx 버전 | `/status` | L4 | "Compose 버전 = docker compose version", "Buildx 버전" | PASS |
| FUNC-013 | Engine | daemon.json 검증 | `POST /engine/validate` | L3 | "daemon.json 검증: 숫자 log-opts 거부·정상 통과·문법 오류 거부" | PASS |
| FUNC-014 | Engine | daemon.json 적용·복원 | `daemon.apply/restore` (root) | — | 데몬 설정 중대 변경(§20), DEF-35 (코드) | BLOCKED |
| FUNC-015 | Engine | Docker 서비스 시작·중지·재시작·자동 시작 | `service.*` (root) | — | 운영 서비스 중단(§20) | BLOCKED |
| FUNC-016 | Engine | 방화벽 점검·journal | `firewall.inspect`, `journal.docker` (root) | — | sudo 필요 | BLOCKED |
| FUNC-017 | Engine | rootless linger | `rootless.linger` (root) | — | sudo 필요 | BLOCKED |
| FUNC-018 | Engine | 보안 점검표 | `GET /engine/security` | L4 | "보안 점검 표 = inspect (user·read-only·no-new-priv·공개 포트 없음)" | PASS |
| FUNC-019 | Engine | Context 목록 | `GET /cli/context-ls` | L4 | DEF-19 | FIXED |
| FUNC-020 | Engine | Context 전환 | `context.use` | L6 | "context.use 현재 context → success", "없는 context → 실패·failed", DEF-08 | FIXED |
| FUNC-021 | Engine | 시스템 정리 미리보기 | Engine 화면 계산 | L5 | DEF-17 (UI 실측) | FIXED |
| FUNC-022 | Engine | 컨테이너·이미지·네트워크·볼륨 prune | `*.prune` | L4 | 라벨 필터로 감사 자원만: "label 필터 prune", "image.prune", "network.prune", "volume.prune --all" | PASS |
| FUNC-023 | Engine | 시스템 전체 정리·빌드 캐시 정리 | `system.prune`, `builder.prune` | — | 호스트 전체 대상, 사용자 빌드 캐시 보존(§20), DEF-29 (코드) | BLOCKED |
| FUNC-024 | Engine | 실습 자원 정리 | `lab.cleanup` | L6 | DEF-11, DEF-17 (UI 실측 포함) | FIXED |

### 운영: 컨테이너 · 이미지 · 네트워크 · 볼륨 · 레지스트리

| ID | 메뉴 | 기능 | API / Action | 수준 | 근거 | 상태 |
|---|---|---|---|---|---|---|
| FUNC-030 | 컨테이너 | 목록·검색·필터, DAC 밖에서 만든 컨테이너 | `GET /containers/json` | L5 | "CLI 컨테이너(라벨 없음) → DAC 목록", UI "CLI 컨테이너가 목록에 표시" | PASS |
| FUNC-031 | 컨테이너 | 실행 옵션 반영 | `container.run` | L4 | "옵션 반영: env / 라벨 / restart·memory·cpus·pids / hostname·workdir·init / cap-drop·no-new-privileges / healthcheck / 포트는 127.0.0.1에만" | PASS |
| FUNC-032 | 컨테이너 | CLI 미리보기 = 실제 설정 | registry `cli()` | L4 | DEF-18 | FIXED |
| FUNC-033 | 컨테이너 | 시작·중지·재시작·일시정지·재개·kill·이름 변경 | `container.*` | L4 | "pause → inspect·목록 모두 paused" 외 7개 | PASS |
| FUNC-034 | 컨테이너 | 설정 변경(메모리·재시작 정책) | `container.update` | L4 | DEF-05 | FIXED |
| FUNC-035 | 컨테이너 | 명령 실행 | `container.exec` | L6 | "exec 출력 = CLI로 읽은 파일", "exec exit 3 → 오류 응답·작업 failed·exit_code 3", "정지된 컨테이너 exec → 거부" | PASS |
| FUNC-036 | 터미널 | 웹 터미널(PTY) | `/ws/exec` | L5 | `e2e:real` vim·UTF-8·크기 동기화, DEF-24 (코드) | PASS |
| FUNC-037 | 컨테이너 | 로그 | `/ws/logs` | L5 | "logs WS: 접근 로그 수신", "서비스 로그(logs WS)에 방금 보낸 요청이 보임" | PASS |
| FUNC-038 | 컨테이너 | 실시간 통계 | `/ws/stats` | L5 | "stats WS: 메모리 한도 = 96MiB" | PASS |
| FUNC-039 | 컨테이너 | Inspect | `GET /containers/{id}/json` | L5 | DEF-16 | FIXED |
| FUNC-040 | 컨테이너 | commit | `container.commit` | L4 | "commit → 이미지 생성(/tmp/x 포함)" | PASS |
| FUNC-041 | 컨테이너 | 삭제·강제 삭제 | `container.remove` | L6 | "실행 중 삭제(force 없음) → 거부·유지·failed", "force 삭제 → 사라짐" | PASS |
| FUNC-042 | 컨테이너 | 오류 처리 | — | L6 | "없는 이미지 태그", "포트 충돌", "이름 충돌 → 409" | PASS |
| FUNC-043 | 컨테이너 | 종료 코드·재시작 정책·OOM 표시 | — | L5 | "exit 3 → inspect·목록 모두 Exited (3)", "on-failure:2 → 2회 재시작 후 정지", "OOMKilled·exit 137" | PASS |
| FUNC-044 | 컨테이너 | Engine 경고 표시 | create `Warnings` | L5 | DEF-31 | FIXED |
| FUNC-050 | 이미지 | pull(진행·취소·없는 태그) | `image.pull` | L6 | "pull alpine:3.20 → success·CLI에 존재", "pull 취소 → cancelled", "없는 태그 pull → failed", DEF-03 | FIXED |
| FUNC-051 | 이미지 | history·inspect | `/images/{id}/history`, `json` | L4 | "history 단계 수 = docker history", "inspect Id" | PASS |
| FUNC-052 | 이미지 | 태그·태그 삭제·사용 중 삭제 거부 | `image.tag/remove` | L6 | 3개 검사 | PASS |
| FUNC-053 | 이미지 | dangling 정리 | `image.prune` | L4 | "image.prune → 감사 dangling 이미지만 삭제" | PASS |
| FUNC-054 | 이미지 | Docker Hub 검색·태그 | `/hub/search`, `/hub/tags` | L3 | "Docker Hub 검색·태그 조회 (공개 API)" | PASS |
| FUNC-060 | 네트워크 | 생성(subnet·gateway·internal·라벨) | `network.create` | L4 | "network.create subnet·gateway·라벨 = inspect" | PASS |
| FUNC-061 | 네트워크 | 연결·해제·alias, DNS | `network.connect/disconnect` | L4 | "connect → inspect에 netA·alias", "Docker DNS: 연결 alias bee 해석", "disconnect 후 다시 격리" | PASS |
| FUNC-062 | 네트워크 | 통신 테스트(ping·dns·tcp) | `network.test` | L6 | "격리: netB → svc-a 실패", "internal 네트워크: 외부 통신 차단", DEF-06 | FIXED |
| FUNC-063 | 네트워크 | 삭제(사용 중 거부)·prune | `network.remove/prune` | L6 | 3개 검사 | PASS |
| FUNC-064 | 네트워크 | 네트워크 토폴로지 | `GET /topology` | L5 | "토폴로지: b1이 netA·netB 모두에 표시", "internal 표시", `e2e:real` | PASS |
| FUNC-070 | 볼륨 | 생성·삭제(사용 중 거부) | `volume.create/remove` | L6 | "volume.create → CLI에 존재·라벨", "사용 중 볼륨 삭제 → 409·유지" | PASS |
| FUNC-071 | 볼륨 | 데이터 영속성 | — | L4 | 컨테이너 삭제 → 새 컨테이너 SHA-256 동일 | PASS |
| FUNC-072 | 볼륨 | 백업·복원 | `volume.backup/restore` | L6 | "backup → tar.gz 생성·사용자 소유", "restore → SHA-256 원본과 동일", DEF-02 | FIXED |
| FUNC-073 | 볼륨 | 백업 실패 정리 | 〃 | — | DEF-27 (코드) | PARTIAL |
| FUNC-074 | 볼륨 | 내용 보기 | `GET /volumes/:name/browse` | L4 | "볼륨 내용 보기 = 실제 파일", DEF-02 | FIXED |
| FUNC-080 | 레지스트리 | 로컬 registry push·pull·카탈로그 | `image.push`, `/registry/catalog` | L4 | "push → success·DAC 카탈로그 = registry API", "registry에서 pull" | PASS |
| FUNC-081 | 레지스트리 | 인증 레지스트리 login·push·logout | `registry.login/logout` | L6 | htpasswd 레지스트리, DEF-04 | FIXED |
| FUNC-082 | 레지스트리 | 인증 정보 비노출 | — | L4 | "login 작업 기록에 비밀번호 없음", "DAC DB 어디에도 registry 비밀번호 없음" | PASS |
| FUNC-083 | 레지스트리 | 자격 증명 헬퍼 오류 | `registryAuth` | L6 | DEF-28 | FIXED |
| FUNC-084 | 레지스트리 | Docker Hub login·push | — | — | 계정·공개 업로드 승인 필요 | BLOCKED |

### 개발: Dockerfile · 빌드 · Compose · 템플릿

| ID | 메뉴 | 기능 | API / Action | 수준 | 근거 | 상태 |
|---|---|---|---|---|---|---|
| FUNC-090 | Dockerfile | 파일 열기·저장·외부 변경 충돌(409) | `GET/PUT /files` | L6 | `e2e:real`, "E3. Studio 방식 수정(base 해시)" | PASS |
| FUNC-091 | Dockerfile | 워크스페이스 경계 | `projectPath()` | L6 | DEF-01 | FIXED |
| FUNC-092 | Dockerfile | 정적 lint | `packages/lint` | L1 | 단위 테스트만(순수 함수) | PARTIAL |
| FUNC-093 | Dockerfile | Build Checks | `build.check` | L6 | "build --check 위반 → 규칙 3종 검출·작업 failed", "정상 → success", DEF-06 | FIXED |
| FUNC-094 | 빌드 | 컨텍스트 미리보기(.dockerignore) | `GET /files/context` | L4 | "빌드 컨텍스트 미리보기: .dockerignore 반영" | PASS |
| FUNC-095 | 빌드 | 빌드(태그·build-arg·라벨)·실행 | `build.run` | L4 | "build.run v1/v2", "빌드 이미지 실행: build-arg 반영·ignore 파일 제외" | PASS |
| FUNC-096 | 빌드 | 실패·문법 오류·없는 폴더 | 〃 | L6 | "RUN 실패 → failed·이미지 없음", "Dockerfile 문법 오류", DEF-22 | FIXED |
| FUNC-097 | 빌드 | 취소·DAC 재시작 중 빌드 | 〃 | L6 | "빌드 취소 → cancelled·buildx 프로세스 없음", DEF-14 | FIXED |
| FUNC-098 | 빌드 | 같은 태그 재빌드 | 〃 | L4 | "태그 이동 (containerd 저장소: <none> 이미지 남지 않음)" | PASS |
| FUNC-099 | 빌드 | Buildx 캐시·빌더 표시 | `/cli/buildx-du/ls/inspect` | L1 | 화면 렌더만, CLI 출력 그대로 표시 | PARTIAL |
| FUNC-100 | Compose | config 검증 = CLI(.env·다중 파일·profile) | `compose.config` | L4 | "compose.config 모델 = docker compose config (CLI)" 외 3개, DEF-06 | FIXED |
| FUNC-101 | Compose | up --wait·stop·start·restart·down(-v) | `compose.*` | L4 | 8개 검사(healthy·depends_on 순서·요청 흐름 host→web→app→db·config-hash) | PASS |
| FUNC-102 | Compose | 로그·재배포 후 데이터 유지 | 〃 | L5 | "서비스 로그(logs WS)…", "재배포 후 DB 데이터 유지 (named volume)" | PASS |
| FUNC-103 | Compose | build·pull | `compose.build/pull` | L4 | "compose build → 이미지 생성", "compose pull 결과 = CLI 결과" | PASS |
| FUNC-104 | Compose | up --wait 취소 | 〃 | L6 | "up --wait 취소 → cancelled·compose 프로세스 없음" | PASS |
| FUNC-105 | Compose | 터미널에서 띄운 프로젝트 발견·편집 | `/topology`, `projectPath` | L5 | `e2e:real` | PASS |
| FUNC-106 | Compose | compose watch | — | — | 구현되지 않음(신규 개발 범위 밖) | N/A |
| FUNC-110 | 템플릿 | 15종 복사 → 배포 → 검증 → 정리 | `/templates/:dir/copy`, `compose.up`, verify | L6 | DEF-10 | FIXED |

### 관찰 · 학습 · 기타

| ID | 메뉴 | 기능 | API / Action | 수준 | 근거 | 상태 |
|---|---|---|---|---|---|---|
| FUNC-120 | 모니터링 | 디스크 사용량 | `GET /system/df` | L4 | "system df: 이미지·컨테이너·볼륨 수 = docker system df" | PASS |
| FUNC-121 | 모니터링 | 호스트 메모리·코어 | `GET /system` | L4 | "/system: 메모리·코어 = /proc·nproc" | PASS |
| FUNC-122 | 대시보드·모니터링 | 이벤트 피드·재연결 | `/ws/events` | L6 | "events WS: CLI의 volume create 이벤트 수신", DEF-23 | FIXED |
| FUNC-123 | 대시보드 | KPI(Compose 프로젝트 등) | `/cli/compose-ls` | L5 | DEF-25 | FIXED |
| FUNC-130 | 트러블슈팅 | 실제 오류 → 항목 | `content/troubleshooting` | L5 | 실제 오류 9종 매칭, DEF-20 | FIXED |
| FUNC-140 | Easy | 20단계 실행·검증 | `/easy/:id/verify` + 각 Action | L6 | 20/20 "동작 → verify 통과" | PASS |
| FUNC-141 | Easy | 진행률 = 실제 상태, 정리 후 stale | `/progress/summary` | L6 | "진행률 요약 = 실제 통과 단계 수", "정리 후 재검증 → 실패·stale" | PASS |
| FUNC-142 | Easy | Engine 중단 시 판정 | `evalCond` | L6 | DEF-07 | FIXED |
| FUNC-150 | 학습 | 학습 모듈 39개 | `/content/learn` | L3 | "학습 모듈 전부 열림(본문 있음)" | PASS |
| FUNC-151 | 학습 | 레퍼런스 ID 무결성 | `references.yaml` | L3 | "작업이 가리키는 레퍼런스 ID가 모두 references.yaml에 있음" | PASS |
| FUNC-152 | 학습·아키텍처 | 개념 애니메이션·개념도 | `packages/visual` | L1 | Engine 상태와 무관(ConceptBadge), 화면 감사 렌더 | N/A |
| FUNC-153 | 아키텍처 | 실제 구성(토폴로지) | `/topology` | L5 | "토폴로지: 프로젝트·서비스 3개", "CLI 컨테이너 → 토폴로지(standalone)" | PASS |
| FUNC-160 | 작업 기록 | 목록·상태·종료 코드·시간 | `GET /jobs` | L5 | "History 목록: 실제 상태·exit code·시간 필드", UI 검사 | PASS |
| FUNC-161 | 작업 기록 | 동시 중복 실행 방지 | `startJob` | L6 | "동시 중복 실행 → 하나만 성공, 다른 하나는 409·failed" | PASS |
| FUNC-162 | 작업 기록 | 실시간 로그 | `/ws/jobs` | L5 | "jobs WS: 실시간 로그 + 종료 이벤트(success)" | PASS |
| FUNC-163 | 작업 기록 | 실패를 성공으로 기록하지 않음 | `ctx.fail` | L6 | DEF-03, 06, 11, 12 | FIXED |
| FUNC-164 | 작업 기록 | 비밀 마스킹 | `mask()` | L4 | DEF-15 | FIXED |
| FUNC-170 | 설정 | 언어·테마 저장 | `PUT /settings` | L1 | 가짜 Engine 화면 감사(ko·en, 라이트·다크)만 | PARTIAL |
| FUNC-171 | 설정 | 바인딩 주소 | `main.ts` | L6 | DEF-09 | FIXED |
| FUNC-172 | 설정 | 포트 변경 | `PUT /settings {port}` | — | 재시작 필요, 확인하지 않음 | NOT TESTED |
| FUNC-180 | 접근 | 토큰 없는 요청 거부, 읽기 전용 프록시 | `main.ts`, `/docker/*` | L3 | "토큰 없는 API 요청 거부", "허용 목록 밖 경로 403", "쓰기 메서드 없음" | PASS |
| FUNC-181 | 접근 | HTTP 확인 localhost 한정 | `/http-check` | L6 | DEF-21 | FIXED |
| FUNC-190 | 장애 | Engine 중단(소켓 없음) | `engineState` | L6 | 8013: 화면 `stopped`·원인·복구 안내, 작업 503·failed 기록 | PASS |
| FUNC-191 | 장애 | 소켓 권한 없음 | 〃 | L6 | 8014: `no-permission`, 작업 403, 원인 안내 DEF-36 | FIXED |
| FUNC-192 | 장애 | 스트림 도중 Engine 연결 단절 | `streamJson` | L6 | DEF-03, 23, 33 | FIXED |
| FUNC-199 | 정보 | 소개 화면 | — | L1 | 렌더만 | N/A |

### 집계

| 상태 | 수 |
|---|---|
| PASS | 52 |
| FIXED | 31 |
| PARTIAL | 5 |
| BLOCKED | 9 |
| N/A | 3 |
| NOT TESTED | 2 |
| 합계 | 102 |

DEF와 FUNC는 일대일이 아닙니다. 결함 36건 중 일부는 같은 기능(FUNC-163, 192 등)이나 내부 경로에 묶여 있습니다.

## 4. 통합 시나리오 (요청서 §18, 실제 Engine)

| 시나리오 | 흐름 | 결과 |
|---|---|---|
| A — 컨테이너 생명주기 | pull → run(포트 127.0.0.1) → HTTP 200 → logs WS → stop → start → restart → rm | PASS (`containers` 영역) |
| B — 빌드·버전 | Dockerfile 작성 → Build Checks(위반 → failed, 정상 → success) → build v1·v2(build-arg) → 태그 → 실행 → 출력 확인 | PASS (`images` 영역) |
| C — 네트워크·저장소 | network 2개(subnet·internal) → volume → 연결·alias·DNS → 격리·연결 후 통신 → 기록 → 컨테이너 재생성 → SHA-256 동일 → 백업·복원 | PASS (`netvol` 영역) |
| D — Compose 배포 | config = CLI → up --wait(healthy, depends_on 순서) → host→web→app→db 요청 → 로그 → restart → down(볼륨 유지) → 재배포 후 DB 행 유지 → down -v | PASS (`compose` 영역) |
| E — 장애·복구 | 잘못된 이미지 태그로 배포 → failed·서비스 없음 → 실패 로그가 "이미지를 찾을 수 없음"에 매칭 → Studio 방식(base 해시)으로 수정 → 재배포 → HTTP 200 → 정리 | PASS (`recovery` 영역) |
| F — CLI·GUI 동기화 | CLI run/network/volume/tag → DAC 목록·토폴로지 → CLI stop/rm → DAC 반영 → DAC 생성·삭제 → CLI 확인 | PASS (`sync` + `ui` 영역) |

## 5. 교육 콘텐츠

- **Easy 20단계**: 버튼이 실행하는 Action을 그대로 실행한 뒤 단계 자체의 verify 조건으로 판정했습니다. 20/20 통과입니다.
  - 정리 후 다시 확인하면 진행률이 stale로 바뀌어, 판정이 버튼이 아닌 실제 상태에서 온다는 것을 확인했습니다.
  - Easy-18(OOM)은 컨테이너가 OOM으로 종료될 때까지 수 초가 걸립니다. 학습자가 "확인"을 다시 누르는 흐름과 같게, 감사도 최대 20초 동안 다시 확인합니다.
- **학습 모듈 39개**: 모두 열리고, 참조 ID가 `references.yaml`에 있습니다.
  - URL 자체의 유효성은 `npm run check-references`의 몫입니다. 이번 감사에서는 ID만 확인했습니다.
- **트러블슈팅**: 이번 실행에서 실제로 난 오류 문구로 매칭을 확인했습니다.
- **템플릿 15종**: README의 절차(`compose up --wait`)로 모두 배포·검증됩니다. hello-world는 `--wait` 없이 실행합니다.

## 6. 호환성과 제한

- 검증한 Engine은 29.10.1(containerd 이미지 저장소) 하나뿐입니다.
  - 이전 graphdriver 저장소의 오류 문구는 단위 테스트로만 다룹니다.
  - rootless Docker, Docker Desktop, 원격 Engine은 확인하지 않았습니다.
- DAC는 로컬 unix 소켓 Engine만 관리합니다. 원격 Context로의 전환은 이제 거부합니다(DEF-08).
- root helper 작업 전체가 BLOCKED입니다(sudo 비밀번호 미사용, §20). 설치 화면의 읽기 기능만 실측했습니다.
- 전 화면 감사(1440·420 × 라이트·다크 × ko·en)는 가짜 Engine 기반입니다. 실제 Engine 화면은 `ui` 영역의 Playwright 검사와 `e2e:real`로 확인했습니다.
