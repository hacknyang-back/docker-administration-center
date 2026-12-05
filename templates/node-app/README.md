# Node.js 애플리케이션

deps → runtime 2단계 빌드. .dockerignore 로 node_modules를 컨텍스트에서 뺍니다.

## 실행

```bash
cd ~/dac-workspace/node-app
docker compose up -d --build --wait
docker compose ps
```

## 해 볼 것

1. up --build 후 http://127.0.0.1:8105/api
2. Build Center에서 크기 확인
3. docker compose watch 후 src/server.js 수정

## 정리

```bash
docker compose down          # 데이터(볼륨) 유지
docker compose down --volumes  # 데이터까지 삭제
```

이미지: `node:22-alpine`

접속: http://127.0.0.1:8105
