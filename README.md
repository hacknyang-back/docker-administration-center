<div align="center">
  <img src="assets/brand/dac-logo.svg" width="112" alt="HackNyang DAC 로고">
  <h1>HackNyang DAC</h1>
  <p><strong>Docker Administration Center</strong></p>
  <p>Ubuntu VM에서 Docker를 운영하고, 실행 결과를 보며 Docker의 원리를 배우는 웹 콘솔</p>
  <p><code>v0.1.0</code> · Ubuntu · Docker Engine · 기본 포트 <code>8002</code></p>
  <p><a href="#빠른-시작">빠른 시작</a> · <a href="#주요-기능">주요 기능</a> · <a href="#교육-시스템">교육 시스템</a> · <a href="#검증과-문서">검증과 문서</a></p>
</div>

[![HackNyang DAC 다크 테마 대시보드. 엔진 버전, 리소스 수, CPU와 메모리 상태를 표시한다.](docs/screenshots/dashboard.webp)](docs/screenshots/dashboard.webp)

*실제 Docker Engine에 연결한 DAC 대시보드입니다. 화면 공개를 위해 VM 주소를 가렸습니다.*

DAC는 Docker 소켓에서 실제 리소스를 조회하고, 운영 작업에 대응하는 CLI 명령과 Engine API 경로를 보여줍니다. Compose와 Buildx는 설치된 Docker CLI 플러그인으로 실행합니다. 실습 단계에서 개념도를 본 뒤 같은 화면에서 자신의 VM 상태를 확인할 수 있습니다.

## 빠른 시작

Ubuntu 22.04 또는 24.04 amd64 일반 사용자 계정을 사용합니다. `git`, `curl`, CA 인증서와 인터넷 연결이 필요합니다. 설치 스크립트는 Node.js 22.18 이상과 npm을 사용하며, Node가 없거나 오래된 경우 사용자 홈에 nvm과 Node.js LTS를 설치합니다. Docker 없이도 웹과 학습 콘텐츠를 열 수 있습니다. Docker 관리 기능에는 Engine, CLI, 소켓 접근 권한이 필요하며 Compose와 빌드 기능에는 해당 플러그인이 필요합니다.

```bash
sudo apt update
sudo apt install -y git curl ca-certificates
git clone https://github.com/hacknyang-back/docker-administration-center.git
cd docker-administration-center
./install.sh
./run.sh
```

### 최초 로그인과 원격 접속

