# 결함 수정 보고 (REMEDIATION_REPORT)

이 문서는 2026-12-10 실제 Engine 기능 감사에서 발견한 결함 36건의 기록입니다. 대상은 `f66a99c`이고, 실행 환경과 감사 범위는 [FUNCTIONAL_AUDIT.md](FUNCTIONAL_AUDIT.md)에 있습니다.

각 항목의 **재검증** 칸은 근거의 종류를 함께 적습니다.

- **실측**: 실제 Engine(29.10.1)에서 `tests/e2e/functional-audit.ts` 검사나 같은 조건의 수동 재현으로 확인했습니다.
- **단위**: 가짜 Engine이나 순수 함수에 대한 Vitest로 확인했습니다.
- **코드**: 안전하게 재현할 수 없어 코드 경로만 확인했습니다. 이 경우 상태를 PARTIAL로 둡니다.

등급 기준(요청서 §21)은 다음과 같습니다.

- **Critical**: 데이터 손실이나 호스트 권한 침해
- **High**: 핵심 기능 미작동, 잘못된 자원 변경, 심각한 상태 불일치
- **Medium**: 일부 오류, 예외 처리 부족, 잘못된 표시
- **Low**: 경미한 표시 문제

## 요약

| ID | 등급 | 메뉴 · 기능 | 한 줄 요약 | 상태 | 재검증 |
|---|---|---|---|---|---|
| DEF-01 | Critical | Studio · 파일 API | 워크스페이스 안 심볼릭 링크로 밖의 파일을 읽고 썼습니다(아직 없는 대상 포함). | FIXED | 실측 |
| DEF-02 | Critical | 볼륨 · 백업/복원/내용 보기 | 볼륨 이름에 `/etc` 같은 호스트 경로를 넣으면 root 컨테이너에 bind mount됐습니다. 없는 볼륨은 새로 만들었습니다. | FIXED | 실측 |
| DEF-03 | High | 이미지 · pull/push | Engine 스트림 안의 `{"error"}`를 무시해, 거부된 push가 success로 기록됐습니다. | FIXED | 실측 |
| DEF-04 | High | 레지스트리 · push/pull | `docker login`으로 저장한 인증 정보를 API 요청에 보내지 않아, 로그인한 뒤에도 push가 거부됐습니다. | FIXED | 실측 |
| DEF-05 | High | 컨테이너 · 설정 변경 | 재시작 정책을 `no`로 바꾸면 success로 기록되지만 실제로는 바뀌지 않았습니다. | FIXED | 실측 |
| DEF-06 | High | 작업 실행기 | `build --check` 경고, 잘못된 compose 파일, 실패한 통신 테스트가 success로 기록됐습니다. | FIXED | 실측 |
| DEF-07 | High | Easy · 검증 | Engine이 꺼져 있으면 "컨테이너 없음"이 참으로 판정돼, 정리 단계가 완료로 집계됐습니다. | FIXED | 실측 |
| DEF-08 | High | Engine · Context | tcp Context로 바꾸면 compose/build(CLI)와 API가 서로 다른 Engine을 가리켰습니다. | FIXED | 실측 |
| DEF-09 | High | 설정 · 바인딩 | 설정 API로 `host: 0.0.0.0`을 저장하면 다음 시작부터 모든 인터페이스에 바인딩됐습니다. | FIXED | 실측 |
| DEF-10 | High | 템플릿 | 15종 중 5종(hello-world, java-tomcat, mariadb, node-app, wordpress)의 배포나 검증이 실패했습니다. | FIXED | 실측 |
| DEF-11 | High | Engine · 실습 정리 | 사용 중이라 지우지 못한 네트워크가 남아도 "정리 완료"(success)로 기록됐습니다. | FIXED | 실측 |
| DEF-12 | High | 설치 센터 · hello-world 실행 | `docker run --rm hello-world`를 시작만 하고 "완료"로 표시했습니다. 출력과 종료 코드를 반영하지 않았습니다. | FIXED | 실측 |
| DEF-13 | High | 설치 센터 · 설치 | 설치 뒤 dockerd가 뜨지 않아도 success와 "다시 로그인" 안내를 냈습니다. | FIXED | 실행: 가짜 Engine (보안 검증) · 실제 dockerd 중지 BLOCKED |
| DEF-14 | Medium | 작업 실행기 | DAC를 재시작해도 실행 중이던 `docker buildx build` 자식 프로세스가 고아로 남았습니다. | FIXED | 실측 |
| DEF-15 | Medium | 작업 기록 | `API_KEY=`, 따옴표 값, URL 비밀번호, `"auth"`, Bearer 토큰이 기록에 그대로 남았습니다. | FIXED | 단위·실측 |
| DEF-16 | Medium | 컨테이너 · Inspect | 비밀번호 같은 환경 변수 값을 평문으로 바로 보여 줬습니다. | FIXED | 실측(UI) |
| DEF-17 | Medium | Engine · 정리 미리보기 | 미리보기가 paused 컨테이너와 사용 중 이미지를 대상에 넣었고, 실습 정리 대상에서 네트워크를 뺐습니다. | FIXED | 실측(UI) |
| DEF-18 | Medium | 컨테이너 · CLI 미리보기 | 보여 준 CLI로 만든 컨테이너와 DAC가 만든 컨테이너의 설정이 달랐습니다(cap 이름, 실습 라벨). | FIXED | 실측 |
| DEF-19 | Medium | Engine · Context | Context가 1개일 때 목록이 비어 보였습니다. | FIXED | 실측 |
| DEF-20 | Medium | 트러블슈팅 | 실제 오류 문구 4종이 다른 항목에 걸리거나 매칭되지 않았습니다. | FIXED | 실측·단위 |
| DEF-21 | Medium | HTTP 확인 | localhost 전용 검사가 리디렉션을 따라가 다른 호스트에 접속했습니다. | FIXED | 실측 |
| DEF-22 | Medium | 빌드 · Compose | 없는 폴더를 지정하면 원인과 무관한 `spawn docker ENOENT`가 났습니다. | FIXED | 실측 |
| DEF-23 | Medium | 대시보드 · 모니터링 · 토폴로지 | Engine 연결이 끊긴 뒤 이벤트 피드가 표시 없이 멈췄습니다. | FIXED | 실측 |
| DEF-24 | Medium | 터미널 | exec 소켓에서 EPIPE/ECONNRESET이 나면 처리되지 않은 예외로 DAC가 종료될 수 있었습니다. | FIXED | 실측 (보안 검증, 실제 Engine) |
| DEF-25 | Medium | 대시보드 · Compose | `docker compose ls`가 실패해도 빈 목록이 와서 "프로젝트 0"으로 표시됐습니다. | FIXED | 실측 |
| DEF-26 | Medium | 토폴로지 · 보안 점검 | 404가 아닌 inspect 오류에도 컨테이너가 목록에서 조용히 빠졌습니다. | FIXED | 실행: 가짜 Engine (보안 검증) |
| DEF-27 | Medium | 볼륨 · 백업 | 백업이 실패해도 불완전한 `.tar.gz`가 백업 목록에 남았습니다. | FIXED | 실행: 가짜 Engine (보안 검증) |
| DEF-28 | Medium | 레지스트리 · 인증 | 자격 증명 헬퍼가 없거나 깨지면 익명 요청으로 넘어가, 엉뚱한 "access denied"가 났습니다(CLI는 바로 실패). | FIXED | 실측·단위 |
| DEF-29 | Medium | Engine · 시스템 정리 | `system.prune`이 빌드 캐시 정리 실패를 무시했습니다. | FIXED | 실행: 가짜 Engine (보안 검증) |
| DEF-30 | Medium | 템플릿 · Easy 검증 | `registry.has`가 아무 HTTP 응답이나, 이름 일부만 맞아도 통과시켰습니다. | FIXED | 실측 |
| DEF-31 | Low | 컨테이너 · 실행 | Engine 경고(예: host 네트워크에서 포트 무시)를 버렸습니다. | FIXED | 실측 |
| DEF-32 | Low | root 작업 | helper의 모든 실패를 "sudo 비밀번호가 올바르지 않습니다"로 표시했습니다. | FIXED | 실행: 가짜 sudo (보안 검증) · 실제 sudo BLOCKED |
| DEF-33 | Low | 작업 기록 | Engine 연결이 스트림 도중 끊기면 사용자 취소처럼 보이는 "aborted"만 남았습니다. | FIXED | 실행: 가짜 Engine (보안 검증) |
| DEF-34 | Low | 레지스트리 · 인증 상태 | `/registry/auth`가 `DOCKER_CONFIG`를 무시하고 `~/.docker`만 읽어 CLI와 달랐습니다. | FIXED | 실측 |
| DEF-36 | Medium | 공통 · Engine 연결 안내 | 소켓 권한 오류의 원인을 항상 "그룹이 아직 적용되지 않음"으로 안내했습니다. 그룹이 이미 적용됐거나 그룹이 아닌 경우에도 같은 안내였습니다. | FIXED | 실측(UI) |
| DEF-35 | Medium | Engine · daemon.json 적용 | root가 읽는 임시 파일을 예측 가능한 `/tmp` 경로에 덮어쓰기 방식으로 만들었습니다. | FIXED | 실행: 단위 테스트·컨테이너 root (보안 검증) · 실제 sudo BLOCKED |

