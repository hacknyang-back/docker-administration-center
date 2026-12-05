# Changelog

형식: [Keep a Changelog](https://keepachangelog.com/ko/1.1.0/) · 버전: SemVer

## [0.1.0] - 2026-12-05

첫 기능 완성 버전 (M0–M7). 실제 Docker 설치 환경 실측은 사용자 작업 대기 중 — `docs/USER_ACTIONS.md` #2·#3.

### Added
- **M0 기반**: Fastify 서버(127.0.0.1, 토큰 쿠키, Host/Origin 검사), Engine API 어댑터(Unix socket, 버전 협상), Action Registry, Job Runner(SQLite, 로그 스트림, 취소), Privileged Helper(고정 작업 ID), 브랜드 토큰·로고, 한/영 i18n, 라이트/다크 테마, `install.sh`·`run.sh`
- **M1 설치 센터**: 사전 점검, 공식 APT 저장소 설치 작업(단계별 진행), 설치 후 작업(docker 그룹, `sg docker` 재실행), 서비스 관리, 단계별 제거
- **M2 운영**: 컨테이너(실행 대화상자·CLI 붙여넣기 파싱·Compose 변환, 로그, exec 터미널, stats, 파일 변경, top), 이미지(레이어·히스토리·매니페스트, pull 진행), 네트워크(구성도, 연결 테스트), 볼륨(탐색, 백업/복원, 영속성 실습)
- **M3 개발 도구**: Dockerfile Studio(CodeMirror, 17개 Build Checks 로컬 검사, Visual Builder, 빌드 컨텍스트 미리보기), Build Center(단계·CACHED 분석, 빌드 비교, 캐시·builder)
- **M4 Compose**: Compose Studio(편집·검증·up/down 옵션, 구성도, 선언 vs 실행·config-hash 비교, 주석 보존 서비스 추가), 프로젝트 템플릿 15종(복사, 포트 충돌 안내, 동작 검증)
- **M5 교육**: Easy Center 20단계(자동 준비·검증·초기화·퀴즈·직접 입력 모드), Learning Center 39모듈·학습 지도·용어집, 개념 애니메이션 15장면, 트러블슈팅 23항목(오류 메시지 매칭), Architecture(개념/실제/흐름)
- **M6 운영·보안**: Engine & 보안(daemon.json diff·검증·백업·적용·복원, 로깅, 컨테이너 보안 점검표, 방화벽 정보, Context, 정리 미리보기·실습 자원만 정리), Monitoring(컨테이너·Compose 프로젝트 자원, 이벤트 타임라인, 디스크), Registry(Hub 태그·로컬 레지스트리·로그인), Terminal(컨테이너 셸, 다중 로그, CLI 가이드, `--format`/`--filter` 실습), History
- **검증 도구**: 가짜 Engine(`tests/fixtures/fake-engine.ts`, `npm run mock`), 전 화면 감사(`tests/e2e/audit.ts`), 레퍼런스 URL 검사, 단위 테스트

### Security
- 작업 로그 비밀 마스킹이 JSON 키 형태(`"token":"…"`)도 처리
- 토큰 파일을 처음부터 0600으로 생성
