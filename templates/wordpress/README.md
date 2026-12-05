# WordPress

WordPress가 서비스 이름 db로 MariaDB에 접속합니다. 두 볼륨에 사이트와 DB가 저장됩니다.

## 실행

```bash
cd ~/dac-workspace/wordpress
cp -n .env.example .env   # 값 확인
docker compose up -d --wait
docker compose ps
```

## 해 볼 것

1. up --wait
2. http://127.0.0.1:8111 → 설치 화면
3. WORDPRESS_DB_HOST: db 가 왜 동작하는지 (Compose DNS)

## 정리

```bash
docker compose down          # 데이터(볼륨) 유지
docker compose down --volumes  # 데이터까지 삭제
```

이미지: `wordpress:6`, `mariadb:11`

접속: http://127.0.0.1:8111