FIXED 36건 중 실측으로 재검증한 것은 28건입니다. 나머지 8건(DEF-13, 24, 26, 27, 29, 32, 33, 35)은 코드만 확인했습니다. **2026-12-10 보안 검증에서 이 8건을 실행으로 다시 확인했습니다** (DEF-24는 실제 Engine, 나머지는 장애를 주입하는 가짜 Engine·가짜 sudo·컨테이너 root). 실제 dockerd 중지(DEF-13)와 실제 sudo(DEF-32·35)는 BLOCKED입니다. 상세: `docs/SECURITY_ASSURANCE_REPORT.md` §6.3. 실제 재현에는 root 권한, Docker 서비스 중단, 호스트 전체 정리, 데몬 장애 유도가 필요해, 요청서 §20에 따라 실행하지 않았습니다.

## 상세

### DEF-01 (Critical) 워크스페이스 밖 파일 읽기·쓰기 — 심볼릭 링크

- **API**: `GET/PUT /api/files`, `GET /api/files/context` → `wsPath()`, `projectPath()` (`apps/server/actions.ts`)
- **재현**:
  - `ln -s <워크스페이스 밖 폴더> ~/dac-workspace/x`를 만듭니다. 워크스페이스를 bind mount한 컨테이너도 이런 링크를 만들 수 있습니다.
  - 그다음 `GET /files?path=x/data.txt`와 `PUT /files {path:"x/new.txt"}`를 요청합니다.
- **실제**: 두 요청 모두 200이었습니다. 밖에 있던 파일 내용이 반환됐고, 밖에 새 파일이 생겼습니다.
  - 코드 리뷰에서 추가로 찾은 경우도 있습니다. 대상이 아직 없는 링크(`notes.md -> ~/.ssh/authorized_keys`)는 "새 파일"로 처리되어 그 대상이 생성됐습니다.
