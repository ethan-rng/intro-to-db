#!/usr/bin/env bash
# Starts the judging console.
# - DATABASE_URL set:   use that MySQL (migrate it; seed only if SEED=1).
# - DATABASE_URL unset: start MySQL inside this container, migrate and seed it.
#   Container storage is ephemeral, so the data resets whenever it restarts.
set -euo pipefail
cd /app/backend

if [ -z "${DATABASE_URL:-}" ]; then
  DB_NAME=final_project
  DATADIR=/var/lib/mysql
  if [ ! -d "$DATADIR/mysql" ]; then
    echo "[wicc] Initialising embedded MySQL..."
    mysqld --initialize-insecure --user=mysql --datadir="$DATADIR"
  fi
  echo "[wicc] Starting embedded MySQL..."
  mysqld --user=mysql --datadir="$DATADIR" &
  for _ in $(seq 1 90); do
    mysqladmin --protocol=socket -uroot ping --silent 2>/dev/null && break
    sleep 1
  done
  # The app connects over TCP; MySQL is bound to 127.0.0.1 only.
  mysql --protocol=socket -uroot -e "
    CREATE DATABASE IF NOT EXISTS $DB_NAME;
    CREATE USER IF NOT EXISTS 'root'@'127.0.0.1' IDENTIFIED BY '';
    GRANT ALL PRIVILEGES ON *.* TO 'root'@'127.0.0.1' WITH GRANT OPTION;"
  export DATABASE_URL="mysql://root@127.0.0.1:3306/$DB_NAME"
  SEED="${SEED:-1}"
fi

echo "[wicc] Applying migrations..."
node node_modules/drizzle-kit/bin.cjs migrate

if [ "${SEED:-0}" = "1" ]; then
  echo "[wicc] Seeding..."
  tsx scripts/seed.ts
fi

echo "[wicc] Starting server on :${API_PORT}"
exec tsx src/server.ts
