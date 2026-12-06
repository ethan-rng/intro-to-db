# Western International Case Competition: Judging System

A MySQL database for running the Western International Case Competition's judging (accounts, teams, rounds, presentations, judge scores, penalties, sponsors, prizes and organizer shifts), with a JSON API and a web console on top.

| Folder | What's in it |
| --- | --- |
| [`backend/`](backend/) | MySQL schema (Drizzle), migrations, a 5,300-row seed, a Barker-notation ERD, the [managerial questions](backend/README.md#managerial-questions), and the JSON API (routes in `src/api.ts`, Node host in `src/server.ts`) |
| [`frontend/`](frontend/) | React + Vite console that reads and writes the database through the API |
| [`cloudflare/`](cloudflare/) | Cloudflare Worker that serves the frontend and runs the API against the hosted MySQL |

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

## Deployment (Cloudflare Workers)

MySQL always runs on a separate hosted service. The app never runs its own database.

- **Frontend:** built by Vite and served as Worker static assets.
- **API:** `backend/src/api.ts` runs inside the Worker (`cloudflare/src/index.ts`) and reaches MySQL through Cloudflare Hyperdrive.
- **Free plan:** no containers, so no Workers Paid plan needed.

`.github/workflows/deploy.yml` runs on every push to `main`: it applies migrations to the hosted MySQL, creates/updates the `wicc-mysql` Hyperdrive config, builds the frontend and runs `wrangler deploy` (custom domain `ivey-db.ethan-rng-project.me`). Run it by hand from the Actions tab with **seed** ticked to wipe and re-seed the database.

It needs, under Settings → Secrets and variables → Actions:

| Name | Kind | Value |
| --- | --- | --- |
| `CLOUDFLARE_API_TOKEN` | secret | Token with Workers Scripts: Edit, Hyperdrive: Edit (account) and Workers Routes: Edit (zone `ethan-rng-project.me`) |
| `DATABASE_URL` | secret | `mysql://user:password@host:port/dbname` for the hosted MySQL |
| `CLOUDFLARE_ACCOUNT_ID` | variable | The personal Cloudflare account |

Run the Worker locally against any MySQL that has a password:

```bash
npm run build --prefix frontend
cd cloudflare && npm install
CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE="mysql://user:pass@127.0.0.1:3306/final_project" npx wrangler dev
```

There's also a `Dockerfile` (frontend + API, no database) for running it anywhere else: `docker run -p 8080:8080 -e DATABASE_URL=mysql://... wicc`.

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