- **기대**: 워크스페이스나 Engine이 아는 Compose 프로젝트 폴더 밖이면 400.
- **원인**: 경로를 문자열로만 비교했습니다(`path.resolve`). 심볼릭 링크를 따라가지 않았습니다.
- **수정**: `real()`이 실제 경로를 구합니다.
  - 없는 경로는 가장 가까운 존재하는 상위 경로를 기준으로 합니다.
  - 끊어진 링크는 `readlink`로 끝까지 따라갑니다. 40회를 넘으면 거부합니다.
  - `within()`이 루트와 대상을 모두 실제 경로로 비교합니다.
- **재검증 (실측)**:
  - 수정 후 밖을 가리키는 링크, 대상이 없는 링크, 순환 링크는 400입니다.
  - 워크스페이스 안을 가리키는 링크와 새 하위 폴더 쓰기는 200입니다.
  - 감사 검사 "워크스페이스 안 심볼릭 링크로 밖의 파일 읽기·쓰기 거부"가 통과했습니다.
- **제한**: 검사와 쓰기 사이의 경합(TOCTOU)은 막지 않습니다. 같은 사용자 권한으로 동시에 링크를 바꾸는 경우입니다.

### DEF-02 (Critical) 볼륨 이름에 호스트 경로 — root 컨테이너에 호스트 폴더 마운트

- **API**: `volume.backup`, `volume.restore`, `GET /volumes/:name/browse` → `oneShot('busybox', …, { Binds: [name + ':/data'] })`
- **재현**: `volume.backup {name: "/etc"}`
- **실제**: Engine은 `/etc:/data:ro`를 bind mount로 해석해, root busybox 컨테이너가 호스트 `/etc`를 tar로 묶었습니다. 복원은 쓰기 마운트라 호스트 경로를 덮어쓸 수 있었습니다.
  - 없는 이름을 넣으면 빈 볼륨이 자동으로 생겼습니다.
- **기대**: 볼륨 이름 형식만 받습니다. 볼륨이 없으면 404를 내고 아무것도 만들지 않습니다.
- **수정**: `existingVolume()`을 추가했습니다.
  - Docker 볼륨 이름 규칙 `^[a-zA-Z0-9][a-zA-Z0-9_.-]+$`을 검사합니다.
  - `GET /volumes/{name}`으로 존재를 확인합니다.
  - 세 경로 모두 이 함수를 씁니다.
- **재검증 (실측)**: 아래 두 감사 검사가 통과했습니다. 단위 테스트는 `/etc`, `../x`, `x:/data`를 거부합니다.
  - "볼륨 이름에 호스트 경로 → 400"
  - "없는 볼륨 백업 → 404, 볼륨이 생기지 않음"

### DEF-03 (High) 거부된 push/pull이 success로 기록

- **API**: `POST /images/{name}/push`, `POST /images/create` → `streamJson()` (`apps/server/adapters/docker.ts`)
- **재현**: 인증이 필요한 로컬 레지스트리(htpasswd)에 로그인하지 않고 push합니다.
- **실제**: Engine은 HTTP 200 스트림 안에 `{"error":"push access denied…"}`를 보냈는데, DAC는 이를 무시해 작업이 success로 남았습니다.
  - 스트림 도중 소켓 오류도 성공으로 처리됐습니다.
- **수정**: `onObj`가 던진 오류는 스트림을 끊고 reject합니다. 소켓 오류도 reject합니다. 사용자가 취소한 경우만 성공으로 끝냅니다.
- **재검증 (실측)**: "로그인 전 push → failed", "없는 태그 pull → failed" 검사가 통과했습니다.

### DEF-04 (High) docker login 정보가 API push/pull에 쓰이지 않음

- **원인**: 두 가지였습니다.
  1. `X-Registry-Auth`에 항상 `{}`를 보냈습니다.
  2. 인증을 넣은 뒤에도 패딩 없는 base64url을 보냈는데, Engine은 이 헤더를 무시하고 익명으로 처리합니다.
- **수정**: `registryAuth(ref)`를 추가했습니다.
  - 이미지 이름에서 레지스트리를 구합니다. Docker Hub는 `https://index.docker.io/v1/`입니다.
  - `config.json`의 `credHelpers`/`credsStore`(`docker-credential-* get`)나 `auths[host].auth`를 읽습니다.
  - Go의 `base64.URLEncoding`처럼 **패딩 있는** URL-safe base64로 보냅니다.
- **재검증 (실측)**:
  - htpasswd 레지스트리에서 login → push → pull → logout을 모두 DAC로 실행했습니다.
  - "로그인 후 push → success"가 통과했습니다.
  - 비밀번호는 작업 기록과 DB에 남지 않았습니다(검사 "DAC DB 어디에도 registry 비밀번호 없음").
- **제한**: OAuth `identitytoken`만 있는 항목은 보내지 않습니다. 코드에 `shortcut:` 주석으로 남겼습니다.

### DEF-05 (High) 재시작 정책 `no`로 변경이 무시됨

- **API**: `container.update` → `POST /containers/{id}/update`
- **재현**: `--restart always` 컨테이너에 `update {restart: "no"}`를 실행합니다.
- **실제**: success로 기록됐지만, inspect에는 여전히 `always`였습니다.
- **원인**: 생성용 `createBody()`가 `no`를 "설정할 것 없음"으로 보고 생략했고, 업데이트도 이 함수를 그대로 썼습니다.
- **수정**: 업데이트는 `RestartPolicy {Name, MaximumRetryCount}`를 직접 만들어 보냅니다. `on-failure:3`의 횟수도 반영합니다.
- **재검증 (실측)**: "update restart=no 실제 반영", "update on-failure:3" 검사가 통과했습니다. 단위 테스트는 요청 본문을 확인합니다.

