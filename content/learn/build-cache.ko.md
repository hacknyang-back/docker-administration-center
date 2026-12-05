---
id: build-cache
area: build
title: 빌드 캐시와 무효화
level: intermediate
oneLiner: 입력이 같은 단계는 다시 실행하지 않고 이전 결과를 재사용합니다
scenes:
- scene-build-cache
labs:
- easy-12-cache
related:
- dockerfile
- multi-stage
refs:
- build-cache
- cli-buildx-prune
verified:
  docs: '2026-12-05'
  runtime: null
---
## 왜 필요한가요?

빌드 시간을 수 분에서 수 초로 줄이는 핵심입니다.

## 핵심 원리

- 각 단계의 캐시 키: 명령 문자열 + 부모 레이어 (+ COPY 파일 내용)
- 한 단계가 바뀌면 이후 단계는 모두 다시 실행
- 자주 바뀌는 것(소스)을 뒤에, 덜 바뀌는 것(의존성)을 앞에
- RUN --mount=type=cache 로 패키지 캐시 재사용
- docker buildx du / prune 으로 캐시 관리

## 직접 해 보기

```bash
docker build -t a .   # 두 번 실행: CACHED 확인
docker buildx du
```

## 흔한 실수와 오해

- apt-get update 와 install 을 다른 RUN으로 나눠 오래된 목록 캐시 사용
