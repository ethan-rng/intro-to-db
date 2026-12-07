# Western International Case Competition: Judging System

A MySQL database for running the Western International Case Competition's judging (accounts, teams, rounds, presentations, judge scores, penalties, sponsors, prizes and organizer shifts), with a JSON API and a web console on top.

| Folder | What's in it |
| --- | --- |
| [`backend/`](backend/) | MySQL schema (Drizzle), migrations, a 5,400-row seed, a Barker-notation ERD, the [managerial questions](backend/README.md#managerial-questions), and the JSON API (routes in `src/api.ts`, Node host in `src/server.ts`) |
| [`frontend/`](frontend/) | React + Vite console that reads and writes the database through the API |
| [`cloudflare/`](cloudflare/) | Cloudflare Worker that serves the frontend and runs the API against the hosted MySQL |

**Database:** MySQL only (8.0.16+).

## Running it

Everything runs from this folder with `npm run <script>`:

```bash
npm run setup        # install all packages; creates backend/.env (set DATABASE_URL to your MySQL)
npm run db:reset     # create the tables and load the seed data (first time, or to wipe and reload)
npm run dev          # API on :3001 + website on http://localhost:5173, in one terminal
```

| Script | What it does |
| --- | --- |
| `setup` | Install root, backend, frontend and Worker packages; create `backend/.env` if missing |
| `dev` | Run the API and the website together (Ctrl+C stops both) |
| `dev:api` / `dev:web` | Run just one of them |
| `dev:worker` | Build the frontend and run the Cloudflare Worker locally (see [Deployment](#deployment-cloudflare-workers)) |
| `build` | Build the frontend into `frontend/dist` |
| `typecheck` | Type-check the backend, frontend and Worker |
| `db:start` | Start a local MySQL in Docker (`backend/start-database.sh`) |
| `db:migrate` | Apply migrations in `backend/drizzle/` |
| `db:seed` | Wipe and re-insert the seed data |
| `db:reset` | `db:migrate` then `db:seed` |
| `db:generate` | Create a migration after changing `backend/src/db/schema.ts` |
| `db:studio` | Open Drizzle Studio |
| `db:export` | Write `schemas/schema.sql` and `schemas/seed.sql` (plain SQL; `seed.sql` is in UTC and loads in any time zone) |
| `db:erd` | Redraw the ERD in `backend/schemas/` |
| `docker:build` / `docker:run` | Build the app image, then run it on http://localhost:8080 against `DATABASE_URL` from `backend/.env` (`localhost` is swapped for `host.docker.internal` so the container can reach a MySQL on your machine; Ctrl+C stops it) |
| `clean` | Delete every `node_modules`, `frontend/dist` and `.wrangler` |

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
CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE="mysql://user:pass@127.0.0.1:3306/final_project" npm run dev:worker
```

There's also a `Dockerfile` (frontend + API, no database) for running it anywhere else: `npm run docker:build && npm run docker:run`.

## Database design

Everyone who signs in has a `user_account` row, and each role (competitor, organizer, judge, sponsor) is a subtype keyed by that same `account_id`. A sponsor's account is the company's contact person; a judge's `sponsor_id` points at the sponsor's account, or is null for independent judges. See [backend/README.md](backend/README.md#schema).

The website's **Database** page (`#/database`, linked from the home page and the console sidebar) has three tabs:

- **ERD:** the Barker-notation diagram (`backend/schemas/erd-barker.svg`).
- **schema.sql:** the CREATE TABLE statements (`backend/schemas/schema.sql`).
- **seed.sql:** the seed data as INSERT statements, one table at a time (`backend/schemas/seed.sql`).

Each tab can be downloaded. `.github/workflows/erd.yml` runs `npm run db:erd` on every push to `main` and commits `backend/schemas/erd-barker.{svg,png,md}` if they changed. Run `npm run db:export` after changing the schema or seeds to refresh the two SQL files.

## Case file

`.github/workflows/case-sync.yml` keeps `frontend/public/assets/case.pdf` up to date. It runs every day until **December 25, 2026**, on every push to `main`, and on demand from the Actions tab (manual runs ignore the end date). Each run downloads the case from the `CASE_URL` repository variable and compares its **text and page count** with the committed file (exports embed a fresh timestamp, so bytes alone would always differ). It commits only if the content changed, and that commit triggers the Cloudflare deploy. The logic lives in `.github/scripts/case-sync.sh`.

`CASE_URL` can be a Google Docs, Slides or Sheets link, a Google Drive file link, or a direct link to a PDF. Google links must be shared as **Anyone with the link: Viewer**.

```bash
gh variable set CASE_URL --body "https://docs.google.com/document/d/<id>/edit"
```

Changes that don't touch the text (for example, swapping an image) aren't detected; run the workflow by hand after those.

## The console

The root page (`#/`) is a sign-in screen: choose a role (organizer, judge, sponsor or competitor), then click a person to sign in as them. There are no passwords. It also shows the live row count, a prominent link to the **Database** page (ERD, `schema.sql` and `seed.sql`), and buttons for the managerial questions and the case document (`frontend/public/assets/case.pdf`, currently a placeholder; replace the file to update it). The console has a full-height sidebar, a breadcrumb top bar (each page shows the tables it reads from), and global search (press `/`) across teams, people and sponsors. Its pages map onto the schema:

| Page | Tables | What you can do |
| --- | --- | --- |
| Overview | all | Headline counts, latest-round leaderboard, score distribution, rounds, largest penalties |
| Presentations | `presentation`, `judge_assignment`, `penalty`, `round`, `room` | Filter by round/team; open one to see every judge's score, **submit pending scores**, and **add or remove penalties** |
| Teams | `team`, `competitor`, `user_account`, `school`, `prize` | Members with school and program, presentations, prizes won |
| Judges | `judge`, `user_account`, `sponsor`, `sponsor_tier` | Workload, pending scores, how each judge scores compared with their panels; score pending assignments |
| Sponsors & Prizes | `sponsor`, `user_account`, `sponsor_tier`, `prize` | Money raised per tier, judges supplied compared with seats promised, prizes and winners |
| Organizers & Shifts | `organizer`, `department`, `shift`, `room` | Hourly shift coverage, department sizes, hours scheduled per organizer |
| Reports | `backend/queries/*.sql` | The three managerial questions, run live, with their SQL |
| Database | `backend/schemas/` | ERD, `schema.sql` and `seed.sql` in tabs (also public at `#/database`, no sign-in needed) |