### DEF-06 (High) 0이 아닌 종료 코드가 success로 기록

- **대상**: `build.check`, `compose.config`, `network.test`. 결과를 화면에 돌려줘야 해서 예외를 던지지 않는 작업들입니다.
- **실제**: Build Checks 위반 3건, YAML 오류, 격리된 네트워크로의 ping 실패가 모두 success로 기록됐고, History에서 성공으로 보였습니다.
- **수정**: `JobCtx.fail(code, message)`를 추가했습니다. 결과는 그대로 돌려주면서 작업 상태는 failed로, `exit_code`는 실제 값으로 기록합니다.
  - 즉시 끝나는 작업이면 응답에 `failed`를 넣어, 웹이 "완료" 대신 오류 알림을 띄웁니다.
- **재검증 (실측)**: 아래 검사가 모두 통과했습니다.
  - "build --check 위반 → 규칙 3종 검출·작업 failed"
  - "잘못된 compose → ok:false·작업 failed"
  - "격리: netB → svc-a 실패(작업도 failed)"
  - UI의 "History에 실패한 Build Checks가 failed로 표시"

### DEF-07 (High) Engine 중단 시 "없음" 조건이 통과

- **API**: `POST /easy/:id/verify` → `evalCond()` (`apps/server/lib/verify.ts`)
- **재현**: 소켓이 없는 DAC(`DAC_DOCKER_SOCK=<없는 경로>`)에서 easy-19(정리)를 검증합니다.
- **실제 (수정 전 `f66a99c`)**: `container.absent` 두 개가 모두 통과해 `verify.ok=true`였고, 진행률은 1/20이었습니다.
- **기대**: 확인할 수 없으므로 실패합니다.
- **수정**: 404만 "없음"으로 보는 `gone()`을 추가했습니다. 그 밖의 오류(daemon_down, no_permission)는 실패로 전파합니다.
- **재검증 (실측)**: 같은 조건에서 수정본은 `verify.ok=false`, 진행률은 0/20입니다. 상세에는 "Cannot connect to the Docker daemon…"이 표시됩니다.

### DEF-08 (High) 원격 Context에서 CLI와 API가 다른 Engine을 가리킴

- **재현**: 격리한 `DOCKER_CONFIG`에서 `tcp://127.0.0.1:1` Context를 만들고 사용합니다.
- **실제 (수정 전)**:
  - DAC의 API 호출은 로컬 소켓을 썼습니다.
  - `docker compose`/`docker build` 자식 프로세스는 tcp Context를 따랐습니다.
  - 그래서 compose 목록과 build가 다른(또는 없는) Engine을 향했습니다.
- **수정**:
  1. `dockerCli()`가 `DOCKER_HOST=unix://<API 소켓>`을 고정합니다. `docker context` 명령만 예외입니다.
  2. `context.use`가 대상 엔드포인트를 확인하고, unix 소켓이 아니면 거부합니다(400). 거부 사유는 "DAC manages a local Engine (unix socket) only…"입니다.
- **재검증 (실측)**:
  - tcp Context에서도 DAC의 compose/build가 로컬 Engine을 향했습니다.
  - DAC에서 tcp Context로의 전환은 거부되고, 현재 Context는 `default`로 유지됐습니다.
- **제한**: 사용자가 **터미널에서** 원격 Context로 바꾸면, 터미널은 원격 Engine을 보고 DAC는 로컬 Engine을 계속 봅니다. Context 화면의 "현재" 표시는 CLI 설정을 따릅니다.

### DEF-09 (High) 설정 API로 바인딩 주소 변경

- **재현**: `PUT /settings {host:"127.0.0.2"}`를 보낸 뒤 DAC를 재시작합니다. 외부 노출 없이 증명하려고 루프백 주소로 실험했습니다.
- **실제**: `127.0.0.2:8012`에 바인딩됐습니다. `0.0.0.0`도 같은 경로로 저장됩니다. DAC는 Docker(=root) 제어권이므로 네트워크 노출은 곧 호스트 노출입니다.
- **수정**: 바인딩 주소는 운영자 환경 변수 `DAC_HOST`로만 정합니다(기본 127.0.0.1). 설정 API는 `host`를 저장하지 않고, 조회 시 실제 값을 돌려줍니다.
- **재검증 (실측)**: `PUT host=0.0.0.0` 후 재시작해도 `127.0.0.1:8012`였습니다. 감사 검사 "설정 API로 바인딩 주소 변경 불가"가 통과했습니다.

### DEF-10 (High) 템플릿 5종 실패

절차는 "복사 → `compose up --wait`(Compose 화면 기본값) → 템플릿 자체 검증 → `down -v`"이고, 15종 모두에 실제 Engine으로 적용했습니다.

