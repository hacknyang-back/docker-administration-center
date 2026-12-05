---
id: docker-dns
area: network
title: Docker DNS (이름 기반 통신)
level: beginner
oneLiner: 사용자 정의 네트워크에서는 컨테이너 이름으로 서로를 찾을 수 있습니다
scenes:
- scene-bridge-dns
labs:
- easy-09-network
- easy-16-multi
related:
- network-drivers
- compose-model
refs:
- network-bridge
- compose-networking
verified:
  docs: '2026-12-05'
  runtime: null
---
## 왜 필요한가요?

컨테이너 IP는 재시작할 때마다 바뀔 수 있습니다. 이름으로 접속해야 안정적입니다.

## 핵심 원리

- 내장 DNS 서버: 127.0.0.11 (컨테이너의 /etc/resolv.conf)
- 기본 bridge에는 이름 해석이 없음
- Compose는 서비스 이름을 DNS 이름으로 등록
- --network-alias 로 별칭 추가

## 직접 해 보기

```bash
docker network create dac-net
docker run -d --name web --network dac-net nginx:alpine
docker run --rm --network dac-net busybox nslookup web
```

## 흔한 실수와 오해

- 기본 bridge에서 이름으로 접속 시도
