---
id: pid1-signals
area: operations
title: PID 1과 신호 처리
level: intermediate
oneLiner: 컨테이너의 첫 프로세스(PID 1)가 신호를 제대로 받아야 정상 종료됩니다
scenes: []
labs:
- easy-07-lifecycle
related:
- container-lifecycle
- dockerfile
refs:
- dockerfile-reference
- cli-container-run
verified:
  docs: '2026-12-05'
  runtime: null
---
## 왜 필요한가요?

docker stop 이 10초씩 걸리거나 데이터가 깨진다면 PID 1이 SIGTERM을 무시하는 것일 수 있습니다.

## 핵심 원리

- CMD ["node","app.js"] (exec 형식) → node가 PID 1
- CMD node app.js (shell 형식) → /bin/sh -c 가 PID 1, 신호가 앱에 전달되지 않음
- PID 1은 기본 신호 처리가 없어 명시적 핸들러 필요
- --init 은 작은 init(tini)을 PID 1로 넣어 신호 전달·좀비 회수

## 직접 해 보기

```bash
docker run -d --name s1 --init busybox sleep 1000
time docker stop s1
```

## 흔한 실수와 오해

- shell 형식 CMD로 graceful shutdown이 안 되는 것을 모름
