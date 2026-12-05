# Web + App + DB 3-Tier

front/back 네트워크 분리: web은 db에 닿을 수 없고, back은 internal이라 외부 통신도 막힙니다. 방문 수는 redis 볼륨에 저장됩니다.

## 실행

```bash
cd ~/dac-workspace/three-tier
cp -n .env.example .env   # 값 확인
docker compose up -d --build --wait
docker compose ps
```

## 해 볼 것

1. up --build --wait
2. 새로고침으로 방문 수 증가
3. restart 후에도 숫자 유지 (데이터 쓰기 → 재시작 → 읽기)
4. web 터미널에서 ping db → 실패 (격리)

## 정리

```bash
docker compose down          # 데이터(볼륨) 유지
docker compose down --volumes  # 데이터까지 삭제
```

이미지: `nginx:alpine`, `node:22-alpine`, `redis:7-alpine`

접속: http://127.0.0.1:8114