| 템플릿 | 실제 결과 | 원인 | 수정 |
|---|---|---|---|
| java-tomcat | up은 success였지만 직후 검증에서 HTTP 0 | healthcheck가 없어, `--wait`가 Tomcat 기동을 기다리지 않음 | curl healthcheck(3초 간격, 40회) |
| wordpress | 위와 같음(`/wp-admin/install.php`) | 첫 실행 파일 복사 뒤 Apache 기동까지 시간이 걸림 | curl healthcheck |
| node-app | 빌드 실패 `COPY --from=deps /app/node_modules: not found` | 의존성이 없으면 `npm install`이 node_modules를 만들지 않음 | deps 단계에 `mkdir -p node_modules` |
| mariadb | up 실패 `secret file … db_root_password.txt not found` | README의 "첫 실행 시 생성" 단계를 DAC 복사가 하지 않음 | `/templates/:dir/copy`가 compose `secrets.*.file` 중 없는 파일을 생성(48자 hex, 0600, 대상 폴더 안만, 기존 파일 보존) |
| hello-world | `up --wait` failed | 출력하고 끝나는 컨테이너는 `--wait`에서 실패(CLI도 exit 1, 직접 확인) | README를 `docker compose up`으로 정정. 감사는 one-shot 템플릿을 `--wait` 없이 실행 |

- **재검증 (실측)**: 5종 재실행 12/12, 최종 전체 실행 15종이 통과했습니다(REGRESSION_REPORT).

### DEF-11 (High) 실습 정리가 남은 자원을 두고 success

- **재현**: DAC 실습 라벨이 붙은 네트워크에 터미널에서 만든 컨테이너를 연결한 뒤 "실습 자원 정리"를 실행합니다.
- **실제**: 로그에 `skip: … has active endpoints`가 남았지만 작업은 success였고, 화면은 "완료"를 표시했습니다. 네트워크는 남았습니다.
  - 표시된 CLI(`docker network rm …`)라면 exit 1이었을 상황입니다.
- **수정**: 지우지 못한 네트워크·볼륨 수를 세어 `ctx.fail(1, "N lab resource(s) still in use…")`로 기록합니다. 웹은 오류 알림을 띄우고 목록을 다시 읽습니다.
- **재검증 (실측)**:
  - 응답에 `failed`가 포함됐습니다.
  - 외부 컨테이너를 지운 뒤 다시 실행하면 success가 되고 네트워크가 사라졌습니다.
  - UI 검사 "확인 창 → 실습 정리: 미리보기의 컨테이너·네트워크와 익명 볼륨 삭제"가 통과했습니다.

### DEF-12 (High) 포그라운드 실행(`docker run` without `-d`)을 시작만 함

- **대상**: 설치 센터의 "hello-world 실행"(`container.run {rm:true, detach:false}`)
- **실제**:
  - 시작 직후 "완료"를 표시했습니다.
  - 인사말 출력을 보여 주지 않았습니다.
  - 종료 코드가 0이 아니어도 성공이었습니다.
  - `--rm`(AutoRemove)으로 증거도 사라졌습니다.
- **수정**: `detach:false`이면 종료를 기다린 뒤 로그를 작업 기록에 남깁니다.
  - `--rm`은 출력을 읽은 다음에 직접 삭제합니다.
  - 종료 코드가 0이 아니면 `ctx.fail`로 기록합니다.
- **재검증 (실측)**:
  - hello-world: exitCode 0, "Hello from Docker" 출력이 있고 남은 컨테이너는 0개였습니다.
  - `sh -c 'echo bye; exit 4'`: `failed: container exited 4`, 출력 `bye`였습니다.

### DEF-13 (High) 설치 후 daemon 오류를 재로그인 안내로 성공 처리

- **코드**: `install.apt`의 `dac` 단계 catch
- **실제 (코드)**: 어떤 오류든 `{needsRelogin:true}`로 성공을 돌려줬습니다. dockerd가 뜨지 않은 경우에도 "docker 그룹 재로그인"을 안내했습니다.
- **수정**: 소켓 권한 오류(`no_permission`)일 때만 재로그인 안내를 냅니다. 그 밖의 오류는 설치 실패로 기록합니다.
- **재검증**: 코드만 확인했습니다(PARTIAL). 실제 설치는 sudo 비밀번호가 필요하고, 정상 동작 중인 Docker를 다시 설치하는 것은 금지 사항이라 실행하지 않았습니다.

### DEF-14 (Medium) DAC 재시작 시 빌드 자식 프로세스가 남음

- **재현**: 25초짜리 `build.run`을 시작하고 5초 뒤 DAC를 재시작합니다.
- **실제 (수정 전)**: 작업은 `interrupted`로 기록됐지만, `docker buildx build` 프로세스 3개가 계속 실행됐습니다. 기록과 실제가 어긋났습니다.
- **수정**: 프로세스 종료 시(`exit`, SIGTERM, SIGINT) 실행 중인 작업을 모두 abort해 자식 프로세스를 끝냅니다. SIGHUP은 `nohup` 실행을 깨지 않도록 제외했습니다.
- **재검증 (실측)**: 재시작 직후 해당 빌드 프로세스는 0개, 작업은 `interrupted`였습니다.

### DEF-15 (Medium) 작업 기록 비밀 마스킹 누락

- **실제**: 다음 값들이 작업 기록에 원문으로 남았습니다.
  - `-e API_KEY=…`, `Db_Password=…`
  - `"pa ss"`처럼 따옴표 안 공백 값의 뒷부분
  - `postgres://u:비밀번호@db`
  - `{"auth":"<base64>"}`
  - `Authorization: Bearer <토큰>`
- **수정**: `SECRET_RE`를 넓혔습니다(`*_KEY`, 대소문자, 따옴표 값, `auth` 키). URL userinfo와 Bearer 규칙도 추가했습니다. `AUTHOR=`·`MONKEY=` 같은 일반 값은 그대로 둡니다.
- **재검증**:
  - 단위(`tests/unit/mask.test.ts`) 3개 테스트가 통과했습니다.
  - 실측 감사 "작업 기록: 비밀 값은 마스킹, 키는 남음"과 "작업 기록에 .env 비밀 값 없음"이 통과했습니다.

