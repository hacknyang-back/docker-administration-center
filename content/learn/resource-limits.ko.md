---
id: resource-limits
area: operations
title: 자원 제한 (메모리·CPU)
level: intermediate
oneLiner: cgroups로 컨테이너가 쓸 수 있는 메모리, CPU, 프로세스 수를 제한합니다
scenes: []
labs:
- easy-18-troubleshoot
related:
- namespaces
- exit-codes
refs:
- cli-container-run
- cli-container-update
verified:
  docs: '2026-12-05'
  runtime: null
---
## 왜 필요한가요?

한 컨테이너가 VM 전체 메모리를 먹어 다른 서비스까지 죽는 일을 막습니다.

## 핵심 원리

- --memory 256m: 초과 시 OOM Killer → Exit 137, OOMKilled=true
- --cpus 0.5: CPU 시간 절반 (100% = 코어 1개)
- --pids-limit: fork 폭탄 방지
- docker update 로 실행 중 변경 가능
- Compose: deploy.resources.limits

## 직접 해 보기

```bash
docker run -d --name lim --memory 64m --cpus 0.5 nginx:alpine
docker stats --no-stream lim
```

## 흔한 실수와 오해

- 제한 없이 운영 → 노드 전체 장애
- Exit 137을 앱 버그로 오해
