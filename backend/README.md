# Backend: database

Drizzle ORM + **MySQL** (8.0.16 or newer, needed for CHECK constraints; developed on MySQL 9.6). The project is MySQL-only. Don't run it against MariaDB.

## Setup

```bash
cd backend
npm install
cp .env.example .env     # set DATABASE_URL
```

You need a MySQL server, from either of these:

- **Homebrew:** `brew install mysql && brew services start mysql`, then `mysql -uroot -e "CREATE DATABASE final_project"`. Use `DATABASE_URL="mysql://root@localhost:3306/final_project"`.
- **Docker:** `./start-database.sh` starts a `mysql:8.4` container that matches the default URL in `.env.example`.

Then create the tables and load the data:

```bash
npm run db:migrate       # apply drizzle/ migrations
npm run db:seed          # load ~5,300 rows
```

All timestamps are stored in UTC. The connection pool (`src/db/index.ts`) sets each session's `time_zone` to `+00:00`, so the server's local time zone (and its daylight-saving gaps) doesn't affect them.

## API

`npm run api` starts a JSON API on <http://localhost:3001> (`src/server.ts`, built on `node:http` with no extra dependencies). Every endpoint is a parameterized SQL query; the frontend uses it through Vite's `/api` proxy.

| Method | Path | Returns / does |
| --- | --- | --- |
| GET | `/api/overview` | Counts, rounds, latest-round leaderboard, score distribution, largest penalties |
| GET | `/api/rounds`, `/api/rooms` | Lookup lists |
| GET | `/api/presentations?round=&q=` | Presentations with average, penalty and net score |
| GET | `/api/presentations/:id` | One presentation with its judge assignments and penalties |
| POST | `/api/presentations/:id/penalties` | Add a penalty `{reason, points}` |
| DELETE | `/api/penalties/:id` | Remove a penalty |
| POST | `/api/assignments/:id/score` | Submit a judge's score `{score: 0-100, comment?}` |
| GET | `/api/teams?q=`, `/api/teams/:id` | Teams; one team's members, presentations and prizes |
| GET | `/api/judges?q=`, `/api/judges/:id` | Judges with workload and how they score compared with their panels; one judge's assignments |
| GET | `/api/sponsors` | Tiers, sponsors, prizes |
| GET | `/api/organizers` | Departments, organizers, hourly shift coverage, shifts |
| GET | `/api/reports` | Runs `queries/*.sql` and returns each query's SQL and rows |
| GET | `/api/rows` | Exact row count of every table, and the total (shown on the sign-in page) |
| GET | `/api/search?q=` | Teams, people (with role) and sponsors matching the search |
| GET | `/api/portal/directory` | Organizers, judges, sponsors and competitors for the sign-in page |
| GET | `/api/portal/judges/:id` | Judge view: that judge's assignments, with the other judges' average per presentation |
| GET | `/api/portal/sponsors/:id` | Sponsor view: tier and next tier, their judges, prizes, and teams their judges rated highest |
| GET | `/api/portal/competitors/:id` | Competitor view (read-only): team, rank per round (RANK() window) with round average/top, nearby teams, score histogram, anonymous feedback and panel, organizers on shift in their room, prizes won and open, sponsor booths, school, schedule |

## Scripts

| Script | What it does |
| --- | --- |
| `npm run db:start` | Start the local Docker MySQL (`./start-database.sh`) |
| `npm run db:push` | Sync `src/db/schema.ts` to the database |
| `npm run db:generate` / `db:migrate` | Create / apply migration files in `drizzle/` |
| `npm run db:seed` | Wipe and re-insert all data from `seeds/` |
| `npm run db:setup` | `db:push` then `db:seed` |
| `npm run db:export` | Write `schemas/schema.sql` + `schemas/seed.sql` from the Drizzle code (no DB needed) |
| `npm run db:erd` | Draw a Barker-notation ERD from `schema.ts` into `schemas/erd-barker.{svg,png,md}` |
| `npm run api` | Start the JSON API on port 3001 (restarts on file changes) |
| `npm run db:studio` | Open Drizzle Studio |

## Layout

```
src/env.ts          loads + validates .env
src/db/schema.ts    tables and relations
src/db/index.ts     `db` client (mysql2 pool)
src/api.ts          JSON API routes (shared by Node and the Worker)
src/server.ts       Node host for the API
seeds/<table>.ts    seed rows, one file per table
seeds/index.ts      insert order (parents before children)
scripts/seed.ts     seeding runner
scripts/export-sql.ts  Drizzle -> plain SQL files
schemas/            generated .sql, ERD (load with `mysql db < schemas/schema.sql`)
queries/            the managerial-question queries below (`mysql final_project < queries/q1.sql`)
```

Adding a table: define it in `schema.ts`, add `seeds/<table>.ts`, register it in `seeds/index.ts`, then `npm run db:push && npm run db:seed && npm run db:export`.

## Managerial Questions

The three questions below are ones event leadership would actually ask. Each answer is a SQL query (also saved in `queries/`) run on MySQL 9.6 against the seeded database (`npm run db:seed`). The results come from that seed data, so they are realistic but made up.