### DEF-16 (Medium) Inspect 탭의 비밀 환경 변수 평문 노출

- **수정**: 이름이 `pass|secret|token|key|credential|auth`인 값은 `KEY=••••••`로 표시합니다. "민감해 보이는 환경 변수 N개의 값 보기"를 고른 경우에만 원문을 보여 줍니다.
- **재검증 (실측 UI, Playwright)**: 기본은 숨김이고 일반 값은 표시됐습니다. 사용자가 고르면 값이 표시됐습니다.

### DEF-17 (Medium) 정리 미리보기 ≠ 실제 삭제 대상

- **실제**:
  - "중지된 컨테이너"에 paused가 포함됐습니다. `container prune`은 paused를 지우지 않습니다.
  - 미사용 이미지에 컨테이너가 쓰는 이미지가 포함됐습니다.
  - 실습 정리 카드는 네트워크와 익명 볼륨이 함께 지워진다는 것을 보여 주지 않았습니다.
- **수정**:
  - 미리보기 조건을 Engine 조건(exited/created/dead, `Containers === 0`)과 같게 바꿨습니다.
  - 실습 정리 카드에 "컨테이너 N개 (익명 볼륨 포함) · 네트워크 M개"를 표시합니다.
  - CLI 표시도 실제 동작(`rm -f -v`, `network rm`)과 같게 바꿨습니다.
- **재검증 (실측 UI)**: paused 1개가 있는 상태에서 미리보기 2 = 실제 2였습니다. 실습 정리 미리보기의 컨테이너·네트워크 수가 실제 라벨 대상과 같았고, 실행 후 익명 볼륨까지 삭제됐습니다.

### DEF-18 (Medium) CLI 미리보기와 실제 설정 차이

- **실제**:
  - DAC는 `CapDrop:["NET_RAW"]`, 같은 CLI로 만든 컨테이너는 `["CAP_NET_RAW"]`였습니다.
  - 네트워크·볼륨 생성과 빌드의 CLI 미리보기에 DAC 실습 라벨이 빠졌습니다.
- **수정**: cap 이름을 CLI 저장 형식(`CAP_` 접두사)으로 정규화했습니다. 라벨 함수(`labelsOf`)를 `packages/actions/registry.ts`로 옮겨 미리보기와 실행이 같은 값을 씁니다.
- **재검증 (실측)**: "CLI 미리보기를 그대로 실행한 컨테이너와 설정 동일"이 통과했습니다. 단위 테스트는 미리보기의 라벨을 확인합니다.

### DEF-19 (Medium) Context가 하나일 때 목록이 비어 보임

- **원인**: `docker context ls --format json`은 한 줄에 객체 하나씩 출력합니다. 줄이 하나면 서버가 전체를 객체 하나로 파싱해 배열이 아니었습니다.
- **수정**: `/cli/context-ls`는 항상 줄 단위 목록으로 돌려줍니다.
- **재검증 (실측)**: "context 목록 = docker context ls"가 통과했습니다.

### DEF-20 (Medium) 트러블슈팅 오매칭

- **실제**:
  - containerd 이미지 저장소의 "failed to resolve reference …: not found"가 매칭되지 않았습니다.
  - 로그인하지 않은 push("push access denied, repository does not exist …")가 "이미지를 찾을 수 없음"에 걸렸습니다.
- **수정**:
  - `pull-not-found`에 containerd 문구를 추가하고, push 문구와 겹치던 일반 패턴 `repository does not exist`를 뺐습니다.
  - `registry-unauthorized`에 "no basic auth credentials"와 "push access denied"를 추가했습니다.
  - 코드 리뷰 지적에 따라 순서는 `pull-not-found`가 먼저입니다. 그래서 기존 저장소의 오타 문구("pull access denied … requested access to the resource is denied")는 계속 "이미지를 찾을 수 없음"으로 안내됩니다.
- **재검증**: 실측 오류 9종의 매칭과 단위 테스트(두 저장소 문구 모두)가 통과했습니다.

### DEF-21 (Medium) HTTP 확인이 리디렉션을 따라감

- **API**: `POST /http-check`, `http.get` 검증 조건
- **재현**: 127.0.0.1 서버가 `302 Location: http://127.0.0.2:…/`을 응답하게 합니다.
- **실제**: DAC가 127.0.0.2에 접속해 본문 `reached-non-localhost-host`를 돌려줬습니다. localhost 전용 제한을 우회한 것입니다.
- **수정**: `redirect: 'manual'`로 바꿨습니다. 실습의 `curl -I`처럼 302와 Location을 그대로 표시합니다.
- **재검증 (실측)**: "HTTP 확인: 다른 호스트로의 리디렉션을 따라가지 않음"이 통과했습니다. 기존 실습과 템플릿의 URL은 모두 200을 직접 응답해 영향이 없습니다(Easy 20단계, 템플릿 15종 통과).

### DEF-22 (Medium) 없는 폴더에서 빌드·Compose 실행

- **실제**: `spawn docker ENOENT`(cwd 없음)가 나서 docker가 설치되지 않은 것처럼 보였습니다.
- **수정**: `projectDir()`이 400 `folder not found: <경로>`를 냅니다.
- **재검증 (실측)**: "없는 폴더 → 400 folder not found"가 통과했습니다.

### DEF-23 (Medium) Engine 연결이 끊긴 뒤 이벤트 피드가 멈춤

