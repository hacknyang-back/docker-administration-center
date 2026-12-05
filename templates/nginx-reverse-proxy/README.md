# Nginx Reverse Proxy

하나의 포트(8112)로 들어온 요청을 경로에 따라 서비스 이름(a, b)으로 전달합니다. 백엔드는 호스트에 포트를 열지 않습니다.

## 실행

```bash
cd ~/dac-workspace/nginx-reverse-proxy
docker compose up -d --wait
docker compose ps
```

## 해 볼 것

1. up
2. http://127.0.0.1:8112/a/ 와 /b/
3. 백엔드 a, b는 외부에서 직접 접속할 수 없음 확인

## 정리

```bash
docker compose down          # 데이터(볼륨) 유지
docker compose down --volumes  # 데이터까지 삭제
```

이미지: `nginx:alpine`, `busybox:stable`

접속: http://127.0.0.1:8112