### Q1. Which teams should advance from the preliminary round?

The judging committee needs a fair, defensible shortlist of preliminary-round teams to invite to the final. Ranking teams by their raw judge scores is not enough, because organizers hand out penalties (running over time, submitting the deck after the deadline and so on) that are supposed to count against a team. Leadership wants to see each team's average judge score next to its total penalty points, and to rank teams by the result, so the top of the list can be announced as finalists.

```sql
SELECT t.team_name,
       ROUND(AVG(ja.score), 1)                           AS avg_score,
       COUNT(ja.score)                                   AS scores_in,
       COALESCE(pen.points, 0)                           AS penalty_pts,
       ROUND(AVG(ja.score) - COALESCE(pen.points, 0), 1) AS net_score
FROM presentation p
JOIN team t              ON t.team_id = p.team_id
JOIN round r             ON r.round_id = p.round_id
JOIN judge_assignment ja ON ja.presentation_id = p.presentation_id
LEFT JOIN (SELECT presentation_id, SUM(points_deducted) AS points
           FROM penalty GROUP BY presentation_id) pen
       ON pen.presentation_id = p.presentation_id
WHERE r.round_number = 1
GROUP BY p.presentation_id, t.team_name, pen.points
ORDER BY net_score DESC
LIMIT 10;
```

| team_name | avg_score | scores_in | penalty_pts | net_score |
| --- | --- | --- | --- | --- |
| Agile Assets | 99.3 | 3 | 0 | 99.3 |
| Blue-Chip Hedgehogs | 96.3 | 4 | 0 | 96.3 |
| Burn Rate Bandits | 96.0 | 3 | 0 | 96.0 |
| Quarterly Moguls | 94.5 | 4 | 0 | 94.5 |
| The Overtime Billers | 94.5 | 4 | 0 | 94.5 |
| Porter's Five Forces | 94.3 | 4 | 0 | 94.3 |
| Angel Margins | 94.3 | 4 | 0 | 94.3 |
| Venture Magnates | 93.8 | 4 | 0 | 93.8 |
| The Low-Hanging Fruit | 93.3 | 4 | 0 | 93.3 |
| Offshore Execs | 93.0 | 4 | 0 | 93.0 |

The query starts from each preliminary presentation and joins in the team name, the round (filtered to round 1) and every judge's score for that presentation. Penalties are added up per presentation in a subquery *before* the join. Joining the raw `penalty` table directly would repeat each penalty once per judge and inflate the deduction. The `LEFT JOIN` and `COALESCE` keep teams with no penalties and give them 0. None of the top ten teams were penalized: there were 46 penalties in round 1 (244 points in total), and every penalized team fell out of the top ten. So following the rules matters in practice. The `scores_in` column shows that two teams (Agile Assets, currently first, and Burn Rate Bandits) have only three of their four judge scores in. Before publishing the finalist list, the committee should chase the missing scores, since one low score could change their ranking.

### Q2. Are our sponsorship tiers delivering what we promised, and what do sponsors get back?

The sponsorship director is planning next year's sponsorship packages and needs to know whether each tier is pulling its weight. Each tier promises a number of judge seats, and each sponsor can fund prizes. Leadership wants a per-tier summary of total money raised, judge seats promised compared with judges actually supplied, and how much of each tier's contribution went back out as prize money. That tells them which tiers are under-delivering and which are mostly paying for their own prizes.

```sql
SELECT st.tier_name,
       COUNT(*)                        AS sponsors,
       SUM(s.amount)                   AS total_contributed,
       SUM(st.judge_seats)             AS judge_seats_promised,
       SUM(COALESCE(j.judges, 0))      AS judges_supplied,
       SUM(COALESCE(pz.prize_cash, 0)) AS prize_cash,
       ROUND(100 * SUM(COALESCE(pz.prize_cash, 0)) / SUM(s.amount), 1) AS pct_back_as_prizes
FROM sponsor s
JOIN sponsor_tier st ON st.tier_id = s.tier_id
LEFT JOIN (SELECT sponsor_id, COUNT(*) AS judges FROM judge GROUP BY sponsor_id) j
       ON j.sponsor_id = s.sponsor_id
LEFT JOIN (SELECT sponsor_id, SUM(cash_value) AS prize_cash FROM prize GROUP BY sponsor_id) pz
       ON pz.sponsor_id = s.sponsor_id
GROUP BY st.tier_id, st.tier_name, st.min_amount
ORDER BY st.min_amount DESC;
```

| tier_name | sponsors | total_contributed | judge_seats_promised | judges_supplied | prize_cash | pct_back_as_prizes |
| --- | --- | --- | --- | --- | --- | --- |
| Platinum | 10 | 502500.00 | 40 | 19 | 12750.00 | 2.5 |
| Gold | 13 | 251000.00 | 26 | 31 | 37625.00 | 15.0 |
| Silver | 6 | 49500.00 | 6 | 13 | 11000.00 | 22.2 |
| Bronze | 18 | 54750.00 | 0 | 32 | 46250.00 | 84.5 |
| Community | 13 | 46000.00 | 0 | 29 | 44375.00 | 96.5 |