- **원인**:
  - 서버는 Engine 스트림이 끝나도 WebSocket을 닫지 않았습니다.
  - 웹(`useWs`)에는 다시 연결하는 경로가 없었습니다.
  - 그래서 DAC가 제공하는 `service.restart` 뒤에도 대시보드·모니터링·토폴로지 이벤트가 표시 없이 멈춥니다.
- **수정**:
  - 서버는 stats·events 스트림이 끝나면 소켓을 닫습니다. events는 `since`를 받아 이어서 보낼 수 있습니다.
  - 웹은 이벤트 피드만 3초 뒤 마지막 이벤트 시각부터 다시 연결합니다.
  - 같은 초에 이미 받은 이벤트는 건너뜁니다.
- **재검증 (실측)**: Engine과 DAC 사이에 Unix 소켓 프록시를 두고 프록시를 종료했다가 다시 띄웠습니다. 데몬 재시작과 같은 연결 단절을 sudo 없이 재현한 것입니다.
  - 이벤트가 다시 표시됐습니다.
  - 끊기 전에 받은 이벤트 수는 그대로였습니다(5 → 5, 중복 없음).
- **제한**: 실제 `systemctl restart docker`는 sudo가 필요해 실행하지 않았습니다.

### DEF-24 (Medium) exec 소켓 오류로 DAC 종료 가능

- **수정**: 가로챈(hijacked) exec 소켓에 `error` 처리기를 붙였습니다. 오류를 터미널에 알리고, 이어지는 `close`가 세션을 정리합니다.
- **재검증**: 코드만 확인했습니다(PARTIAL). EPIPE를 안전하게 유도할 방법이 없었습니다. 정상 경로(vim·UTF-8)는 `e2e:real`에서 통과했습니다.

### DEF-25 (Medium) CLI 조회 실패가 빈 목록으로 표시

- **수정**: `/cli/:name`은 종료 코드가 0이 아니면 `data:null`을 돌려줍니다. 화면은 "—"와 stderr를 표시합니다.
- **재검증 (실측)**: 소켓 없는 DAC에서 `/cli/compose-ls`가 `code:1, data:null`이었습니다. stderr에는 "failed to connect to the docker API…"가 있었습니다. 대시보드는 "—"를 표시합니다.

### DEF-26 (Medium) inspect 오류 시 컨테이너가 조용히 빠짐

- **수정**: 토폴로지와 보안 점검표는 404(조회와 삭제가 겹친 경우)만 건너뜁니다. 다른 오류는 화면 오류로 표시합니다.
- **재검증**: 코드만 확인했습니다(PARTIAL). 정상 경로는 토폴로지·보안표 실측 검사가 통과했습니다.

### DEF-27 (Medium) 실패한 백업 파일이 백업 목록에 남음

- **수정**: tar나 chown이 실패하면 불완전한 파일을 지우고 실패로 기록합니다. 복원은 실패 시 "restored"를 남기지 않습니다.
- **재검증**: 코드만 확인했습니다(PARTIAL). 컨테이너 root는 볼륨의 모든 파일을 읽을 수 있어, 디스크를 채우지 않고는 tar 실패를 만들 수 없었습니다. 정상 백업과 복원은 SHA-256 비교로 통과했습니다.

### DEF-28 (Medium) 자격 증명 헬퍼 실패 시 익명 처리

- **재현**: 격리한 `config.json`에 `credsStore: "audnone"`(설치되지 않은 헬퍼)을 넣고 pull합니다.
- **CLI**: `error getting credentials - err: exec: "docker-credential-audnone": executable file not found`, exit 1
- **DAC (수정 전)**: 익명으로 진행했습니다. 비공개 레지스트리였다면 원인과 무관한 "access denied"가 났을 것입니다.
- **수정**: 헬퍼가 "credentials not found" 이외의 이유로 실패하면 CLI와 같은 문구로 실패합니다. `config.json`을 읽을 수 없으면 CLI처럼 익명으로 진행합니다(CLI는 경고만 냅니다).
- **재검증**: 실측에서 DAC pull이 `failed: error getting credentials from docker-credential-audnone …`였습니다. 설정을 복원한 뒤에는 success였습니다. 단위 테스트도 통과했습니다.

### DEF-29 (Medium) 시스템 정리가 빌드 캐시 정리 실패를 무시

- **수정**: `/build/prune` 실패가 작업 실패가 됩니다. `docker system prune`과 같은 동작입니다.
- **재검증**: 코드만 확인했습니다(PARTIAL). 호스트 전체 정리는 사용자 승인 없이 실행하지 않습니다(§20). 사용자 빌드 캐시도 보존했습니다.

### DEF-30 (Medium) `registry.has` 검증이 느슨함

- **실제**: 5001 포트에 어떤 HTTP 서버든 있으면 local-registry 템플릿 검증이 통과했습니다. `dac-app`이 `dac-app2`와도 일치했습니다.
- **수정**: HTTP 200이고 `repositories` 배열이 있어야 합니다. 저장소 이름은 정확히 일치해야 합니다. `repo:''`는 "레지스트리가 응답함"을 뜻합니다.
- **재검증 (실측)**:
  - 5001 포트에 일반 HTTP 서버(본문에 `dac-app2` 포함)를 띄우고 local-registry 템플릿을 검증했습니다. 결과는 `ok:false`였습니다.
  - 실제 registry를 쓰는 local-registry 템플릿과 Easy-14는 통과했습니다.

### DEF-31 (Low) Engine 경고 무시

- **수정**: create 응답의 `Warnings`를 작업 기록에 `WARNING: …`으로 남깁니다.
- **재검증 (실측)**: `--network host` + `-p`로 실행하면 "Published ports are discarded when using host network mode"가 기록됐습니다.

