# 품질 검수와 알려진 제한

DAC 0.1.0은 학생마다 별도의 Ubuntu VM과 Docker 엔진을 갖는 구성을 대상으로 합니다. 공개 배포 작업은 설치와 실행 설정을 정리했습니다. 다음 제품 위험은 품질 검수 기록으로 유지합니다.

| 등급 | 확인한 문제와 조건 | 관련 구현 |
| --- | --- | --- |
| P0 | 하나의 토큰이 DAC의 Docker 관리 권한을 부여합니다. 사용자별 역할과 자원 소유권은 없습니다. 호스트 bind mount, 특권 컨테이너, 관리자 helper를 다루는 VM에는 신뢰할 수 있는 사용자만 접속해야 합니다. | [인증](../apps/server/main.ts), [작업 API](../apps/server/routes/api.ts), [helper](../privileged/setup-helper.sh) |
| P0 | Easy 초기화는 고정 리소스 이름을 사용합니다. 템플릿을 다른 폴더에 복사해도 같은 Compose 프로젝트나 볼륨을 가리킬 수 있습니다. 3-Tier 복제본 두 개가 같은 프로젝트와 볼륨을 해석하는 것을 확인했습니다. | [Easy 08](../content/easy/easy-08-volumes.yaml), [Easy 15](../content/easy/easy-15-compose.yaml), [3-Tier](../templates/three-tier/compose.yaml) |
| P1 | prune 미리보기는 추정값이며 실행은 엔진 범위로 요청될 수 있습니다. 실습 정리는 목록에 표시된 컨테이너 외에 네트워크와 익명 볼륨에도 영향을 줄 수 있습니다. | [미리보기](../apps/web/src/pages/Engine.tsx), [정리 처리](../apps/server/actions.ts) |
| P1 | Engine 스트림 안의 오류가 무시되어 pull/push가 성공으로 표시될 수 있습니다. 레지스트리 로그인 정보가 API push에 이어지지 않습니다. | [스트림 처리](../apps/server/adapters/docker.ts), [레지스트리 작업](../apps/server/actions.ts) |
| P1 | Engine 연결 실패가 리소스 부재로 처리될 수 있어 Easy 정리 완료가 잘못 표시됩니다. Unix 소켓이 아닌 Context로 바꾸면 CLI와 API가 서로 다른 엔진을 가리킬 수 있습니다. | [실습 검증](../apps/server/lib/verify.ts), [Context](../apps/server/adapters/docker.ts) |
| P2 | 작업 이력의 마스킹 범위가 제한적입니다. 파일 경로의 심볼릭 링크, HTTP 확인의 리디렉션, Docker 응답 스트림 중단 처리도 개선이 필요합니다. | [이력](../apps/server/lib/jobs.ts), [경로](../apps/server/actions.ts), [HTTP 검사](../apps/server/lib/verify.ts), [Engine 요청](../apps/server/adapters/docker.ts) |
| P3 | 아키텍처 개념도에서 CLI 경로와 DAC 직접 API 경로의 표기를 더 명확히 할 수 있습니다. 전체 정리 안내는 시스템 prune과 볼륨 prune 옵션의 범위를 구분해야 합니다. | [아키텍처 화면](../apps/web/src/pages/Architecture.tsx), [정리 화면](../apps/web/src/pages/Engine.tsx) |

운영 데이터가 있는 VM에서는 전역 정리, 초기화, 강제 삭제, 볼륨 복원, `down --volumes`, Docker 제거를 수업 절차에 포함하지 마세요. 실제 파괴적 작업은 이 검수에서 실행하지 않았습니다. 기존 [테스트 보고서](TEST_REPORT.md)의 전 화면 검증은 가짜 Engine 기반입니다. 실제 Engine 조회와 Compose 설정 검증 범위는 [README](../README.md#검증과-문서)에 기록했습니다.