- **VM 안에서 접속:** 터미널에 출력되는 **관리자 접속 주소**를 브라우저에서 엽니다. 기본 주소는 `http://127.0.0.1:8002`입니다.
- **내 PC에서 접속:** VM IP를 확인한 뒤 SSH 포트 전달로 접속합니다. IP 확인부터 브라우저 로그인까지 [학생용 설치 가이드](docs/STUDENT_INSTALL_KO.md)에 있습니다.
- **관리자 인증:** DAC는 별도의 관리자 ID·비밀번호 대신 처음 실행할 때 무작위로 생성하는 로컬 접속 토큰을 사용합니다. 주소를 열면 브라우저에 세션 쿠키가 설정됩니다. sudo 비밀번호는 Docker 설치 등 VM의 관리자 작업에서 별도로 사용합니다.
- **토큰 변경 또는 분실:** 같은 VM 계정에서 `./run.sh --no-browser`의 출력 주소를 다시 확인할 수 있습니다. 토큰을 교체하려면 DAC를 종료하고 [토큰 재설정 절차](docs/STUDENT_INSTALL_KO.md#관리자-토큰-재설정)를 따릅니다.

DAC는 기본적으로 루프백에서만 수신합니다. 한 학생의 전용 VM에서 사용하고, 접속 주소나 토큰을 공유하지 마세요. 기본 포트는 8002, 디스크 경로는 저장소 디렉터리와 `~/dac-workspace`, DB와 토큰 기본 경로는 `~/.local/share/dac`입니다. 실행은 사용자 터미널의 전경 프로세스입니다.

## 주요 기능

| 화면 | DAC에서 할 수 있는 일 |
| --- | --- |
| 대시보드 · 모니터링 | 엔진·플러그인 버전, Docker 리소스 현황, 시스템 사용량, 이벤트를 확인합니다. |
| 컨테이너 | 실행·중지·재시작, 로그·터미널, 포트·마운트·리소스 설정을 다룹니다. |
| 이미지 · 레지스트리 | 이미지 조회·태그·pull, 레이어 이력과 매니페스트 탐색, 로컬 레지스트리 실습을 제공합니다. |
| 네트워크 · 볼륨 | 드라이버와 연결 관계를 확인합니다. 네트워크 실습, 볼륨 내용 보기, 백업·복원 기능을 제공합니다. |
| Dockerfile · Buildx | Dockerfile을 편집하고 Build Checks, 빌드 로그, 캐시를 살펴봅니다. |
| Compose Studio | YAML을 편집하고, 서비스·네트워크·볼륨 구성도와 설정 해시, 실행 상태를 확인합니다. |
| 설치 · Engine | Ubuntu Docker 설치 흐름, `daemon.json` 편집, 보안 점검표와 정리 화면을 제공합니다. |

| Compose Studio · 3-Tier 구성 | Architecture · 요청 흐름 |
| --- | --- |
| [![3-Tier 템플릿의 Compose YAML과 서비스 네트워크 구성도](docs/screenshots/compose.webp)](docs/screenshots/compose.webp) | [![컨테이너 실행이 Engine과 런타임을 거치는 과정을 표시하는 개념도](docs/screenshots/architecture.webp)](docs/screenshots/architecture.webp) |

## 교육 시스템

**Easy Center**는 설치, 컨테이너 실행, 저장소와 네트워크, Compose 배포를 20단계로 안내합니다. **Learning Center**는 Docker 원리 39개 모듈을 다루고, **프로젝트 템플릿**은 정적 웹부터 3-Tier까지 15개 구성을 제공합니다. 학습 화면은 개념도와 현재 엔진에서 조회한 상태를 배지로 구분합니다.

[![Docker 실습 미션과 진행 순서를 표시하는 Easy Center](docs/screenshots/easy.webp)](docs/screenshots/easy.webp)

## 검증과 문서

- **실제 엔진 확인:** Ubuntu 22.04.5, Docker Engine 29.10.1, Compose 5.8.1에서 웹 인증과 컨테이너·이미지·네트워크·볼륨·Compose 목록 조회를 확인했습니다.
- **설치 재현:** 기존 Ubuntu에서 빈 사용자·npm 캐시와 시스템 Node가 없는 PATH로 nvm·Node.js 설치, npm 의존성 설치, 웹 빌드를 확인했습니다. 타입 검사와 단위 테스트 10개를 통과했습니다. 새 VM의 OS 준비 및 Docker 신규 설치 실측은 남아 있습니다.
- **사용 범위:** 전용 VM의 수업 실습을 대상으로 합니다. `prune`, 강제 삭제, 실습 초기화, `down --volumes`, 볼륨 복원은 기존 데이터에 영향을 줄 수 있습니다. 수업에서 이 작업을 실행하기 전 대상과 엔진을 확인하세요. [품질 검수와 알려진 제한](docs/KNOWN_ISSUES.md)
- **문서:** [학생용 설치](docs/STUDENT_INSTALL_KO.md) · [아키텍처](docs/ARCHITECTURE.md) · [기존 테스트 보고서](docs/TEST_REPORT.md) · [교육 콘텐츠 검증](docs/CONTENT_VERIFICATION.md) · [변경 이력](CHANGELOG.md)

Docker 및 Docker 로고는 Docker, Inc.의 상표입니다. HackNyang DAC는 독립 교육용 프로젝트입니다.
