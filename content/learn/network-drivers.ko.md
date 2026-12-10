---
id: network-drivers
area: network
title: 네트워크 드라이버
level: beginner
oneLiner: bridge, host, none, macvlan, ipvlan, overlay — 컨테이너를 어떤 네트워크에 붙일지 정합니다
scenes:
- scene-bridge-dns
labs:
- easy-09-network
related:
- docker-dns
- port-mapping
- network-isolation
refs:
- network-overview
- network-drivers
verified:
  docs: '2026-12-05'
  runtime: null
---
## 왜 필요한가요?

용도에 맞는 드라이버를 고르면 격리, 성능, 접근성을 조절할 수 있습니다.

## 핵심 원리

- bridge(기본): 호스트 안의 가상 스위치 + NAT
- 사용자 정의 bridge: 컨테이너 이름 자동 해석(내장 DNS), 더 나은 격리 (권장)
- host: 호스트 네트워크를 그대로 사용, 포트 게시 불필요
- none: 네트워크 없음
- macvlan/ipvlan: 물리 네트워크에 직접 IP (VMware는 promiscuous 설정 필요할 수 있음)
- overlay: Swarm 다중 호스트 (DAC 범위 밖)

## 직접 해 보기

```bash
docker network ls
docker network create dac-net
docker network inspect dac-net
```

## 흔한 실수와 오해

- 모든 것을 기본 bridge에 두고 IP로 통신
