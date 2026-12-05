# Web + App 2-Tier

web(nginx)이 app(Node.js)에 요청을 넘깁니다. docker compose up --scale app=3 으로 늘려 hostname이 바뀌는지 보세요.

## 실행

```bash
cd ~/dac-workspace/two-tier
docker compose up -d --wait
docker compose ps
```

## 해 볼 것

1. up
2. http://127.0.0.1:8113
3. docker compose up -d --scale app=3 후 여러 번 새로고침

## 정리

```bash
docker compose down          # 데이터(볼륨) 유지
docker compose down --volumes  # 데이터까지 삭제
```

이미지: `nginx:alpine`, `node:22-alpine`

접속: http://127.0.0.1:8113
