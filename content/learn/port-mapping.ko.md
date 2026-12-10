---
id: port-mapping
area: network
title: 포트 매핑
level: beginner
oneLiner: 호스트의 문을 열어 컨테이너 안 서비스에 연결하는 방법
scenes:
- scene-port-publishing
labs:
- easy-05-port-mapping
related:
- firewall
- network-drivers
refs:
- network-port-publishing
- cli-container-run
verified:
  docs: '2026-12-05'
  runtime: null
---
## 왜 필요한가요?

컨테이너는 사설 IP(172.17.x.x)를 가지므로, 밖에서 접속하려면 호스트 포트를 컨테이너 포트로 연결해야 합니다.

## 핵심 원리

- -p 127.0.0.1:8080:80 → 이 VM에서만 접속 (권장)
- -p 8080:80 → 0.0.0.0, 모든 인터페이스 (ufw 우회 주의)
- EXPOSE는 문서화 — 실제로 열지 않음
- -P: EXPOSE된 포트를 임의 호스트 포트로 게시
- 기본 설정(iptables 방화벽 백엔드, userland-proxy 사용)에서는 외부 연결은 iptables NAT(DNAT) 규칙이, 이 호스트의 loopback 연결은 docker-proxy가 처리. nftables 백엔드·userland-proxy=false·rootless·Docker Desktop에서는 경로가 다름

## 직접 해 보기

```bash
docker run -d --name w -p 127.0.0.1:8080:80 nginx:alpine
docker port w
curl -I http://127.0.0.1:8080
```

## 흔한 실수와 오해

- EXPOSE만 쓰고 접속이 안 된다고 고민
- 호스트 IP 없이 게시해 외부에 노출
