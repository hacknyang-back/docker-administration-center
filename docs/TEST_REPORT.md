# 테스트 보고 (TEST_REPORT)

실행일: 2026-12-05 · DAC 0.1.0 · Ubuntu 22.04.5 (VMware), Node 26

> **중요:** 이 VM에는 아직 Docker가 설치되어 있지 않습니다. 아래 2·3절은 **가짜 Engine**(`tests/fixtures/fake-engine.ts`, Engine API 형식의 응답·스트림을 흉내 냄)에 대한 결과입니다. 실제 Docker 실측(4절)은 사용자 작업 #2·#3 이후 진행합니다.

## 1. 자동 테스트

| 종류 | 명령 | 결과 |
|---|---|---|
| 단위 테스트 (Vitest) | `npm test` | **10/10 통과** — Dockerfile lint, 빌드 로그 파서, Compose lint, 비밀 마스킹, line diff |
| 타입 검사 | `npm run typecheck` | 오류 0 |
| 웹 빌드 | `npm run build` | 성공 |
| 레퍼런스 | `npm run check-references` | 115 URL 실접속 OK, ID 무결성 OK |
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

## 4. 실제 Docker 실측 체크리스트 (대기 중)

Docker 설치 후 순서대로 진행:

1. 설치 센터: 사전 점검 → APT 설치 → hello-world → docker 그룹 → `sg docker` 재실행
2. 대시보드/아키텍처: 실제 Engine·API·Compose·Buildx 버전 표시
3. Easy Center 1→20단계 각각 "확인" 통과, 19단계 정리 후 실습 자원 0개
4. 템플릿 15종: 복사 → up → 동작 검증 통과 (2-Tier/3-Tier는 앱 간 실제 응답, 3-Tier 재시작 후 방문 수 유지)
5. Build Center: easy-app 두 번 빌드 → 두 번째 CACHED 증가, multi-stage 크기 감소
6. 로컬 레지스트리: push → catalog → 삭제 후 pull
7. Engine: daemon.json 로그 회전 적용 → 재시작 → `docker info` 반영 → 잘못된 값으로 적용 시 검증 실패·변경 없음
8. 시스템 정리: 미리보기 수치와 실제 회수량 비교
9. 제거(스냅샷 권장): 패키지 → 데이터 → 저장소

## 5. 보안 검토

| 항목 | 확인 |
|---|---|
| 바인딩 | 127.0.0.1 고정 (설정 화면에서도 호스트 변경 불가) |
| 인증 | 토큰 쿠키(HttpOnly, SameSite=Strict) 또는 Bearer, 토큰 파일 0600으로 생성 |
| DNS rebinding / CSRF | Host 허용 목록, 교차 Origin 거부 (421/403) |
| root 실행 | helper 고정 작업 ID만, 웹 호스트 셸 없음 |
| 비밀번호 | sudo `-S` stdin 1회, 작업 args에서 삭제, 로그 마스킹 |
| 사용자 입력 → CLI | 배열 인자로만 실행(셸 미경유). `--format` 실습은 고정 명령 4개 + 길이·형식 제한 |
| 실습 자원 정리 | 라벨 필터 한정 |

## 6. 재현 방법

```bash
npm test && npm run typecheck && npm run build
npm run mock &                    # 가짜 Engine + DAC(7481)
npm run e2e:mock -- --widths 1024,1280,1440,1920 --langs ko,en --out /tmp/dac-audit
```
