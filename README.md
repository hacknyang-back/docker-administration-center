<div align="center">

<img src="docs/screenshots/banner.webp" alt="HackNyang DAC 배너. 청록색 고양이 터미널 마스코트 Dock과 라이트·다크 테마 대시보드" width="100%">

# HackNyang DAC

**Docker Administration Center** · 설치부터 배포까지, 보고 만지며 배우는 Docker 관리·교육 웹 콘솔<br>
<sub>Run Docker on your Ubuntu VM, and see the CLI and Engine API behind every click.</sub>

![Ubuntu](https://img.shields.io/badge/Ubuntu-22.04_%7C_24.04-E95420?logo=ubuntu&logoColor=white)
![Docker Engine API](https://img.shields.io/badge/Docker-Engine_API-2496ED?logo=docker&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-22.18%2B-5FA04E?logo=nodedotjs&logoColor=white)
![Stack](https://img.shields.io/badge/React_19-Fastify_5-14B8A6?logo=react&logoColor=white)
![Language](https://img.shields.io/badge/%ED%95%9C%EA%B5%AD%EC%96%B4_%2F_English-Light_%2F_Dark-0D9488)
![Bind](https://img.shields.io/badge/bind-127.0.0.1%3A8002-555)
![Version](https://img.shields.io/badge/version-0.1.0-555)

[관리 흐름](#docker-관리-흐름) · [화면 둘러보기](#화면-둘러보기) · [빠른 시작](#빠른-시작) · [접속과 인증](#접속과-인증) · [안전한 구조](#안전한-구조) · [문서](#검증과-문서)

</div>

---

DAC는 Ubuntu VM 한 대의 Docker를 브라우저에서 관리하는 콘솔입니다. 차이는 **모든 버튼이 수업 자료가 된다는 것**입니다. 버튼을 누르기 전에 실행할 `docker` 명령과 Engine API 경로를 보여 주고, 실행 중에는 진행 로그를, 실행 뒤에는 실제 명령과 결과를 작업 기록에 남깁니다. 같은 화면에서 개념도와 내 VM의 실제 상태를 나란히 볼 수 있습니다.

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>🧭 명령을 먼저 보여 줍니다</h3>
      컨테이너 삭제, 이미지 pull, Compose <code>up</code>처럼 상태를 바꾸는 작업은 실행될 CLI와 Engine API, 위험도와 영향 범위를 먼저 보여 줍니다. 되돌릴 수 없는 작업과 root 작업은 확인 창을 거칩니다.
    </td>
    <td width="50%" valign="top">
      <h3>🐳 개념도와 실제 상태를 함께</h3>
      <code>docker run</code> 한 줄이 dockerd → containerd → runc로 내려가는 과정, 레이어와 Copy-on-Write, 네트워크와 볼륨을 단계별 그림으로 보여 주고 <b>개념도</b>와 <b>실제 환경</b> 배지로 구분합니다.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>🧰 Compose · Dockerfile 스튜디오</h3>
      YAML과 Dockerfile을 편집하면서 문법 검사, 서비스·네트워크·볼륨 구성도, Build Checks, 빌드 캐시를 확인합니다. 15개 프로젝트 템플릿을 작업 폴더로 복사해 바로 실습합니다.
    </td>
    <td width="50%" valign="top">
      <h3>🔒 root 없이, 로컬에서만</h3>
      일반 사용자로 실행되고 <code>127.0.0.1</code>에만 바인딩합니다. 접속은 무작위 토큰으로 인증하고, root가 필요한 작업은 고정된 작업 ID만 받는 helper로 전달합니다. sudo 비밀번호는 저장하지 않습니다.
    </td>
  </tr>
</table>

## Docker 관리 흐름

<a href="docs/screenshots/workflow.webp"><img src="docs/screenshots/workflow.webp" alt="① 컨테이너 삭제 확인 창의 Engine API와 CLI, ② 이미지 pull 작업의 레이어별 진행률과 로그, ③ 실행된 명령이 남은 작업 기록" width="100%"></a>

1. **실행 전 확인** · 버튼을 누르면 `DELETE /containers/{id}` 같은 Engine API와 대응 CLI `docker container rm old-test`, 위험도, 영향 범위를 확인합니다.
2. **실행과 진행 상황** · 오래 걸리는 작업은 오른쪽 작업 창에서 레이어별 진행률과 원본 로그를 실시간으로 보여 줍니다. 실패하면 관련 트러블슈팅 항목을 연결합니다.
3. **작업 기록** · 실행한 작업, 상태, 권한, 실제 명령, 소요 시간이 `~/.local/share/dac/dac.db`(SQLite)에 남습니다. 비밀번호와 토큰은 기록 전에 가려집니다.

## 화면 둘러보기

> [!NOTE]
> **데모 화면 안내** · 아래 스크린샷은 저장소에 포함된 **Mock Docker Engine**(`tests/fixtures/fake-engine.ts`)에 DAC를 연결해 촬영했습니다(`npm run mock`). 컨테이너·이미지·네트워크·볼륨, Engine 버전, pull 진행률과 작업 결과는 가짜 Engine이 돌려준 **예시 데이터**이며 실제 Docker Engine에서 실행한 결과가 아닙니다. 대시보드의 OS·CPU·메모리 카드와 설치 센터의 사전 점검은 촬영한 Ubuntu VM의 값이고, VM의 IP 주소는 가렸습니다. 이미지를 누르면 크게 볼 수 있습니다.

### 운영 · 한눈에 보는 Docker

<a href="docs/screenshots/dashboard-light.webp"><img src="docs/screenshots/dashboard-light.webp" alt="대시보드. 시스템 정보, 실행 중 컨테이너·이미지·볼륨·네트워크 수, Docker 디스크 사용량과 실시간 이벤트" width="100%"></a>
<sub><b>대시보드</b> · 시스템 자원과 Docker 리소스, <code>GET /system/df</code> 디스크 사용량, 실시간 이벤트</sub>

<table>
<tr>
<td width="50%" valign="top"><a href="docs/screenshots/containers.webp"><img src="docs/screenshots/containers.webp" alt="컨테이너 목록과 생애주기·docker run 개념도" width="100%"></a><br><b>컨테이너</b><br><sub>시작·중지·재시작·삭제, 생애주기와 <code>docker run</code> 개념도</sub></td>
<td width="50%" valign="top"><a href="docs/screenshots/container-detail.webp"><img src="docs/screenshots/container-detail.webp" alt="컨테이너 상세의 상태 전이와 관계도" width="100%"></a><br><b>컨테이너 상세</b><br><sub>상태 전이, 이미지·네트워크·포트 관계도, 로그·터미널·Inspect 탭</sub></td>
</tr>
<tr>
<td width="50%" valign="top"><a href="docs/screenshots/images.webp"><img src="docs/screenshots/images.webp" alt="이미지 목록과 pull·레이어 개념도" width="100%"></a><br><b>이미지</b><br><sub>pull, dangling 정리, 매니페스트와 읽기 전용 레이어</sub></td>
<td width="50%" valign="top"><a href="docs/screenshots/networks.webp"><img src="docs/screenshots/networks.webp" alt="호스트·브리지·컨테이너 네트워크 구성도" width="100%"></a><br><b>네트워크</b><br><sub>호스트 → 브리지 → 컨테이너 → 게시된 포트 구성도</sub></td>
</tr>
<tr>
<td width="50%" valign="top"><a href="docs/screenshots/volumes.webp"><img src="docs/screenshots/volumes.webp" alt="볼륨 목록과 데이터 유지 실습" width="100%"></a><br><b>볼륨 · 저장소</b><br><sub>Named Volume과 Bind Mount 비교 실습, 백업 파일</sub></td>
<td width="50%" valign="top"><a href="docs/screenshots/monitoring.webp"><img src="docs/screenshots/monitoring.webp" alt="컨테이너별 CPU·메모리 모니터링" width="100%"></a><br><b>모니터링</b><br><sub>컨테이너별 CPU·메모리, Compose 프로젝트별 합계</sub></td>
</tr>
</table>

### 개발 · Compose와 Dockerfile

<a href="docs/screenshots/compose-studio.webp"><img src="docs/screenshots/compose-studio.webp" alt="Compose Studio. 3-Tier 템플릿의 compose.yaml 편집기와 front/back 네트워크 서비스 구성도" width="100%"></a>
<sub><b>Compose Studio</b> · 3-Tier 템플릿의 YAML과 서비스 구성도. 곡선 화살표는 <code>depends_on</code>, 테두리 색은 실제 상태입니다.</sub>

<table>
<tr>
<td width="50%" valign="top"><a href="docs/screenshots/dockerfile.webp"><img src="docs/screenshots/dockerfile.webp" alt="Dockerfile Studio의 편집기와 지시사항 설명" width="100%"></a><br><b>Dockerfile Studio</b><br><sub>편집기, 지시사항 설명, Build Checks, 레이어와 컨텍스트</sub></td>
<td width="50%" valign="top"><a href="docs/screenshots/build.webp"><img src="docs/screenshots/build.webp" alt="Build Center의 빌드 캐시 개념도" width="100%"></a><br><b>Build Center</b><br><sub>BuildKit 단계별 실행과 캐시가 깨지는 지점</sub></td>
</tr>
<tr>
<td width="50%" valign="top"><a href="docs/screenshots/templates.webp"><img src="docs/screenshots/templates.webp" alt="프로젝트 템플릿 15종" width="100%"></a><br><b>프로젝트 템플릿 15종</b><br><sub>정적 웹부터 Reverse Proxy, 3-Tier, 로컬 레지스트리까지</sub></td>
<td width="50%" valign="top"><a href="docs/screenshots/registry.webp"><img src="docs/screenshots/registry.webp" alt="레지스트리와 Docker Hub 화면" width="100%"></a><br><b>레지스트리 · Docker Hub</b><br><sub>태그 조회, 로컬 레지스트리 push/pull 실습</sub></td>
</tr>
</table>

### 학습 · 따라 하며 배우기

<table>
<tr>
<td width="50%" valign="top"><a href="docs/screenshots/easy-center.webp"><img src="docs/screenshots/easy-center.webp" alt="Easy Center 20단계 실습" width="100%"></a><br><b>Easy Center</b><br><sub>설치부터 3-Tier 배포까지 20단계 안내형 실습</sub></td>
<td width="50%" valign="top"><a href="docs/screenshots/learn.webp"><img src="docs/screenshots/learn.webp" alt="Learning Center 모듈 목록" width="100%"></a><br><b>Learning Center</b><br><sub>Docker 원리 39개 모듈, 학습 지도, 용어집</sub></td>
</tr>
<tr>
<td width="50%" valign="top"><a href="docs/screenshots/learn-module.webp"><img src="docs/screenshots/learn-module.webp" alt="Docker 아키텍처 학습 모듈의 단계별 개념도" width="100%"></a><br><b>학습 모듈</b><br><sub>단계별 개념도, 관련 실습과 공식 레퍼런스</sub></td>
<td width="50%" valign="top"><a href="docs/screenshots/architecture-concept.webp"><img src="docs/screenshots/architecture-concept.webp" alt="Docker 아키텍처 개념도" width="100%"></a><br><b>아키텍처</b><br><sub>CLI → dockerd → containerd → runc → 커널</sub></td>
</tr>
<tr>
<td width="50%" valign="top"><a href="docs/screenshots/install.webp"><img src="docs/screenshots/install.webp" alt="설치 센터의 사전 환경 점검" width="100%"></a><br><b>설치 센터</b><br><sub>사전 점검과 Docker 공식 APT 저장소 설치 단계</sub></td>
<td width="50%" valign="top"><a href="docs/screenshots/troubleshooting.webp"><img src="docs/screenshots/troubleshooting.webp" alt="docker.sock 권한 거부 트러블슈팅" width="100%"></a><br><b>트러블슈팅</b><br><sub>오류 메시지를 붙여 넣으면 원인 → 확인 명령 → 해결 방법</sub></td>
</tr>
<tr>
<td width="50%" valign="top"><a href="docs/screenshots/engine.webp"><img src="docs/screenshots/engine.webp" alt="Engine & 보안의 daemon.json 편집" width="100%"></a><br><b>Engine & 보안</b><br><sub><code>daemon.json</code> 검증·적용 순서, 보안 점검, 시스템 정리</sub></td>
<td width="50%" valign="top"><a href="docs/screenshots/history.webp"><img src="docs/screenshots/history.webp" alt="작업 기록 목록" width="100%"></a><br><b>작업 기록</b><br><sub>DAC가 실행한 작업과 실제 명령, 결과</sub></td>
</tr>
</table>

### 라이트 · 다크 · English

<a href="docs/screenshots/themes.webp"><img src="docs/screenshots/themes.webp" alt="Compose Studio를 라이트와 다크 테마로 나누어 보여 주는 화면" width="100%"></a>

<table>
<tr>
<td width="50%" valign="top"><a href="docs/screenshots/en-light.webp"><img src="docs/screenshots/en-light.webp" alt="English · Light Easy Center" width="100%"></a><br><b>English · Light</b><br><sub>Easy Center</sub></td>
<td width="50%" valign="top"><a href="docs/screenshots/en-dark.webp"><img src="docs/screenshots/en-dark.webp" alt="English · Dark Containers" width="100%"></a><br><b>English · Dark</b><br><sub>Containers</sub></td>
</tr>
<tr>
<td width="50%" valign="top"><a href="docs/screenshots/dashboard-dark.webp"><img src="docs/screenshots/dashboard-dark.webp" alt="한국어 · Dark 대시보드" width="100%"></a><br><b>한국어 · Dark</b><br><sub>대시보드</sub></td>
<td width="50%" valign="top"><a href="docs/screenshots/learn-dark.webp"><img src="docs/screenshots/learn-dark.webp" alt="한국어 · Dark 학습 모듈" width="100%"></a><br><b>한국어 · Dark</b><br><sub>학습 모듈</sub></td>
</tr>
</table>

테마는 기본적으로 OS 설정을 따르며 상단 막대에서 바꿀 수 있습니다.

## 빠른 시작

**필요한 것:** Ubuntu 22.04 또는 24.04 amd64, 일반 사용자 계정, `git`·`curl`·CA 인증서, 설치 때의 인터넷 연결

```bash
sudo apt update
sudo apt install -y git curl ca-certificates
git clone https://github.com/hacknyang-back/docker-administration-center.git
cd docker-administration-center
./install.sh
./run.sh
```

- `install.sh`는 Node.js 22.18 이상과 npm을 사용합니다. Node가 없거나 오래됐다면 사용자 홈에 nvm과 Node.js LTS를 설치하고, 의존성 설치와 웹 빌드를 진행합니다.
- **Docker가 없어도** 웹과 학습 콘텐츠는 열립니다. Docker는 DAC의 **설치 센터**에서 공식 APT 저장소 방식으로 설치할 수 있습니다. 관리 기능에는 Docker Engine·CLI와 소켓 접근 권한이, Compose와 빌드 기능에는 해당 CLI 플러그인이 필요합니다.
- 실행은 터미널의 전경 프로세스입니다. 종료는 실행 중인 터미널에서 `Ctrl+C`.

| 하고 싶은 일 | 명령 (저장소 폴더에서) |
| --- | --- |
| 실행 (브라우저 자동 열기) | `./run.sh` |
| 브라우저를 열지 않고 실행 | `./run.sh --no-browser` |
| 다른 포트로 실행 | `./run.sh --port 8012` |
| Docker 없이 데모로 둘러보기 | `npm run mock` → 출력된 `http://127.0.0.1:7481/?token=…` 주소 |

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
- 토큰이 포함된 주소와 토큰 파일은 Docker(= root)를 제어할 수 있는 열쇠입니다. 메신저·저장소·화면 공유에 노출하지 마세요. 이 README의 스크린샷에도 토큰이 포함된 주소는 나오지 않습니다.

### 내 PC 브라우저에서 접속하기

DAC는 `127.0.0.1`에만 열려 있으므로 VM 밖에서는 **SSH 포트 전달**로 접속합니다. 내 PC의 터미널에서 실행한 뒤, VM 터미널에 출력된 `http://127.0.0.1:8002/?token=…` 주소를 내 PC 브라우저에서 엽니다.

```bash
ssh -N -L 8002:127.0.0.1:8002 VM_USER@VM_IP
```

VM IP 확인부터 브라우저 접속까지의 과정은 [학생용 설치 가이드](docs/STUDENT_INSTALL_KO.md)에 있습니다.

## 안전한 구조

```text
브라우저 ── 토큰 쿠키 ──▶ DAC 서버 (일반 사용자 · 127.0.0.1:8002)
                          ├─ Host / Origin 검사 (DNS rebinding · CSRF 차단)
                          ├─ Action Registry: 작업 ID → CLI · Engine API · 위험도 · 권한
                          ├─ /var/run/docker.sock ──▶ Docker Engine (API 버전 협상)
                          └─ root 작업 ──▶ dac-helper (고정 작업 ID만) ← sudo 비밀번호 1회 사용
```

- **로컬 전용** 기본 바인딩은 `127.0.0.1`이며, 허용된 Host·Origin이 아닌 요청은 거부합니다.
- **고정된 작업만** 웹에서 임의의 호스트 셸이나 임의 root 명령을 실행하지 않습니다. 모든 상태 변경은 `packages/actions/registry.ts`에 등록된 작업으로만 실행됩니다.
- **비밀 정보 보호** sudo 비밀번호는 작업 인자에서 제거되고, 로그와 작업 기록은 저장 전에 마스킹합니다.
- **실습 자원 구분** DAC가 만든 실습 자원에는 `com.hacknyang.dac.managed=true` 라벨이 붙고, 실습 포트도 기본 `127.0.0.1:`로 게시합니다.
- **출처가 확인된 설명** 학습 설명의 공식 문서 링크는 검증된 `content/references.yaml`에서만 가져옵니다.

## 검증과 문서

- **사용 범위** 한 학생의 전용 VM에서 수업 실습용으로 사용합니다. `prune`, 강제 삭제, 실습 초기화, `down --volumes`, 볼륨 복원은 기존 데이터에 영향을 줄 수 있으니 대상과 엔진을 확인한 뒤 실행하세요. → [품질 검수와 알려진 제한](docs/KNOWN_ISSUES.md)
- **README 스크린샷** 앞의 [데모 화면 안내](#화면-둘러보기)처럼 Mock Docker Engine으로 촬영했습니다. 화면의 Docker 데이터는 기능 검증 결과가 아닙니다.
- **테스트**
  - `npm test`: 단위 테스트
  - `npm run typecheck`
  - `npm run e2e:mock`: 전 화면 레이아웃 감사
  - `npm run e2e:functional`: 실제 Engine 기능 감사
  - `node tests/e2e/security-check.ts`, `bash tests/e2e/helper-root-check.sh`, `scripts/security-scan.sh`: 보안 검사

  결과와 실측 범위는 [테스트 보고서](docs/TEST_REPORT.md)와 [기능 실증 감사](docs/verification/FUNCTIONAL_AUDIT.md)에 있습니다.

| 문서 | 내용 |
| --- | --- |
| [학생용 설치 가이드](docs/STUDENT_INSTALL_KO.md) | 설치, SSH 포트 전달, 토큰 인증과 재설정 |
| [아키텍처](docs/ARCHITECTURE.md) | 서버·웹·Action Registry·helper 구조 |
| [테스트 보고서](docs/TEST_REPORT.md) · [알려진 제한](docs/KNOWN_ISSUES.md) | 자동 테스트, 화면 감사, 남은 과제 |
| [기능 감사](docs/verification/FUNCTIONAL_AUDIT.md) · [수정](docs/verification/REMEDIATION_REPORT.md) · [회귀](docs/verification/REGRESSION_REPORT.md) | 실제 Engine 기능 102개 감사, 결함 36건 수정 기록 |
| [Security & Trust](docs/SECURITY_AND_TRUST.md) · [보안 검증 보고](docs/SECURITY_ASSURANCE_REPORT.md) | 10개 분야 보안 검사 결과, 수정·재검사, 받아들인 위험과 미검증 항목. 앱의 **기타 → 보안 검증** 화면과 같은 기록 |
| [교육 콘텐츠 검증](docs/CONTENT_VERIFICATION.md) · [레퍼런스 매핑](docs/REFERENCE_MAPPING.md) | 학습 콘텐츠와 공식 문서 대응 |
| [프로젝트 상태](PROJECT_STATUS.md) · [변경 이력](CHANGELOG.md) | 구현 현황과 버전 기록 |

<div align="center">
  <sub>Product design by HackNyang · Docker 및 Docker 로고는 Docker, Inc.의 상표입니다. HackNyang DAC는 Docker, Inc.와 제휴하지 않은 독립 교육용 프로젝트이며 DAC 로고(고양이 터미널)는 Docker 로고를 사용하지 않습니다.</sub>
</div>
