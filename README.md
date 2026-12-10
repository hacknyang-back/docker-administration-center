<div align="center">

<img src="docs/screenshots/banner.webp" alt="HackNyang DAC Dock 배너. 청록색 고양이 터미널 마스코트 Dock과 라이트·다크 테마 대시보드" width="100%">

# HackNyang DAC Dock

**Docker Administration Center** · 실제 Docker Engine을 설치·관리·운영하고, 그 구조와 변화를 눈으로 확인하는 웹 콘솔<br>
<sub>Install, operate and see a real Docker Engine on your Ubuntu VM: every click shows the CLI and Engine API behind it.</sub>

![Version](https://img.shields.io/badge/version-0.2.1-0D9488)
![Ubuntu](https://img.shields.io/badge/Ubuntu-22.04_%7C_24.04-E95420?logo=ubuntu&logoColor=white)
![Docker Engine API](https://img.shields.io/badge/Docker-Engine_API-2496ED?logo=docker&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-22.18%2B-5FA04E?logo=nodedotjs&logoColor=white)
![Stack](https://img.shields.io/badge/React_19-Fastify_5-14B8A6?logo=react&logoColor=white)
![Language](https://img.shields.io/badge/%ED%95%9C%EA%B5%AD%EC%96%B4_%2F_English-Light_%2F_Dark-0D9488)
![Bind](https://img.shields.io/badge/bind-127.0.0.1%3A8002-555)

[핵심 차별점](#핵심-차별점) · [주요 기능](#주요-기능) · [아키텍처](#제품-아키텍처) · [화면](#화면-둘러보기) · [검증 성과](#검증-성과) · [Security & Trust](#security--trust) · [진행도](#개발-진행도) · [빠른 시작](#빠른-시작) · [문서](#문서)

</div>

---

DAC Dock은 Ubuntu VM 한 대의 **실제 Docker Engine**을 브라우저에서 설치하고 관리하는 콘솔입니다. 화면에 나오는 컨테이너·이미지·네트워크·볼륨·Compose 프로젝트는 모두 Engine API와 Docker CLI에서 읽은 값입니다. 터미널에서 `docker run`·`docker compose up`으로 만든 자원도 라벨 없이 자동으로 나타납니다.

DAC에서 누른 버튼은 실행 전에 해당 `docker` 명령과 Engine API 경로를 보여 주고, 실행 뒤에는 실제 명령과 결과를 작업 기록에 남깁니다. 그래서 DAC에서 한 작업은 터미널의 `docker` 명령으로, 터미널에서 한 작업은 DAC 화면에서 그대로 확인할 수 있습니다. 운영 도구이면서, 같은 화면에서 Docker의 동작 원리를 배우는 교육 도구이기도 합니다.

## 핵심 차별점

**실제 Docker 상태 = CLI 결과 = DAC 화면 = 시각화.** DAC가 그리는 구성도는 네 가지를 서로 다른 표시로 구분합니다.

| 구분 | 어디서 오나 | 화면 표시 |
|---|---|---|
| **Docker 사실** | Engine의 `inspect` 결과: 네트워크 연결, 마운트, 게시 포트, 실행 상태 | 실선, `실제 환경` 배지 |
| **설정 근거** | Compose 파일·환경 변수·bind mount 파일에 적힌 연결 (예: `DB_HOST=db`) | 점선, `미검증` |
| **검증된 통신** | 사용자가 누른 TCP 확인이 그 컨테이너의 네트워크에서 성공한 경우 | 초록 선, `TCP 연결 성공` |
| **개념도** | 동작 원리를 설명하는 교육용 그림 (`docker run` → dockerd → containerd → runc) | `개념도` 배지 |

TCP 확인은 **포트에 연결이 열린다**는 사실만 확인합니다. 애플리케이션이 정상 동작하거나 인증에 성공한다는 뜻은 아닙니다.

- 실제 컨테이너·이미지·네트워크·볼륨과 Compose 프로젝트의 서비스 관계를 한 화면의 토폴로지로 봅니다. Compose 프로젝트는 하나의 경계로 묶입니다.
- Compose Studio와 Dockerfile Studio는 실제 파일을 엽니다. DAC 밖(vi, git, 다른 탭)에서 파일이 바뀌면 덮어쓰지 않고 충돌을 알립니다.
- 상태를 바꾸는 작업은 실행될 CLI·Engine API·위험도·영향 범위를 먼저 보여 주고, 되돌릴 수 없는 작업과 root 작업은 확인 창을 거칩니다.

## 주요 기능

| 영역 | 기능 |
|---|---|
| **설치 센터** | 사전 점검(OS·커널·충돌 패키지·디스크·네트워크·방화벽), Docker 공식 APT 저장소 설치, 설치 후 작업(docker 그룹), 버전 관리, 제거 |
| **Engine 관리 · 보안** | Engine·API 버전 협상, `docker info`, `daemon.json` 검증·적용·복원, Docker Context, 컨테이너 보안 점검표, 서비스 시작·중지 |
| **컨테이너** | 목록·검색·필터, 실행(포트 기본 `127.0.0.1`), 시작·중지·재시작·삭제·일괄 작업, 상세(Inspect·로그·터미널·관계도) |
| **이미지** | pull(레이어별 진행률), 태그, 삭제, dangling 정리, 레이어·히스토리 |
| **Dockerfile Studio** | 편집기, 지시사항 설명, Build Checks, 비주얼 빌더, 레이어와 빌드 컨텍스트(`.dockerignore` 적용) 미리보기 |
| **Build Center** | BuildKit 단계별 빌드 로그, 빌드 비교와 캐시 재사용, 빌드 캐시, Builder·플랫폼 |
| **레지스트리** | Docker Hub 태그 조회, 로컬 레지스트리 push/pull 실습 |
| **네트워크** | 생성(subnet·gateway·internal)·연결·해제·삭제, 호스트 → 브리지 → 컨테이너 → 포트 구성도 |
| **볼륨 · 저장소** | 생성·삭제, 사용 중 컨테이너, 백업·복원, Named Volume과 Bind Mount 비교 실습 |
| **Compose Studio** | `compose.yaml`·`.env` 편집, `config` 검증, up/stop/restart/pull/down, 선언 구성도(YAML)와 실제 토폴로지 비교, 서비스 추가, 로그, Watch |
| **배포 템플릿** | 정적 웹부터 Reverse Proxy, 3-Tier, 로컬 레지스트리까지 15종. 작업 폴더로 복사해 바로 배포 |
| **아키텍처 · 토폴로지** | 실제 구성 탭: 외부에서 만든 Compose 프로젝트 포함 실행 중 구성, 서비스 간 통신 근거와 TCP 확인. 개념·명령 흐름 탭 |
| **모니터링** | 컨테이너별 CPU·메모리·PIDs, Compose 프로젝트별 합계, 이벤트 타임라인, 디스크 사용량 |
| **터미널 · 로그** | 컨테이너 셸(PTY, vi/vim 사용 가능), 실시간 로그 스트림 |
| **작업 실행기 · 기록** | 모든 상태 변경은 Action Registry의 작업으로 실행. 진행 로그, 취소, 결과와 실제 명령을 SQLite에 기록(비밀번호·토큰 마스킹) |
| **자원 정리** | 정리 미리보기 후 컨테이너·이미지·네트워크·볼륨·빌드 캐시 prune, DAC 실습 자원만 정리 |
| **Easy Center** | 설치부터 3-Tier 배포까지 20단계. 완료 여부는 버튼이 아니라 실제 Docker 상태로 판정 |
| **Learning Center** | Docker 원리 학습 모듈 39개, 단계별 개념도, 공식 문서 레퍼런스 |
| **트러블슈팅** | 오류 메시지를 붙여 넣으면 원인 → 확인 명령 → 해결 방법 (23개 항목) |
| **Security & Trust** | 이 제품 자체의 보안 검증 기록. 실행 중 코드가 검증 대상과 같은지 SHA-256으로 매번 대조 |

화면은 한국어·English, 라이트·다크 테마, 모바일 폭(420px)을 지원합니다.

## 제품 아키텍처

```text
사용자 (브라우저)
  │  토큰 쿠키 (HttpOnly · SameSite=Strict)
  ▼
웹 콘솔  React 19 + Vite ─ apps/web
  │  /api (REST) · /ws (logs · stats · events · exec · jobs)
  ▼
백엔드 API  Fastify 5, 일반 사용자 권한, 127.0.0.1에만 바인딩 ─ apps/server
  │  Host·Origin 검사(DNS rebinding·CSRF 차단), CSP·보안 헤더, 입력 검증
  ▼
Action Registry ─ packages/actions/registry.ts      작업 ID → 제목 · CLI · Engine API · 위험도 · 권한 · 레퍼런스
  └▶ 작업 실행기 (Job Runner) ─ apps/server/lib/jobs.ts   진행 로그 · 취소 · 기록(SQLite) · 마스킹
       ├─▶ Docker Engine API ─ /var/run/docker.sock (Unix socket, API 버전 협상)
       ├─▶ docker CLI · docker compose · docker buildx (같은 Engine 소켓으로 고정)
       └─▶ root helper ─ privileged/dac-helper.sh   고정 작업 ID만, sudo 비밀번호는 그 작업에만 쓰고 저장하지 않음
  ▼
실제 Docker 자원  컨테이너 · 이미지 · 네트워크 · 볼륨 · Compose 프로젝트 · 빌드 캐시
```

- **권한 구조** 서버와 Docker 작업은 일반 사용자(docker 그룹)로 실행됩니다. root가 필요한 설치·Engine 설정·서비스 제어만 helper의 고정 작업 ID로 전달됩니다. 웹에서 임의 호스트 셸이나 임의 root 명령은 실행할 수 없습니다.
- **토폴로지** `apps/server/lib/topology.ts`가 Engine의 inspect 결과(Docker 사실)와 Compose·환경 변수·bind mount 파일(설정 근거)을 따로 모으고, TCP 확인 결과(검증된 통신)를 덧붙입니다.
- **파일** Studio의 파일 읽기·쓰기는 작업 폴더나 Engine이 아는 Compose 프로젝트 폴더 안만 허용하며, 심볼릭 링크를 따라간 실제 경로로 검사합니다.

자세한 구조는 [아키텍처 문서](docs/ARCHITECTURE.md)에 있습니다.

## 화면 둘러보기

> [!NOTE]
> 아래 화면은 **실제 Docker Engine 29.10.1**에 연결한 별도 DAC 인스턴스(데이터·작업 폴더 분리)에서 촬영했습니다. UI/UX 개편과 기능 감사(2026-12-09~10) 때 찍은 캡처를 그대로 썼고, 그때 없던 5개 화면(Dockerfile Studio, Build Center, 템플릿, 트러블슈팅, Security & Trust)만 v0.2.0에서 새로 찍었습니다. 화면의 `shop`, `demo-*`, `dacverify*` 자원은 검증용으로 만들었다가 정리한 것입니다. 토큰이 들어간 주소, 사용자 홈 경로, 호스트명은 나오지 않습니다. 이미지를 누르면 크게 볼 수 있습니다.

### 운영

<a href="docs/ui/after/dashboard-ko-light-1440.webp"><img src="docs/ui/after/dashboard-ko-light-1440.webp" alt="대시보드. 실행 중 컨테이너·이미지·볼륨·네트워크·Compose 프로젝트 수, Docker 디스크 사용량, 실시간 Docker 이벤트, 최근 작업" width="100%"></a>
<sub><b>대시보드</b> · Engine 상태, 자원 수, <code>GET /system/df</code> 디스크 사용량, 실시간 <code>GET /events</code>, 최근 작업</sub>

<table>
<tr>
<td width="50%" valign="top"><a href="docs/ui/after/containers-ko-light-1440.webp"><img src="docs/ui/after/containers-ko-light-1440.webp" alt="컨테이너 목록. 상태·이미지·포트, Compose 프로젝트와 DAC 실습 필터" width="100%"></a><br><b>컨테이너</b><br><sub>상태·이미지·포트, Compose·DAC 실습 필터, 일괄 작업</sub></td>
<td width="50%" valign="top"><a href="docs/ui/after/images-ko-light-1440.webp"><img src="docs/ui/after/images-ko-light-1440.webp" alt="이미지 목록과 pull" width="100%"></a><br><b>이미지</b><br><sub>pull·태그·삭제, dangling 정리, 레이어</sub></td>
</tr>
<tr>
<td width="50%" valign="top"><a href="docs/ui/after/networks-ko-light-1440.webp"><img src="docs/ui/after/networks-ko-light-1440.webp" alt="네트워크 목록과 구성도" width="100%"></a><br><b>네트워크</b><br><sub>subnet·internal, 호스트 → 브리지 → 컨테이너 구성도</sub></td>
<td width="50%" valign="top"><a href="docs/ui/after/volumes-ko-light-1440.webp"><img src="docs/ui/after/volumes-ko-light-1440.webp" alt="볼륨 목록, 백업 파일, 데이터 유지 실습" width="100%"></a><br><b>볼륨 · 저장소</b><br><sub>사용 중 컨테이너, 백업·복원, Named Volume 실습</sub></td>
</tr>
<tr>
<td width="50%" valign="top"><a href="docs/ui/after/monitoring-ko-light-1440.webp"><img src="docs/ui/after/monitoring-ko-light-1440.webp" alt="컨테이너별 CPU·메모리·PIDs 모니터링" width="100%"></a><br><b>모니터링</b><br><sub>컨테이너별 CPU·메모리·PIDs, Compose 프로젝트별 합계</sub></td>
<td width="50%" valign="top"><a href="docs/ui/after/history-ko-light-1440.webp"><img src="docs/ui/after/history-ko-light-1440.webp" alt="작업 기록. 작업·상태·권한·실제 명령·소요 시간" width="100%"></a><br><b>작업 기록</b><br><sub>작업 실행기가 남긴 상태·권한·실제 명령·소요 시간</sub></td>
</tr>
</table>

### 실제 토폴로지와 Compose

<a href="docs/verification/evidence/real-engine-topology.webp"><img src="docs/verification/evidence/real-engine-topology.webp" alt="실제 구성 토폴로지. Compose 프로젝트 경계 안의 web·app·cache 서비스, front·back 네트워크, 설정 근거 점선과 TCP 확인으로 검증된 초록 선" width="100%"></a>
<sub><b>실제 토폴로지</b> · 실선은 Docker 사실(inspect), 점선은 설정 근거(미검증), 초록 선은 TCP 연결 확인. 터미널의 <code>docker compose</code>로 띄운 프로젝트도 그대로 나타납니다.</sub>

<table>
<tr>
<td width="50%" valign="top"><a href="docs/ui/after/compose_three-tier-ko-light-1440.webp"><img src="docs/ui/after/compose_three-tier-ko-light-1440.webp" alt="Compose Studio. 3-Tier 템플릿의 compose.yaml과 선언 구성도" width="100%"></a><br><b>Compose Studio</b><br><sub>YAML 편집·검증, 선언 구성도(YAML)와 실제 토폴로지 비교</sub></td>
<td width="50%" valign="top"><a href="docs/ui/after/architecture_real-ko-light-1440.webp"><img src="docs/ui/after/architecture_real-ko-light-1440.webp" alt="아키텍처 실제 구성 탭. shop 프로젝트의 서비스와 네트워크" width="100%"></a><br><b>서비스 아키텍처</b><br><sub>서비스·네트워크·볼륨 관계와 통신 근거</sub></td>
</tr>
</table>

### 개발

<table>
<tr>
<td width="50%" valign="top"><a href="docs/screenshots/v0.2/dockerfile.webp"><img src="docs/screenshots/v0.2/dockerfile.webp" alt="Dockerfile Studio. python-app 템플릿의 Dockerfile과 지시사항 설명, Build Checks 결과" width="100%"></a><br><b>Dockerfile Studio</b><br><sub>편집기, 지시사항 설명, Build Checks, 레이어·컨텍스트</sub></td>
<td width="50%" valign="top"><a href="docs/screenshots/v0.2/build.webp"><img src="docs/screenshots/v0.2/build.webp" alt="Build Center. 빌드 명령 미리보기와 빌드 캐시 개념도" width="100%"></a><br><b>Build Center</b><br><sub>실행될 <code>docker buildx build</code>, 빌드 비교, 캐시</sub></td>
</tr>
<tr>
<td width="50%" valign="top"><a href="docs/screenshots/v0.2/templates.webp"><img src="docs/screenshots/v0.2/templates.webp" alt="프로젝트 템플릿 15종 목록" width="100%"></a><br><b>배포 템플릿 15종</b><br><sub>공식 이미지로 만든 실습 프로젝트, 작업 폴더로 복사해 배포</sub></td>
<td width="50%" valign="top"><a href="docs/ui/after/install_check-ko-light-1440.webp"><img src="docs/ui/after/install_check-ko-light-1440.webp" alt="설치 센터 사전 환경 점검" width="100%"></a><br><b>설치 센터</b><br><sub>사전 점검과 Docker 공식 APT 저장소 설치 단계</sub></td>
</tr>
</table>

### 학습 · 문제 해결 · 신뢰

<table>
<tr>
<td width="50%" valign="top"><a href="docs/ui/after/easy_easy-03-pull-ko-light-1440.webp"><img src="docs/ui/after/easy_easy-03-pull-ko-light-1440.webp" alt="Easy Center 3단계 이미지 다운로드" width="100%"></a><br><b>Easy Center</b><br><sub>20단계 안내형 실습, 실제 상태로 완료 판정</sub></td>
<td width="50%" valign="top"><a href="docs/ui/after/learn_build-cache-ko-light-1440.webp"><img src="docs/ui/after/learn_build-cache-ko-light-1440.webp" alt="Learning Center 빌드 캐시 모듈" width="100%"></a><br><b>Learning Center</b><br><sub>학습 모듈 39개, 단계별 개념도와 공식 레퍼런스</sub></td>
</tr>
<tr>
<td width="50%" valign="top"><a href="docs/screenshots/v0.2/troubleshooting.webp"><img src="docs/screenshots/v0.2/troubleshooting.webp" alt="트러블슈팅. 오류 메시지 분석" width="100%"></a><br><b>트러블슈팅</b><br><sub>오류 메시지 → 원인 → 확인 명령 → 해결 방법</sub></td>
<td width="50%" valign="top"><a href="docs/screenshots/v0.2/trust.webp"><img src="docs/screenshots/v0.2/trust.webp" alt="Security & Trust 화면. 실행 중 코드와 검증 기록의 SHA-256 일치, 검사 요약, 검증 대상과 범위" width="100%"></a><br><b>Security & Trust</b><br><sub>검증 기록, 실행 중 코드의 SHA-256 대조, 범위와 한계</sub></td>
</tr>
</table>

### 다크 · English · 모바일

<table>
<tr>
<td width="40%" valign="top"><a href="docs/ui/after/dashboard-ko-dark-1440.webp"><img src="docs/ui/after/dashboard-ko-dark-1440.webp" alt="다크 테마 대시보드" width="100%"></a><br><b>다크</b></td>
<td width="40%" valign="top"><a href="docs/ui/after/containers-en-light-1440.webp"><img src="docs/ui/after/containers-en-light-1440.webp" alt="English containers screen" width="100%"></a><br><b>English</b></td>
<td width="20%" valign="top"><a href="docs/ui/after/dashboard-ko-dark-420.webp"><img src="docs/ui/after/dashboard-ko-dark-420.webp" alt="420px 모바일 폭 대시보드" width="100%"></a><br><b>420px</b></td>
</tr>
</table>

UI 개편 전후 비교 캡처는 [docs/ui](docs/ui/README.md)에 있습니다.

## 검증 성과

검사마다 수행한 단계와 커밋이 다릅니다. 아래 결과를 모두 v0.2.1 빌드에서 다시 실행한 것은 아닙니다. 릴리스마다 다시 실행한 범위는 표의 마지막 줄들에 따로 적었습니다.

| 단계 · 대상 | 검사 | 결과 |
|---|---|---|
| **UI/UX 개편** (STEP 03, `f66a99c`) | 전 화면 감사: 31개 경로 × 1440·420 × 라이트·다크 × ko·en | **248화면, 레이아웃 문제 0**, 콘솔 오류 0 |
| | 상호작용(모바일 서랍, Ctrl+K 검색, 필터, 확인 창) | **21/21** |
| | 실제 Engine 회귀 `npm run e2e:real` | **49/49** |
| **기능 감사** (STEP 04, `067ac33`) | 실제 Engine 기능 감사 `npm run e2e:functional` (15개 영역) | **248/248** |
| | 기능 인벤토리 102개 | PASS 52 · FIXED 31 · PARTIAL 5 · BLOCKED 9 · N/A 3 · NOT TESTED 2 |
| | 발견·수정한 결함 | **36건** (Critical 포함) |
| | 통합 시나리오(생명주기·빌드·네트워크·Compose·장애 복구·CLI 동기화) | **6/6** |
| | 배포 템플릿 · Easy Center | **15/15** · **20/20** |
| **보안 검증** (STEP 05, `b7f5d88`) | 공통 10개 분야(SAST·SCA·Secret·DAST·Malware·Network·Behavior·Integrity·Input·Access) | 10개 모두 실행: PASS 8 · ACCEPTED RISK 2 |
| | 보안 발견 사항 | 실제 문제 **15건 수정·재검사**, 오탐 3건 |
| | `security-check` · helper 실제 root 검사 | **73/73** (수정 전 57/68) · **27/27** (수정 전 13/24) |
| | 단위 · 실제 Engine E2E · 레퍼런스 URL | 35/35 · 49/49 · 126개 OK |
| | 전 화면 감사(가짜 Engine 200 + 실제 Engine 200) | 콘솔 오류 0, CSP 위반 0 |
| **v0.2.0 릴리스** (STEP 06) | 단위 테스트 · 타입 검사 · 빌드 · 레퍼런스 ID | 35/35 · 통과 · 통과 · 통과 |
| | 주요 화면 18개(실제 Engine) · Security & Trust 화면 · 인증·보안 헤더 · 실행 중 무결성 | 문제 0 · 콘솔 오류 0 · 401 거부와 헤더 5개 · 222개 파일 일치 |
| **교육 그림 정확성** (STEP 07-A) | 개념 애니메이션 15개 · 명령 흐름 3개 · 템플릿 흐름 15개 · 실데이터 그림 7개를 공식 문서·명세·소스와 대조 | 오류 16종 수정, 장면 단계 자동 검사(97단계) 겹침·잘림 0 |
| **v0.2.1 릴리스** | 단위 테스트 · 타입 검사 · 빌드 · `security-check` · npm audit · 실제 Engine `e2e:real`(core·vim 제외) | 53/53 · 통과 · 통과 · 73/73 · 취약점 0 · 30/30, 바뀐 화면 34개 문제 0 |

- **실측과 대체 검증을 구분합니다.** root helper를 실제 sudo로 실행하는 경로(Docker 설치·제거, `daemon.json` 적용, 서비스 제어)와 실제 dockerd 중지는 운영 환경을 바꾸므로 실행하지 않았습니다(BLOCKED). 대신 장애를 주입하는 가짜 Engine, 가짜 sudo, 네트워크 없는 컨테이너 안의 실제 root로 확인했고, 이를 실제 호스트 sudo 검증으로 보지 않습니다.
- 재현 방법: `npm test`, `npm run typecheck`, `npm run e2e:real`, `npm run e2e:functional`, `node tests/e2e/security-check.ts`, `bash tests/e2e/helper-root-check.sh`, `scripts/security-scan.sh`

자세한 결과: [테스트 보고서](docs/TEST_REPORT.md) · [UI/UX](docs/ui/README.md) · [기능 감사](docs/verification/FUNCTIONAL_AUDIT.md) · [결함 수정](docs/verification/REMEDIATION_REPORT.md) · [회귀](docs/verification/REGRESSION_REPORT.md)

## Security & Trust

DAC 접속 토큰은 Docker 권한, 즉 그 호스트의 root와 같은 권한입니다. 그래서 제품 자체를 10개 분야에서 검사하고 결과를 공개합니다. 앱의 **기타 → 보안 검증** 화면과 [SECURITY_AND_TRUST.md](docs/SECURITY_AND_TRUST.md)는 같은 기록(`content/security/assurance.json`)에서 나옵니다. 화면은 열 때마다 실행 중인 소스 파일의 SHA-256을 검증 기록(222개)과 릴리스 목록에 대조해, 어느 쪽과 같은지 또는 둘 다 다른지 보여 줍니다. 하나의 보안 점수는 만들지 않습니다.

| 항목 | 값 |
|---|---|
| 검사 일자 · 검증 대상 커밋 | 2026-12-10 · `b7f5d88` |
| 릴리스 v0.2.0과의 관계 | 실행 코드 범위의 차이는 `package.json`·`package-lock.json`의 version 값뿐(`git diff b7f5d88 v0.2.0`로 확인 가능). 검증 기록의 SHA-256 목록(`SHA256SUMS`)은 v0.2.0 파일 기준 |
| 릴리스 v0.2.1과의 관계 | 교육 그림·문구와 보안 검증 화면의 릴리스 무결성 표시가 바뀌었습니다. 서버 코드 중 바뀐 것은 이 표시용 `apps/server/lib/assurance.ts`뿐이고, root helper·설치 스크립트·Action·의존성은 같습니다. 위 10개 분야 결과는 다시 실행하지 않았고 `b7f5d88` 기준입니다. v0.2.1에서 실행한 변경 범위 검사와 v0.2.1 파일의 SHA-256 목록(`RELEASE-SHA256SUMS`)은 따로 기록했습니다 |
| 판정 | **조건부**: 로컬(127.0.0.1) 단일 사용자 도구로 사용 가능. 실제 sudo 경로가 BLOCKED라 정식 배포 판정은 하지 않음 |
| 미해결 중대 위험 | 0건 (인증 우회·임의 명령 실행·비밀 유출·데이터 파괴) |

| ID | 분야 | 도구 | 결과 |
|---|---|---|---|
| 01 | SAST | Semgrep 1.188.0, ShellCheck 0.12.0, Bandit 1.9.4 | PASS |
| 02 | SCA | npm audit (npm 11.21.3), Trivy 0.77.0 | PASS |
| 03 | Secret | Gitleaks 8.30.1, Trivy secret | PASS |
| 04 | DAST | OWASP ZAP 2.17.1 | ACCEPTED RISK (CSP `style-src 'unsafe-inline'`) |
| 05 | Malware | ClamAV 1.5.5 | PASS |
| 06 | Network | TShark 4.6.10 | PASS |
| 07 | Behavior | strace 5.16 | PASS |
| 08 | Integrity | sha256sum, npm audit signatures | PASS |
| 09 | Input validation | security-check, Vitest | PASS |
| 10 | Access control | security-check, helper 실제 root 검사 | ACCEPTED RISK (NOPASSWD helper 등) |

DAC 특화 검사 17개: PASS 12 · MITIGATED 1 · ACCEPTED RISK 2 · BLOCKED 2. 발견 사항 18건 중 15건(Medium 4 · Low 9 · Info 2)을 고치고 같은 방법으로 다시 확인했고, 3건은 오탐입니다.

**사용자 판단이 필요한 위험 (ACCEPTED RISK)**: 아래는 개발 과정에서 근거와 함께 받아들인 위험입니다. 최종 수용 여부는 사용 환경을 아는 운영자가 판단해야 합니다.

- **NOPASSWD helper**: 선택 설치입니다. 켜면 그 사용자의 모든 프로세스가 비밀번호 없이 helper의 root 고정 작업을 부를 수 있어 사실상 root와 같습니다. 여러 사람이 쓰는 호스트에서는 설치하지 마세요.
- **파일 저장의 검사-쓰기 경쟁 조건**: 악용하려면 프로젝트 폴더에 이미 쓸 수 있어야 하고, 영향은 DAC 실행 사용자 권한 안의 파일로 한정됩니다. 신뢰하지 않는 컨테이너에 프로젝트 폴더를 쓰기 가능하게 마운트하지 마세요.
- **빌드 API의 프로젝트 밖 컨텍스트**: 웹 토큰이 필요하고, 웹 화면은 보내지 않습니다. 넓은 경로를 컨텍스트로 쓰면 비밀 파일이 이미지에 들어갈 수 있습니다.
- 로그인 링크의 토큰과 1년짜리 쿠키, `DAC_HOST`로 127.0.0.1 밖 노출(평문 HTTP), CSP 인라인 스타일, java-tomcat 템플릿의 root 실행.

**검증하지 못한 항목**: 실제 sudo로 실행하는 root helper, 실제 dockerd 중지·복구, 깨끗한 VM에서의 Docker 신규 설치·제거·재설치, 실제 `daemon.json` 적용·복원, Docker Hub 계정 로그인·push, 템플릿 베이스 이미지의 취약점, 작업 실행·sudo·WebSocket 경로의 퍼징, Chromium 이외 브라우저, Ubuntu 22.04 이외 OS. 전체 목록은 [Security & Trust](docs/SECURITY_AND_TRUST.md)와 [알려진 제한](docs/KNOWN_ISSUES.md)에 있습니다.

## 개발 진행도

| STEP | 단계 | 상태 |
|---|---|---|
| 01 | Core Product Development | Completed |
| 02 | Development Environment | Completed |
| 03 | Enterprise UI/UX Redesign | Completed |
| 04 | Deep Functional Audit & Remediation | Completed — limitations documented |
| 05 | Security Assurance & Trust Center | Completed — limitations documented |
| 01–06 | Stable Baseline Release ([v0.2.0](https://github.com/hacknyang-back/docker-administration-center/releases/tag/v0.2.0)) | Completed (v0.2.0) |
| 07-A | Technical Accuracy & Visualization Assurance ([v0.2.1](https://github.com/hacknyang-back/docker-administration-center/releases/tag/v0.2.1)) | Completed (v0.2.1) — 미검증 항목은 [테스트 보고서](docs/TEST_REPORT.md) §11·§12 |
| 07-B | Real Classroom Validation | Planned |
| 08 | Targeted Educational Enhancement | Planned |
| 09 | Final Educational & Functional Regression | Planned |
| 10 | Educational Product Release | Planned |

DAC Dock은 독립형 Docker 관리·교육 제품입니다. v0.2.1 이후 개발을 멈추고, 실제 Docker 강의에서 사용하며 개선 요구를 [수업 피드백](docs/CLASSROOM_FEEDBACK.md)에 모읍니다. STEP 08 이후는 그 요구를 바탕으로 정합니다.

## 빠른 시작

**필요한 것:** Ubuntu 22.04 또는 24.04 amd64, 일반 사용자 계정, `git`·`curl`·CA 인증서, 설치 때의 인터넷 연결. 검증은 Ubuntu 22.04.5 · Docker Engine 29.10.1 · Chromium에서 했습니다.

```bash
sudo apt update
sudo apt install -y git curl ca-certificates
git clone --branch v0.2.1 https://github.com/hacknyang-back/docker-administration-center.git
cd docker-administration-center
./install.sh
./run.sh
```

- `--branch v0.2.1`은 최신 수정 릴리스를 받습니다(안정 기준선은 `v0.2.0`). 빼면 최신 `master`를 받습니다.
- [Release](https://github.com/hacknyang-back/docker-administration-center/releases/tag/v0.2.1)의 소스 압축 파일로도 설치할 수 있습니다. 받은 폴더에서 `sha256sum -c SHA256SUMS`로 파일이 손상·변경되지 않았는지 확인하세요. SHA-256은 무결성 확인용이며 배포자를 증명하는 서명이 아닙니다. 이 릴리스는 서명되지 않았습니다.
- `install.sh`는 Node.js 22.18 이상과 npm을 사용합니다. Node가 없거나 오래됐다면 사용자 홈에 nvm(설치 스크립트 SHA-256 확인)과 Node.js LTS를 설치하고, 의존성 설치와 웹 빌드를 진행합니다.
- **Docker가 없어도** 웹과 학습 콘텐츠는 열립니다. Docker는 DAC의 **설치 센터**에서 공식 APT 저장소 방식으로 설치할 수 있습니다. 관리 기능에는 Docker Engine·CLI와 소켓 접근 권한이, Compose와 빌드 기능에는 해당 CLI 플러그인이 필요합니다.
- 실행은 터미널의 전경 프로세스입니다. 종료는 실행 중인 터미널에서 `Ctrl+C`.

| 하고 싶은 일 | 명령 (저장소 폴더에서) |
| --- | --- |
| 실행 (브라우저 자동 열기) | `./run.sh` |
| 브라우저를 열지 않고 실행 | `./run.sh --no-browser` |
| 다른 포트로 실행 | `./run.sh --port 8012` |
| Docker 없이 데모로 둘러보기 | `npm run mock` → 출력된 `http://127.0.0.1:7481/?token=…` 주소 (가짜 Engine 데이터) |

| 경로 | 내용 |
| --- | --- |
| `~/dac-workspace` | 프로젝트·템플릿 작업 폴더 |
| `~/.local/share/dac/token` | 접속 토큰 (권한 600) |
| `~/.local/share/dac/dac.db` | 작업 기록·설정 (SQLite) |

## 접속과 인증

DAC에는 **관리자 아이디·비밀번호 로그인 화면이 없습니다.** 대신 처음 실행할 때 무작위 **접속 토큰**(24바이트, 16진수 48자)을 만들어 `~/.local/share/dac/token`에 저장하고, 이후 실행에서도 같은 토큰을 사용합니다.

1. `./run.sh`를 실행하면 터미널에 아래와 같은 줄이 출력됩니다.
   ```text
   관리자 접속 주소 (토큰 포함): http://127.0.0.1:8002/?token=<48자 토큰>
   ```
2. 이 주소 **전체**를 브라우저에서 엽니다. 데스크톱 세션에서는 `./run.sh`가 자동으로 엽니다.
3. 토큰이 맞으면 DAC가 `HttpOnly`·`SameSite=Strict` 쿠키를 설정하고 토큰이 없는 주소로 이동합니다. 이후 같은 브라우저에서는 `http://127.0.0.1:8002`만 열어도 됩니다.

- 토큰이 없거나 틀리면 화면은 열려도 `/api`·`/ws` 요청이 `401`로 거부됩니다. 터미널에 출력된 주소로 다시 여세요.
- **sudo 비밀번호는 DAC 로그인과 별개입니다.** Docker 설치, `daemon.json` 적용처럼 root가 필요한 작업에서만 확인 창에 입력하며, 그 작업 한 번에만 쓰고 저장·기록하지 않습니다.
- **토큰을 잊었다면** 실행 중인 터미널의 주소를 다시 보거나 DAC를 재시작해 출력합니다.
- **토큰을 바꾸려면** DAC를 종료한 뒤 토큰 파일을 옮기고 다시 실행합니다. 새 토큰이 만들어지고 이전 토큰과 쿠키는 거부됩니다. 자세한 명령은 [토큰 재설정 절차](docs/STUDENT_INSTALL_KO.md#관리자-토큰-재설정)에 있습니다.
- 토큰이 포함된 주소와 토큰 파일은 Docker(= root)를 제어할 수 있는 열쇠입니다. 메신저·저장소·화면 공유에 노출하지 마세요.

### 내 PC 브라우저에서 접속하기

DAC는 `127.0.0.1`에만 열려 있으므로 VM 밖에서는 **SSH 포트 전달**로 접속합니다. 내 PC의 터미널에서 실행한 뒤, VM 터미널에 출력된 `http://127.0.0.1:8002/?token=…` 주소를 내 PC 브라우저에서 엽니다.

```bash
ssh -N -L 8002:127.0.0.1:8002 VM_USER@VM_IP
```

VM IP 확인부터 브라우저 접속까지의 과정은 [학생용 설치 가이드](docs/STUDENT_INSTALL_KO.md)에 있습니다.

## 사용 범위와 주의

- 한 사람의 전용 Ubuntu VM에서 쓰는 로컬 도구입니다. `127.0.0.1`에만 바인딩하고, 웹·API로는 바인딩 주소를 바꿀 수 없습니다.
- `prune`, 강제 삭제, 실습 초기화, `down --volumes`, 볼륨 복원은 기존 데이터에 영향을 줄 수 있습니다. 대상과 Engine을 확인한 뒤 실행하세요. DAC가 만든 실습 자원에는 `com.hacknyang.dac.managed=true` 라벨이 붙습니다.
- 학습 설명의 공식 문서 링크는 검증된 `content/references.yaml`에서만 가져옵니다.

## 문서

| 문서 | 내용 |
| --- | --- |
| [학생용 설치 가이드](docs/STUDENT_INSTALL_KO.md) | 설치, SSH 포트 전달, 토큰 인증과 재설정 |
| [아키텍처](docs/ARCHITECTURE.md) | 서버·웹·Action Registry·helper 구조 |
| [테스트 보고서](docs/TEST_REPORT.md) · [알려진 제한](docs/KNOWN_ISSUES.md) | 실측·가짜 Engine·미검증 구분, 남은 과제 |
| [UI/UX 개편](docs/ui/README.md) | 전후 캡처, 전 화면 감사, 상호작용 검사 |
| [기능 감사](docs/verification/FUNCTIONAL_AUDIT.md) · [수정](docs/verification/REMEDIATION_REPORT.md) · [회귀](docs/verification/REGRESSION_REPORT.md) | 실제 Engine 기능 102개 감사, 결함 36건 수정 기록 |
| [Security & Trust](docs/SECURITY_AND_TRUST.md) · [보안 검증 상세 보고서](docs/SECURITY_ASSURANCE_REPORT.md) | 10개 분야 보안 검사, 수정·재검사, 받아들인 위험과 미검증 항목 |
| [교육 콘텐츠 검증](docs/CONTENT_VERIFICATION.md) · [레퍼런스 매핑](docs/REFERENCE_MAPPING.md) | 학습 콘텐츠·그림·애니메이션과 공식 문서 대응 |
| [수업 피드백](docs/CLASSROOM_FEEDBACK.md) | 실제 강의에서 모으는 개선 요구와 향후 검토 대상 |
| [프로젝트 상태](PROJECT_STATUS.md) · [변경 이력](CHANGELOG.md) | 구현 현황과 버전 기록 |

<div align="center">
  <sub>Product design by HackNyang · Docker 및 Docker 로고는 Docker, Inc.의 상표입니다. HackNyang DAC Dock은 Docker, Inc.와 제휴하지 않은 독립 프로젝트이며 DAC 로고(고양이 터미널)는 Docker 로고를 사용하지 않습니다.</sub>
</div>