Each sponsor is joined to its tier, and judges and prize money are each pre-counted per sponsor in their own subquery. Joining `judge` and `prize` directly would multiply the rows: a sponsor with 3 judges and 2 prizes would be counted 6 times. The results are grouped by tier and ordered from most to least expensive. Two findings stand out:
- **Platinum is under-delivering on judges.** It raised the most money ($502.5K) but supplied only 19 of the 40 judge seats it was promised. The director should follow up with those sponsors, or stop counting on those seats when planning the judging schedule.
- **Bronze and Community sponsors are mostly paying for their own prizes.** They return 85–97% of what they contribute as prize cash and supply judges without any obligation to. These cheap tiers bring in little net money but a lot of volunteer judging time, which argues for a minimum net contribution or an official judge-seat benefit in the lower tiers.

### Q3. Which judges are scoring out of line with their panels?

The judging operations coordinator wants every team to be judged fairly, whichever judges it happens to draw. A judge who is consistently much harsher or more lenient than the other judges on the same presentation skews results. Sponsor-affiliated judges also face a perceived conflict of interest. The coordinator wants a list of judges with enough submitted scores to judge fairly (at least 5), showing how far each judge's scores sit from the panel average on the same presentations, their affiliation, and any scores they still haven't submitted. That list decides who gets a calibration talk before the final.

```sql
WITH pres_avg AS (
  SELECT presentation_id, AVG(score) AS avg_score
  FROM judge_assignment
  WHERE score IS NOT NULL
  GROUP BY presentation_id
)
SELECT CONCAT(u.first_name, ' ', u.last_name)   AS judge,
       COALESCE(s.company_name, 'Independent')   AS affiliation,
       COUNT(*)                                  AS assigned,
       COUNT(*) - COUNT(ja.score)                AS pending,
       ROUND(AVG(ja.score), 1)                   AS avg_given,
       ROUND(AVG(ja.score - pa.avg_score), 1)    AS vs_panel
FROM judge_assignment ja
JOIN judge j          ON j.account_id = ja.judge_id
JOIN user_account u   ON u.account_id = j.account_id
LEFT JOIN sponsor s   ON s.sponsor_id = j.sponsor_id
LEFT JOIN pres_avg pa ON pa.presentation_id = ja.presentation_id
GROUP BY j.account_id, u.first_name, u.last_name, s.company_name
HAVING COUNT(ja.score) >= 5
ORDER BY ABS(AVG(ja.score - pa.avg_score)) DESC
LIMIT 10;
```

| judge | affiliation | assigned | pending | avg_given | vs_panel |
| --- | --- | --- | --- | --- | --- |
| Yusuf Yilmaz | Summit Mutual | 6 | 1 | 68.8 | -4.6 |
| Diego Roy | Independent | 6 | 0 | 75.7 | 4.1 |
| Ben Khan | Union Asset Management | 10 | 0 | 81.0 | 4.0 |
| Aaliyah Williams | Desjardins de Jardin | 8 | 0 | 72.3 | -3.6 |
| Dina Ibrahim | Granite Bank | 5 | 0 | 63.6 | -3.5 |
| Leo Dubois | Independent | 12 | 0 | 75.6 | 3.4 |
| Ava Shah | Independent | 7 | 0 | 69.9 | -3.4 |
| Jae Fraser | Bank of Mom & Dad | 7 | 0 | 85.1 | 3.2 |
| Daniel Lam | Compound Interest Coffee | 10 | 0 | 69.7 | -3.2 |
| Wei Zhang | Independent | 5 | 0 | 77.8 | 2.8 |

The CTE (`WITH`) first works out the panel average for every presentation. Each judge's individual scores are then compared with that average. This is fairer than looking at a judge's raw average (`avg_given`), because a judge who happened to draw weak teams isn't harsh, just unlucky. Here's how the query works:
- `vs_panel` is the judge's average gap from their panels. Positive means the judge scores high (lenient), negative means low (harsh).
- The query joins through the `judge` subtype to `user_account` for the judge's name.
- `LEFT JOIN sponsor` keeps independent judges in the list.
- `COUNT(*) - COUNT(ja.score)` counts pending scores, because `COUNT(column)` skips the NULLs left by unsubmitted scores.
- `HAVING` drops judges with too few submitted scores to say anything about.

What the results show:
- **The most out-of-line judge is harsh, and still owes a score:** Yusuf Yilmaz (Summit Mutual) scores 4.6 points below his panels and has one assignment pending. He needs both a calibration talk and a reminder before results are finalized.
- **The lenient judges are a mix of independent and sponsor judges:** Diego Roy (+4.1, Independent), Ben Khan (+4.0, Union Asset Management), Leo Dubois (+3.4, Independent) and Jae Fraser (+3.2, Bank of Mom & Dad). The two sponsor judges are where the coordinator should review conflict of interest.
- **Dina Ibrahim is harsh, not unlucky.** Her raw average of 63.6 looks very low, but she is only 3.5 points below her panels, so she's harsh but not far out of line.
