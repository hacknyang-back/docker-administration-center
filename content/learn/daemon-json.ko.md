---
id: daemon-json
area: security
title: daemon.json 설정
level: intermediate
oneLiner: dockerd의 전역 설정 파일 — 로깅, 레지스트리, 네트워크 기본값 등을 정합니다
scenes: []
labs: []
related:
- docker-daemon
- logging
refs:
- daemon-config
- dockerd
verified:
  docs: '2026-12-05'
  runtime: null
---
## 왜 필요한가요?

한 번의 오타로 데몬이 시작되지 않을 수 있어 검증·백업·롤백 습관이 필요합니다.

## 핵심 원리

- 위치: /etc/docker/daemon.json (없으면 기본값)
- 예: log-driver, log-opts, registry-mirrors, insecure-registries, default-address-pools, live-restore
- 적용: sudo systemctl restart docker (일부는 reload)
- 검증: sudo dockerd --validate --config-file …
- DAC는 검증 → 백업 → 적용 → 실패 시 자동 롤백

## 직접 해 보기

```bash
sudo dockerd --validate --config-file /etc/docker/daemon.json
cat /etc/docker/daemon.json
```

## 흔한 실수와 오해

- systemd 플래그와 중복 지정
- JSON 끝 쉼표