### DEF-32 (Low) sudo 오류를 모두 "비밀번호 틀림"으로 표시

- **수정**: 비밀번호 거부(401)만 "올바르지 않습니다"로 표시합니다. sudoers 미등록, helper 없음 같은 오류는 그대로 보여 줍니다.
- **재검증**: 비밀번호 없는 root 작업은 401이고 sudo는 실행하지 않았습니다(실측). 다른 실패는 코드만 확인했습니다(PARTIAL).

### DEF-33 (Low) 스트림 중단 메시지

- **수정**: "Docker daemon connection lost: …"(503, `daemon_down`)로 감쌉니다.
- **재검증**: 코드만 확인했습니다(PARTIAL). 리뷰 에이전트가 가짜 Engine 소켓에서 reject 동작을 확인했습니다.

### DEF-34 (Low) `/registry/auth`가 `DOCKER_CONFIG` 무시

- **수정**: push/pull 인증과 같은 `dockerConfigFile()`을 씁니다.
- **재검증 (실측)**: 격리된 `DOCKER_CONFIG`로 실행한 DAC에서 "/registry/auth에 로그인한 서버 표시"가 통과했습니다.

### DEF-35 (Medium) daemon.json 임시 파일의 예측 가능한 경로

- **코드**: `daemon.apply`는 `/tmp/dac-daemon-<pid>-<ms>.json`을 쓰고, helper가 root 권한으로 이 파일을 검증한 뒤 `/etc/docker/daemon.json`에 설치합니다.
- **위험**: 다른 로컬 사용자가 같은 이름의 쓰기 가능한 파일을 미리 만들어 두면, DAC가 그 파일에 쓴 뒤 root가 읽기 전에 내용을 바꿀 수 있었습니다. daemon.json의 `runtimes` 등은 root 실행으로 이어집니다.
- **수정**: `flag: 'wx'`(O_CREAT|O_EXCL)로 새 파일만 만듭니다. 이미 있는 파일이나 링크면 실패합니다. `/tmp`의 sticky 비트 때문에 다른 사용자는 만들어진 파일을 지우거나 바꿀 수 없습니다.
- **재검증**: 코드만 확인했습니다(PARTIAL). root helper 작업은 실행하지 않았습니다.

### DEF-36 (Medium) 소켓 권한 오류의 잘못된 원인 안내

- **재현**: 권한 000인 소켓으로 DAC를 실행합니다. DAC 프로세스는 이미 docker 그룹입니다.
- **실제 (수정 전)**:
  - 상단 표시줄은 "docker 그룹 적용됨"이었습니다.
  - 본문은 "docker 그룹에 추가되었지만 현재 DAC 프로세스에는 아직 적용되지 않았습니다 … sg docker로 다시 시작"이라고 안내했습니다. 다시 시작해도 해결되지 않는 안내입니다.
  - docker 그룹이 아닌 사용자에게도 같은 문장이 나왔습니다.
  - 근거: `evidence/engine-no-permission-dashboard-before.webp`
- **수정**: 상태의 `group`을 보고 안내를 세 가지로 나눴습니다.
  - 그룹이 이미 적용됨 → 소켓 소유·권한 확인. `ls -l <socket>`, `id -nG`와 실제 오류 문구를 함께 보여 줍니다.
  - 그룹이지만 미적용 → 기존 안내(재로그인/`sg docker`)
  - 그룹 아님 → 설치 센터의 그룹 단계
- **재검증 (실측 UI)**: 같은 조건에서 "DAC는 이미 docker 그룹으로 실행 중인데 Docker socket이 접근을 거부합니다…"와 실제 경로가 표시됐습니다(`evidence/engine-no-permission-dashboard.webp`). 미적용·비회원 경로는 이 VM에서 재현할 수 없어 화면 코드만 확인했습니다.

## 재발 방지

- `tests/unit/remediation.test.ts`(8건, 가짜 Engine Unix 소켓)가 다음을 확인합니다.
  - update 본문
  - push 스트림 오류
  - registryAuth 패딩과 헬퍼 실패
  - 볼륨 이름 거부
  - `ctx.fail` 상태와 종료 코드
  - cap 정규화
  - registry ↔ 핸들러 ↔ helper 일치
  - 트러블슈팅 첫 매칭
- `tests/unit/mask.test.ts`: 마스킹 3건
- `npm run e2e:functional`(`tests/e2e/functional-audit.ts`): 위 실측 검사 전부를 실제 Engine에서 다시 실행합니다. 결함마다 "(회귀)" 표시가 붙은 검사가 있습니다.

## 남은 제한

- 터미널에서 원격 Context로 바꾼 경우의 표시 차이(DEF-08 제한)
- 파일 쓰기 TOCTOU(DEF-01 제한)
- `engineState()`는 4초 시간 초과도 `stopped`로 표시합니다. 바쁜 데몬을 멈춘 것으로 보여 줄 수 있습니다. 새 상태를 추가하는 일이라 이번 범위에서 제외했습니다.
- 작업 기록의 `*_PASSWORD_FILE=/run/secrets/x` 같은 경로 값도 가려집니다(과잉 마스킹, 정보 손실만 있음).
- `/ports/free`는 `ss`가 실패하면 모든 포트를 비어 있다고 봅니다.
- root helper 작업(설치·서비스·daemon.json·방화벽·제거)은 이번 감사에서 실행하지 않았습니다. 관련 수정(DEF-13, 32, 35)은 실제 sudo 환경에서 다시 확인해야 합니다.
