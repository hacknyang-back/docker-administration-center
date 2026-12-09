# Stage 1: 의존성 설치 (dev 의존성 포함 가능)
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json ./
# 의존성이 하나도 없으면 npm이 node_modules를 만들지 않아 아래 COPY --from=deps 가 실패합니다
RUN npm install --omit=dev && mkdir -p node_modules

# Stage 2: 실행 이미지 (필요한 것만)
FROM node:22-alpine AS runtime
ENV NODE_ENV=production
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY package.json ./
COPY src ./src
EXPOSE 3000
USER node
CMD ["node", "src/server.js"]
