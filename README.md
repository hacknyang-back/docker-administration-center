# DAC — Docker Administration Center

**HackNyang** · Ubuntu VM에서 Docker를 설치하고, 실제로 운영하며, 원리를 시각적으로 배우는 웹 관리 센터.

- 설치 센터: 공식 APT 저장소 방식 설치·설치 후 작업·제거 (sudo 비밀번호는 한 번 쓰고 버림)
- 운영: 컨테이너·이미지·네트워크·볼륨·레지스트리, 컨테이너 터미널, 로그, 실시간 자원
- 개발: Dockerfile Studio(편집기·Build Checks·Visual Builder), Build Center(캐시 비교), Compose Studio(구성도·선언 vs 실행 비교)
- 교육: Easy Center 20단계, Learning Center 39개 모듈, 개념 애니메이션 15장면, 트러블슈팅 23항목, 프로젝트 템플릿 15종
- 운영·보안: daemon.json 편집(diff·검증·백업·복원), 보안 점검표, 방화벽 정보, Context, 시스템 정리 미리보기

모든 GUI 작업은 **대응 Docker CLI**와 **실제 Engine API 호출**을 함께 보여줍니다.

## 요구 환경

| 항목 | 값 |
|---|---|
| OS | Ubuntu 22.04 / 24.04 (amd64), VMware 등 VM 권장 |
| Node.js | 22.18 이상 (없으면 `install.sh`가 `~/.nvm`에 LTS 설치, sudo 불필요) |
| 브라우저 | 최신 Chrome / Firefox |
| Docker | 없어도 됨 — DAC 설치 센터에서 설치 |

## 설치와 실행

```bash
cd ~/docker-admin-center
./install.sh        # Node.js 확인/설치, npm ci, 웹 빌드, 바탕화면 실행 아이콘
./run.sh            # 서버 시작 + 브라우저 자동 열기 (http://127.0.0.1:7480/?token=…)
./run.sh --no-browser --port 7490
```

- 서버는 **127.0.0.1에만** 바인딩되고, 접속 토큰(쿠키)과 Host/Origin 검사를 통과해야 API를 쓸 수 있습니다.
- docker 그룹에 추가된 직후라면 `run.sh`가 `sg docker`로 자동 재실행합니다.
- 관리자 작업(설치, daemon.json 적용 등)은 확인 창에서 sudo 비밀번호를 받아 **그 작업 한 번만** 사용합니다. 매번 입력하기 싫다면 `sudo ./privileged/setup-helper.sh`.

## 데이터 위치

| 경로 | 내용 |
|---|---|
| `~/.local/share/dac/dac.db` | 작업 이력, 학습 진행, 설정 (SQLite) |
| `~/.local/share/dac/token` | 로컬 접속 토큰 |
| `~/dac-workspace/` | Dockerfile/Compose 실습 프로젝트, 템플릿 복사본, 볼륨 백업 |
| Docker 자원 | DAC가 만든 실습 자원은 라벨 `com.hacknyang.dac.managed=true` |

## 제거

```bash
# DAC가 만든 실습 컨테이너 정리: Engine & 보안 → 시스템 정리 → 실습 자원 정리
rm -rf ~/docker-admin-center ~/.local/share/dac ~/.local/share/applications/dac.desktop
rm -rf ~/dac-workspace   # 실습 파일까지 지우려면
```

Docker 자체 제거는 DAC 설치 센터 → 관리 → 제거에서 단계별로 합니다.

## 개발

```bash
npm run dev          # 서버(watch) + Vite
npm test             # 단위 테스트 (Vitest)
npm run typecheck
npm run check-references   # content/references.yaml 의 모든 URL 실제 확인
npm run mock         # Docker 없이: 가짜 Engine + DAC (127.0.0.1:7481)
npm run e2e:mock     # 전 화면 Playwright 감사 (넘침·글자 단위 줄바꿈·가로 스크롤·콘솔 오류)
```

문서: [CLAUDE.md](CLAUDE.md) · [PROJECT_STATUS.md](PROJECT_STATUS.md) · [CHANGELOG.md](CHANGELOG.md) · [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) · [docs/USER_ACTIONS.md](docs/USER_ACTIONS.md) · [docs/TEST_REPORT.md](docs/TEST_REPORT.md)

Docker 및 Docker 로고는 Docker, Inc.의 상표입니다. DAC는 Docker, Inc.와 무관한 교육용 프로젝트입니다.
