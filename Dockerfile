# Western International Case Competition: judging console (frontend + API).
# MySQL is NOT in this image. It always runs as a separate service; pass its URL:
#
#   docker build -t wicc .
#   docker run -p 8080:8080 -e DATABASE_URL=mysql://user:pass@host:3306/final_project wicc
#
# (Production runs on Cloudflare Workers instead; see cloudflare/.)

FROM node:22-bookworm-slim AS frontend
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM node:22-bookworm-slim
WORKDIR /app/backend
COPY backend/package.json backend/package-lock.json ./
RUN npm ci
COPY backend/ ./
RUN rm -f .env
COPY --from=frontend /app/frontend/dist /app/public
ENV NODE_ENV=production API_PORT=8080 STATIC_DIR=/app/public
EXPOSE 8080
CMD ["node", "--import", "tsx", "src/server.ts"]
