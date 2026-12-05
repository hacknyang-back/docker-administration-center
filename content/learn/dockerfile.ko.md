---
id: dockerfile
area: build
title: Dockerfile
level: beginner
oneLiner: 이미지를 만드는 레시피 — 위에서부터 한 줄씩 실행되는 지시사항 목록
scenes:
- scene-layers
labs:
- easy-10-dockerfile
- easy-11-build
related:
- build-cache
- multi-stage
- build-checks
- pid1-signals
refs:
- dockerfile-reference
- dockerfile-best-practices
- build-context
verified:
  docs: '2026-12-05'
  runtime: null
---
## 왜 필요한가요?

같은 Dockerfile이면 누가 언제 빌드해도 같은 이미지를 얻습니다 (Infrastructure as Code).

## 핵심 원리

- FROM: 베이스 이미지 · WORKDIR: 작업 폴더
- COPY/ADD: 컨텍스트 → 이미지 · RUN: 빌드 중 명령 실행
- ENV/ARG: 환경 변수 / 빌드 인자
- EXPOSE: 문서화 · USER: 실행 사용자
- CMD/ENTRYPOINT: 시작 명령 (exec 형식 권장)
- HEALTHCHECK: 상태 검사
- 빌드 컨텍스트와 .dockerignore

## 직접 해 보기

```bash
docker build -t dac-app:1.0 .
docker build --check .
```

## 흔한 실수와 오해

- COPY . . 를 맨 앞에 둬서 캐시가 매번 깨짐
- 비밀번호를 ENV/ARG로 이미지에 남김 (build secrets 사용)
