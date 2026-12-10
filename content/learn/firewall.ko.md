---
id: firewall
area: network
title: Docker와 방화벽 (ufw)
level: intermediate
oneLiner: Docker는 iptables에 직접 규칙을 넣기 때문에 ufw 규칙보다 먼저 적용됩니다
scenes:
- scene-firewall
labs:
- easy-05-port-mapping
related:
- port-mapping
refs:
- network-packet-filtering
verified:
  docs: '2026-12-05'
  runtime: null
---
## 왜 필요한가요?

"ufw로 막았는데 접속된다"는 실제로 흔한 보안 사고입니다.

## 핵심 원리

- (기본 iptables 백엔드 기준) 게시된 포트는 nat 테이블 DOCKER 체인에서 DNAT → FORWARD 경로
- ufw는 주로 INPUT 체인을 다룸 → 우회
- 대책 1: 127.0.0.1 바인딩
- 대책 2: DOCKER-USER 체인에 규칙 추가
- Engine 29는 nftables 백엔드도 지원(실험적 여부는 릴리스 노트 확인)

## 직접 해 보기

```bash
sudo iptables -t nat -L DOCKER -n
sudo iptables -L DOCKER-USER -n
sudo ufw status verbose
```

## 흔한 실수와 오해

- iptables=false 로 꺼 버려 컨테이너 네트워크 전체가 망가짐
