# Western International Case Competition: Judging System

A MySQL database for running the Western International Case Competition's judging (accounts, teams, rounds, presentations, judge scores, penalties, sponsors, prizes and organizer shifts), with a JSON API and a web console on top.

| Folder | What's in it |
| --- | --- |
| [`backend/`](backend/) | MySQL schema (Drizzle), migrations, a 5,300-row seed, a Barker-notation ERD, the [managerial questions](backend/README.md#managerial-questions), and the JSON API (`src/server.ts`) |
| [`frontend/`](frontend/) | React + Vite console that reads and writes the database through the API |

**Database:** MySQL only (8.0.16+).

## Running it

```bash
# 1. Database (first time)
cd backend
npm install
cp .env.example .env          # point DATABASE_URL at your MySQL
npm run db:migrate && npm run db:seed

# 2. API: http://localhost:3001
npm run api

# 3. Frontend: http://localhost:5173 (in another terminal)
cd ../frontend
npm install
npm run dev
```

The Vite dev server forwards `/api/*` to the API on port 3001.

## Docker / Cloudflare Containers

The root `Dockerfile` packages everything into one image: the built frontend, the API (which also serves the frontend), and a MySQL 8.4 server.

```bash
docker build --platform linux/amd64 -t wicc .
docker run -p 8080:8080 wicc        # http://localhost:8080
```

With no `DATABASE_URL`, the container starts its own MySQL, then migrates and seeds it on boot. Container storage is ephemeral, so **the data resets every time the container restarts**. To keep data, point it at an external MySQL: `-e DATABASE_URL=mysql://...` (add `-e SEED=1` once to load the seed).

Deploy to Cloudflare (needs Docker running and a Workers Paid plan):

```bash
cd cloudflare
npm install
npx wrangler deploy                       # builds ../Dockerfile and pushes it
npx wrangler secret put DATABASE_URL      # optional: use an external MySQL
```

The Worker (`cloudflare/src/index.ts`) sends every request to one container instance, which sleeps after 2 hours idle.

`.github/workflows/deploy.yml` runs `wrangler deploy` on every push to `main`. It needs a `CLOUDFLARE_API_TOKEN` repository secret (Cloudflare's "Edit Cloudflare Workers" token template) and a `CLOUDFLARE_ACCOUNT_ID` repository variable.

## ERD

`.github/workflows/erd.yml` runs `npm run db:erd` on every push to `main` and commits `backend/schemas/erd-barker.{svg,png,md}` if they changed.

## The console

The console has a full-height sidebar, a breadcrumb top bar (each page shows the tables it reads from), and global search (press `/`) across teams, people and sponsors. Its pages map onto the schema:

| Page | Tables | What you can do |
| --- | --- | --- |
| Overview | all | Headline counts, latest-round leaderboard, score distribution, rounds, largest penalties |
| Presentations | `presentation`, `judge_assignment`, `penalty`, `round`, `room` | Filter by round/team; open one to see every judge's score, **submit pending scores**, and **add or remove penalties** |
| Teams | `team`, `competitor`, `user_account`, `school`, `prize` | Members with school and program, presentations, prizes won |
| Judges | `judge`, `user_account`, `sponsor`, `sponsor_tier` | Workload, pending scores, how each judge scores compared with their panels; score pending assignments |
| Sponsors & Prizes | `sponsor`, `sponsor_tier`, `prize` | Money raised per tier, judges supplied compared with seats promised, prizes and winners |
| Organizers & Shifts | `organizer`, `department`, `shift`, `room` | Hourly shift coverage, department sizes, hours scheduled per organizer |
| Reports | `backend/queries/*.sql` | The three managerial questions, run live, with their SQL |
