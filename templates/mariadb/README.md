# MariaDB

비밀번호를 환경 변수가 아니라 secrets 파일(/run/secrets/…)로 전달하고, 데이터는 볼륨에 둡니다.

## 실행

```bash
cd ~/dac-workspace/mariadb
(umask 077; set -o noclobber; openssl rand -hex 24 > db_root_password.txt)
docker compose up -d --wait
docker compose ps
```

첫 실행에만 비밀 파일을 생성합니다. 파일이 이미 있으면 기존 비밀번호를 유지하고 다음 명령으로 넘어갑니다. 이 파일은 Git에 커밋하지 않습니다.

## 해 볼 것

1. up --wait
2. 컨테이너 터미널: mariadb -uroot -p"$(cat /run/secrets/db_root_password)"
3. down 후 다시 up → 데이터 유지, down --volumes → 초기화

## 정리

```bash
docker compose down          # 데이터(볼륨) 유지
docker compose down --volumes  # 데이터까지 삭제
```

이미지: `mariadb:11`
