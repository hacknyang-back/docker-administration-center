FROM python:3.13-slim
WORKDIR /app
# 의존성 먼저 설치 → 소스만 바뀌면 이 레이어는 캐시 재사용
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY app.py .
EXPOSE 8000
USER nobody
CMD ["python", "app.py"]
