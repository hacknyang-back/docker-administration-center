# Nginx 정적 웹사이트

호스트의 site/ 폴더를 nginx 컨테이너에 읽기 전용(bind mount)으로 연결합니다.

## 실행

```bash
cd ~/dac-workspace/nginx-static
docker compose up -d --wait
docker compose ps
```

## 해 볼 것

1. up 후 http://127.0.0.1:8101 접속
2. site/index.html 수정 → 새로고침
3. :ro 때문에 컨테이너 안에서는 수정할 수 없음

## 정리

```bash
docker compose down          # 데이터(볼륨) 유지
docker compose down --volumes  # 데이터까지 삭제
```

이미지: `nginx:alpine`

접속: http://127.0.0.1:8101
