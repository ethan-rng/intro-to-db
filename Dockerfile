# Western International Case Competition: judging console
# One image: React frontend + Node API + (optional) embedded MySQL 8.4.
#
#   docker build --platform linux/amd64 -t wicc .
#   docker run -p 8080:8080 wicc                       # embedded MySQL, seeded on boot
#   docker run -p 8080:8080 -e DATABASE_URL=mysql://... wicc   # use an external MySQL
#
# Cloudflare Containers builds this file via cloudflare/wrangler.jsonc.

# ---- 1. Build the frontend -------------------------------------------------
FROM node:22-bookworm-slim AS frontend
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# ---- 2. Install backend dependencies --------------------------------------
FROM node:22-bookworm-slim AS backend
WORKDIR /app/backend
COPY backend/package.json backend/package-lock.json ./
# Dev deps are kept: the API runs through tsx and migrations use drizzle-kit.
RUN npm ci
COPY backend/ ./
RUN rm -f .env

# ---- 3. Runtime: official MySQL 8.4 image + Node --------------------------
FROM mysql:8.4
COPY --from=node:22-bookworm-slim /usr/local/bin/node /usr/local/bin/node
RUN ln -s /app/backend/node_modules/.bin/tsx /usr/local/bin/tsx

WORKDIR /app/backend
COPY --from=backend /app/backend ./
COPY --from=frontend /app/frontend/dist /app/public
COPY docker/my.cnf /etc/my.cnf.d/wicc.cnf
COPY docker/entrypoint.sh /usr/local/bin/wicc-entrypoint
RUN chmod +x /usr/local/bin/wicc-entrypoint

ENV NODE_ENV=production \
    API_PORT=8080 \
    STATIC_DIR=/app/public
EXPOSE 8080

ENTRYPOINT ["wicc-entrypoint"]
