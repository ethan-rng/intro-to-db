/**
 * The JSON API's routes, shared by the Node server (src/server.ts) and the
 * Cloudflare Worker (cloudflare/src/index.ts). Every endpoint is a plain,
 * parameterized SQL query against the schema in src/db/schema.ts.
 *
 * The database is always an external MySQL. Each host passes in something
 * with mysql2's promise-style query(): a pool in Node, a per-request
 * connection through Hyperdrive in the Worker.
 */
import { AsyncLocalStorage } from "node:async_hooks";
import type { ResultSetHeader } from "mysql2";

export type Queryable = { query(sql: string, params?: unknown[]): Promise<[unknown, unknown]> };
export type ReportFile = { file: string; text: string };
export type ApiDeps = { db: Queryable; reports: ReportFile[] };

const store = new AsyncLocalStorage<ApiDeps>();
const deps = () => {
  const d = store.getStore();
  if (!d) throw new Error("API called outside handleApi()");
  return d;
};

type Row = Record<string, unknown>;
const q = async <T = Row>(sql: string, params: unknown[] = []) => (await deps().db.query(sql, params))[0] as T[];
const one = async <T = Row>(sql: string, params: unknown[] = []) => (await q<T>(sql, params))[0] ?? null;

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}
const intParam = (v: string | null | undefined, name: string) => {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  if (!Number.isInteger(n) || n < 1) throw new HttpError(400, `${name} must be a positive integer`);
  return n;
};
const like = (s: string | null) => (s ? `%${s}%` : null);

// Shared SQL fragments ------------------------------------------------------

/** Penalty points per presentation (pre-aggregated so joins don't fan out). */
const PENALTY_SUMS = `(SELECT presentation_id, SUM(points_deducted) AS points FROM penalty GROUP BY presentation_id)`;

/**
 * Harshness rating per judge (the case's Exhibit 4): the average, over the judge's scored
 * assignments, of their score minus their co-panelists' average on the same presentation
 * (the judge's own score is left out). A judge 8 points below their panels rates -8.
 * Panels with only one score give no comparison and are skipped.
 */
const JUDGE_HARSHNESS = `(
  SELECT ja.judge_id,
         AVG(ja.score - (pt.total - ja.score) / (pt.n - 1)) AS harshness,
         COUNT(*)                                           AS compared
  FROM judge_assignment ja
  JOIN (SELECT presentation_id, SUM(score) AS total, COUNT(score) AS n
        FROM judge_assignment GROUP BY presentation_id) pt
    ON pt.presentation_id = ja.presentation_id
  WHERE ja.score IS NOT NULL AND pt.n > 1
  GROUP BY ja.judge_id)`;

/**
 * One row per presentation with its scores and penalties.
 * avg_score is the raw judges' average (kept for redundancy, as the committee asked);
 * adj_score removes each judge's harshness (adjusted = raw - harshness);
 * net_score = adj_score - penalty points, and is what ranks teams and decides advancement.
 */
const PRESENTATION_ROWS = `
  SELECT p.presentation_id, t.team_id, t.team_name,
         r.round_id, r.round_name, r.round_number,
         rm.room_id, CONCAT(rm.building, ' ', rm.room_number) AS room,
         COUNT(ja.assignment_id)                                       AS judges,
         COUNT(ja.score)                                               AS scored,
         ROUND(AVG(ja.score), 1)                                       AS avg_score,
         ROUND(AVG(ja.score - COALESCE(h.harshness, 0)), 1)            AS adj_score,
         COALESCE(pen.points, 0)                                       AS penalty_pts,
         ROUND(AVG(ja.score - COALESCE(h.harshness, 0)) - COALESCE(pen.points, 0), 1) AS net_score
  FROM presentation p
  JOIN team t                    ON t.team_id = p.team_id
  JOIN round r                   ON r.round_id = p.round_id
  JOIN room rm                   ON rm.room_id = p.room_id
  LEFT JOIN judge_assignment ja  ON ja.presentation_id = p.presentation_id
  LEFT JOIN ${JUDGE_HARSHNESS} h ON h.judge_id = ja.judge_id
  LEFT JOIN ${PENALTY_SUMS} pen  ON pen.presentation_id = p.presentation_id`;
const PRESENTATION_GROUP = `
  GROUP BY p.presentation_id, t.team_id, t.team_name, r.round_id, r.round_name, r.round_number,
           rm.room_id, rm.building, rm.room_number, pen.points`;

// Routes --------------------------------------------------------------------

type Ctx = { params: string[]; query: URLSearchParams; body: Row };
type Handler = (ctx: Ctx) => Promise<unknown>;
const routes: { method: string; pattern: RegExp; handler: Handler }[] = [];
const route = (method: string, path: string, handler: Handler) =>
  routes.push({ method, pattern: new RegExp(`^${path.replace(/:\w+/g, "(\\d+)")}$`), handler });

route("GET", "/api/overview", async () => {
  const counts = await one(`
    SELECT (SELECT COUNT(*) FROM competitor)   AS competitors,
           (SELECT COUNT(*) FROM team)         AS teams,
           (SELECT COUNT(*) FROM school)       AS schools,
           (SELECT COUNT(*) FROM judge)        AS judges,
           (SELECT COUNT(*) FROM organizer)    AS organizers,
           (SELECT COUNT(*) FROM sponsor)      AS sponsors,
           (SELECT COUNT(*) FROM presentation) AS presentations,
           (SELECT COUNT(*) FROM judge_assignment WHERE score IS NOT NULL) AS scored,
           (SELECT COUNT(*) FROM judge_assignment WHERE score IS NULL)     AS pending,
           (SELECT COALESCE(SUM(amount), 0) FROM sponsor)    AS raised,
           (SELECT COALESCE(SUM(cash_value), 0) FROM prize)  AS prize_pool`);
  const rounds = await q(`
    SELECT r.round_id, r.round_name, r.round_number, r.start_time, r.end_time,
           COUNT(DISTINCT p.presentation_id) AS presentations,
           COUNT(ja.assignment_id)           AS assignments,
           COUNT(ja.score)                   AS scored,
           ROUND(AVG(ja.score), 1)           AS avg_score
    FROM round r
    LEFT JOIN presentation p      ON p.round_id = r.round_id
    LEFT JOIN judge_assignment ja ON ja.presentation_id = p.presentation_id
    GROUP BY r.round_id, r.round_name, r.round_number, r.start_time, r.end_time
    ORDER BY r.round_number`);
  const leaderboard = await q(
    `${PRESENTATION_ROWS} WHERE r.round_number = (SELECT MAX(round_number) FROM round)
     ${PRESENTATION_GROUP} HAVING scored > 0 ORDER BY net_score DESC LIMIT 8`,
  );
  const distribution = await q(`
    SELECT LEAST(FLOOR(score / 10) * 10, 90) AS bucket, COUNT(*) AS n
    FROM judge_assignment WHERE score IS NOT NULL
    GROUP BY bucket ORDER BY bucket`);
  const recent = await q(`
    SELECT ja.score FROM judge_assignment ja
    WHERE ja.score IS NOT NULL ORDER BY ja.submitted_at DESC LIMIT 24`);
  const penalties = await q(`
    SELECT pe.penalty_id, pe.reason, pe.points_deducted, t.team_name, r.round_name
    FROM penalty pe
    JOIN presentation p ON p.presentation_id = pe.presentation_id
    JOIN team t         ON t.team_id = p.team_id
    JOIN round r        ON r.round_id = p.round_id
    ORDER BY pe.points_deducted DESC, pe.penalty_id DESC LIMIT 6`);
  return { counts, rounds, leaderboard, distribution, recent: recent.map((r) => r.score).reverse(), penalties };
});

route("GET", "/api/rounds", async () => q(`SELECT round_id, round_name, round_number FROM round ORDER BY round_number`));

route("GET", "/api/rooms", async () =>
  q(`
    SELECT rm.room_id, rm.building, rm.room_number, rm.capacity,
           (SELECT COUNT(*) FROM presentation p WHERE p.room_id = rm.room_id) AS presentations,
           (SELECT COUNT(*) FROM shift s WHERE s.room_id = rm.room_id)        AS shifts
    FROM room rm ORDER BY rm.building, rm.room_number`),
);

route("GET", "/api/presentations", async ({ query }) => {
  const round = intParam(query.get("round"), "round");
  const search = like(query.get("q"));
  return q(
    `${PRESENTATION_ROWS}
     WHERE (? IS NULL OR r.round_id = ?) AND (? IS NULL OR t.team_name LIKE ?)
     ${PRESENTATION_GROUP}
     ORDER BY r.round_number DESC, net_score DESC
     LIMIT 400`,
    [round, round, search, search],
  );
});

route("GET", "/api/presentations/:id", async ({ params }) => {
  const id = intParam(params[0], "id");
  const presentation = await one(`${PRESENTATION_ROWS} WHERE p.presentation_id = ? ${PRESENTATION_GROUP}`, [id]);
  if (!presentation) throw new HttpError(404, "Presentation not found");
  const assignments = await q(
    `SELECT ja.assignment_id, ja.judge_id, CONCAT(u.first_name, ' ', u.last_name) AS judge,
            j.job_title, COALESCE(s.company_name, 'Independent') AS affiliation,
            ja.score, ja.comment, ja.submitted_at
     FROM judge_assignment ja
     JOIN judge j        ON j.account_id = ja.judge_id
     JOIN user_account u ON u.account_id = j.account_id
     LEFT JOIN sponsor s ON s.account_id = j.sponsor_id
     WHERE ja.presentation_id = ?
     ORDER BY ja.score IS NULL, ja.score DESC`,
    [id],
  );
  const penalties = await q(
    `SELECT penalty_id, reason, points_deducted FROM penalty WHERE presentation_id = ? ORDER BY penalty_id`,
    [id],
  );
  return { presentation, assignments, penalties };
});

// Distinct penalties already issued, most used first: the presets offered when adding one.
route("GET", "/api/penalty-types", async () =>
  q(`
    SELECT reason, points_deducted, COUNT(*) AS uses
    FROM penalty
    GROUP BY reason, points_deducted
    ORDER BY uses DESC, reason
    LIMIT 24`),
);

route("POST", "/api/presentations/:id/penalties", async ({ params, body }) => {
  const id = intParam(params[0], "id");
  const reason = String(body.reason ?? "").trim();
  const points = Number(body.points);
  if (!reason) throw new HttpError(400, "reason is required");
  if (!Number.isInteger(points) || points <= 0) throw new HttpError(400, "points must be a positive integer");
  const [res] = await deps().db.query(`INSERT INTO penalty (presentation_id, reason, points_deducted) VALUES (?, ?, ?)`, [id, reason, points]);
  return { penalty_id: (res as ResultSetHeader).insertId };
});

route("DELETE", "/api/penalties/:id", async ({ params }) => {
  await deps().db.query(`DELETE FROM penalty WHERE penalty_id = ?`, [intParam(params[0], "id")]);
  return { ok: true };
});

route("POST", "/api/assignments/:id/score", async ({ params, body }) => {
  const id = intParam(params[0], "id");
  const score = Number(body.score);
  if (!Number.isInteger(score) || score < 0 || score > 100) throw new HttpError(400, "score must be an integer from 0 to 100");
  const comment = body.comment ? String(body.comment).slice(0, 2000) : null;
  const [res] = await deps().db.query(
    `UPDATE judge_assignment SET score = ?, comment = ?, submitted_at = UTC_TIMESTAMP() WHERE assignment_id = ?`,
    [score, comment, id],
  );
  if ((res as ResultSetHeader).affectedRows === 0) throw new HttpError(404, "Assignment not found");
  return { ok: true };
});

route("GET", "/api/teams", async ({ query }) => {
  const search = like(query.get("q"));
  return q(
    `SELECT t.team_id, t.team_name,
            (SELECT COUNT(*) FROM competitor c WHERE c.team_id = t.team_id) AS members,
            (SELECT GROUP_CONCAT(DISTINCT s.name ORDER BY s.name SEPARATOR ', ')
               FROM competitor c JOIN school s ON s.school_id = c.school_id
              WHERE c.team_id = t.team_id) AS schools,
            (SELECT MAX(r.round_number) FROM presentation p JOIN round r ON r.round_id = p.round_id
              WHERE p.team_id = t.team_id) AS furthest_round,
            (SELECT ROUND(AVG(ja.score), 1) FROM presentation p
               JOIN judge_assignment ja ON ja.presentation_id = p.presentation_id
              WHERE p.team_id = t.team_id) AS avg_score,
            (SELECT COUNT(*) FROM prize pz WHERE pz.winning_team_id = t.team_id) AS prizes
     FROM team t
     WHERE (? IS NULL OR t.team_name LIKE ?)
     ORDER BY furthest_round DESC, avg_score IS NULL, avg_score DESC
     LIMIT 300`,
    [search, search],
  );
});

route("GET", "/api/teams/:id", async ({ params }) => {
  const id = intParam(params[0], "id");
  const team = await one(`SELECT team_id, team_name FROM team WHERE team_id = ?`, [id]);
  if (!team) throw new HttpError(404, "Team not found");
  const members = await q(
    `SELECT u.account_id, CONCAT(u.first_name, ' ', u.last_name) AS name, u.email, u.username,
            c.program, c.year_of_study, s.name AS school, s.city
     FROM competitor c
     JOIN user_account u ON u.account_id = c.account_id
     JOIN school s       ON s.school_id = c.school_id
     WHERE c.team_id = ? ORDER BY u.last_name`,
    [id],
  );
  const presentations = await q(`${PRESENTATION_ROWS} WHERE p.team_id = ? ${PRESENTATION_GROUP} ORDER BY r.round_number`, [id]);
  const prizes = await q(
    `SELECT pz.prize_id, pz.prize_name, pz.placement, pz.cash_value, s.company_name
     FROM prize pz JOIN sponsor s ON s.account_id = pz.sponsor_id
     WHERE pz.winning_team_id = ? ORDER BY pz.cash_value DESC`,
    [id],
  );
  return { team, members, presentations, prizes };
});

route("GET", "/api/judges", async ({ query }) => {
  const search = like(query.get("q"));
  return q(
    `SELECT j.account_id, CONCAT(u.first_name, ' ', u.last_name) AS name, u.email, j.job_title,
            COALESCE(s.company_name, 'Independent') AS affiliation, st.tier_name,
            COUNT(ja.assignment_id)               AS assigned,
            COUNT(ja.score)                       AS scored,
            COUNT(ja.assignment_id) - COUNT(ja.score) AS pending,
            ROUND(AVG(ja.score), 1)               AS avg_given,
            ROUND(MAX(h.harshness), 1)            AS vs_panel
     FROM judge j
     JOIN user_account u         ON u.account_id = j.account_id
     LEFT JOIN sponsor s         ON s.account_id = j.sponsor_id
     LEFT JOIN sponsor_tier st   ON st.tier_id = s.tier_id
     LEFT JOIN judge_assignment ja ON ja.judge_id = j.account_id
     LEFT JOIN ${JUDGE_HARSHNESS} h ON h.judge_id = j.account_id
     WHERE (? IS NULL OR CONCAT(u.first_name, ' ', u.last_name) LIKE ? OR s.company_name LIKE ?)
     GROUP BY j.account_id, u.first_name, u.last_name, u.email, j.job_title, s.company_name, st.tier_name
     ORDER BY pending DESC, assigned DESC
     LIMIT 300`,
    [search, search, search],
  );
});

route("GET", "/api/judges/:id", async ({ params }) => {
  const id = intParam(params[0], "id");
  const judge = await one(
    `SELECT j.account_id, CONCAT(u.first_name, ' ', u.last_name) AS name, u.email, u.phone, j.job_title,
            COALESCE(s.company_name, 'Independent') AS affiliation
     FROM judge j JOIN user_account u ON u.account_id = j.account_id
     LEFT JOIN sponsor s ON s.account_id = j.sponsor_id
     WHERE j.account_id = ?`,
    [id],
  );
  if (!judge) throw new HttpError(404, "Judge not found");
  const assignments = await q(
    `SELECT ja.assignment_id, ja.presentation_id, t.team_name, r.round_name,
            CONCAT(rm.building, ' ', rm.room_number) AS room, ja.score, ja.comment, ja.submitted_at
     FROM judge_assignment ja
     JOIN presentation p ON p.presentation_id = ja.presentation_id
     JOIN team t         ON t.team_id = p.team_id
     JOIN round r        ON r.round_id = p.round_id
     JOIN room rm        ON rm.room_id = p.room_id
     WHERE ja.judge_id = ?
     ORDER BY ja.score IS NOT NULL, r.round_number, t.team_name`,
    [id],
  );
  return { judge, assignments };
});

route("GET", "/api/sponsors", async () => {
  const tiers = await q(`
    SELECT st.tier_id, st.tier_name, st.min_amount, st.booth_included, st.judge_seats,
           COUNT(s.account_id) AS sponsors, COALESCE(SUM(s.amount), 0) AS raised
    FROM sponsor_tier st LEFT JOIN sponsor s ON s.tier_id = st.tier_id
    GROUP BY st.tier_id, st.tier_name, st.min_amount, st.booth_included, st.judge_seats
    ORDER BY st.min_amount DESC`);
  const sponsors = await q(`
    SELECT s.account_id AS sponsor_id, s.company_name, CONCAT(u.first_name, ' ', u.last_name) AS contact_name,
           u.email AS contact_email, s.amount, s.signed_date, st.tier_name, st.judge_seats,
           COALESCE(j.judges, 0) AS judges, COALESCE(pz.prizes, 0) AS prizes, COALESCE(pz.prize_cash, 0) AS prize_cash
    FROM sponsor s
    JOIN user_account u  ON u.account_id = s.account_id
    JOIN sponsor_tier st ON st.tier_id = s.tier_id
    LEFT JOIN (SELECT sponsor_id, COUNT(*) AS judges FROM judge GROUP BY sponsor_id) j ON j.sponsor_id = s.account_id
    LEFT JOIN (SELECT sponsor_id, COUNT(*) AS prizes, SUM(cash_value) AS prize_cash FROM prize GROUP BY sponsor_id) pz
           ON pz.sponsor_id = s.account_id
    ORDER BY s.amount DESC`);
  const prizes = await q(`
    SELECT pz.prize_id, pz.prize_name, pz.placement, pz.cash_value, s.company_name, t.team_id, t.team_name
    FROM prize pz
    JOIN sponsor s    ON s.account_id = pz.sponsor_id
    LEFT JOIN team t  ON t.team_id = pz.winning_team_id
    ORDER BY pz.cash_value DESC`);
  return { tiers, sponsors, prizes };
});

// Role views ------------------------------------------------------------------
// The judge and sponsor views show the same database from one account's side.

route("GET", "/api/portal/directory", async () => {
  const judges = await q(`
    SELECT j.account_id, CONCAT(u.first_name, ' ', u.last_name) AS name,
           COALESCE(s.company_name, 'Independent') AS affiliation,
           COUNT(ja.assignment_id) - COUNT(ja.score) AS pending
    FROM judge j
    JOIN user_account u           ON u.account_id = j.account_id
    LEFT JOIN sponsor s           ON s.account_id = j.sponsor_id
    LEFT JOIN judge_assignment ja ON ja.judge_id = j.account_id
    GROUP BY j.account_id, u.first_name, u.last_name, s.company_name
    ORDER BY pending DESC, u.last_name, u.first_name`);
  const sponsors = await q(`
    SELECT s.account_id AS sponsor_id, s.company_name, st.tier_name,
           CONCAT(u.first_name, ' ', u.last_name) AS contact_name
    FROM sponsor s
    JOIN user_account u  ON u.account_id = s.account_id
    JOIN sponsor_tier st ON st.tier_id = s.tier_id
    ORDER BY s.amount DESC, s.company_name`);
  const competitors = await q(`
    SELECT c.account_id, CONCAT(u.first_name, ' ', u.last_name) AS name, t.team_name
    FROM competitor c
    JOIN user_account u ON u.account_id = c.account_id
    JOIN team t         ON t.team_id = c.team_id
    ORDER BY t.team_name, u.last_name, u.first_name`);
  const organizers = await q(`
    SELECT o.account_id, CONCAT(u.first_name, ' ', u.last_name) AS name,
           d.department_name AS department, o.position
    FROM organizer o
    JOIN user_account u ON u.account_id = o.account_id
    JOIN department d   ON d.department_id = o.department_id
    ORDER BY d.department_name, u.last_name, u.first_name`);
  return { organizers, judges, sponsors, competitors };
});

route("GET", "/api/portal/competitors/:id", async ({ params }) => {
  // Read-only: everything here is derived from the existing tables with SELECTs.
  const id = intParam(params[0], "id");
  const me = await one(
    `SELECT u.account_id, CONCAT(u.first_name, ' ', u.last_name) AS name, u.first_name, u.email, u.username,
            c.program, c.year_of_study, s.school_id, s.name AS school, s.city, t.team_id, t.team_name
     FROM competitor c
     JOIN user_account u ON u.account_id = c.account_id
     JOIN school s       ON s.school_id = c.school_id
     JOIN team t         ON t.team_id = c.team_id
     WHERE c.account_id = ?`,
    [id],
  );
  if (!me) throw new HttpError(404, "Competitor not found");
  const teamId = me.team_id;

  const teammates = await q(
    `SELECT u.account_id, CONCAT(u.first_name, ' ', u.last_name) AS name, u.email, s.name AS school, c.program, c.year_of_study
     FROM competitor c
     JOIN user_account u ON u.account_id = c.account_id
     JOIN school s       ON s.school_id = c.school_id
     WHERE c.team_id = ? ORDER BY c.account_id = ? DESC, u.last_name`,
    [teamId, id],
  );

  // Every presentation ranked within its round, with round-wide context columns.
  const RANKED = `
    WITH x AS (${PRESENTATION_ROWS} ${PRESENTATION_GROUP}),
    ranked AS (
      SELECT x.*,
             RANK()   OVER w AS round_rank,
             COUNT(*) OVER (PARTITION BY x.round_id) AS round_teams,
             ROUND(AVG(x.net_score) OVER (PARTITION BY x.round_id), 1) AS round_avg,
             MAX(x.net_score) OVER (PARTITION BY x.round_id) AS round_top
      FROM x
      WINDOW w AS (PARTITION BY x.round_id ORDER BY x.net_score IS NULL, x.net_score DESC)
    )`;

  const presentations = await q(
    `${RANKED}
     SELECT ranked.*, r.start_time, r.end_time,
            -- Did this team present in the next round?
            EXISTS (SELECT 1 FROM presentation p2 JOIN round r2 ON r2.round_id = p2.round_id
                     WHERE p2.team_id = ranked.team_id AND r2.round_number = ranked.round_number + 1) AS advanced,
            -- How many teams presented in the next round (NULL when this is the last round).
            (SELECT COUNT(*) FROM presentation p3 JOIN round r3 ON r3.round_id = p3.round_id
              WHERE r3.round_number = ranked.round_number + 1 HAVING COUNT(*) > 0) AS next_round_teams
     FROM ranked
     JOIN round r ON r.round_id = ranked.round_id
     WHERE ranked.team_id = ?
     ORDER BY ranked.round_number`,
    [teamId],
  );

  // The teams ranked just above and below this team in each of its rounds.
  const neighbours = await q(
    `${RANKED}
     SELECT rk.round_id, rk.team_id, rk.team_name, rk.round_rank, rk.net_score
     FROM ranked rk
     JOIN ranked mine ON mine.round_id = rk.round_id AND mine.team_id = ?
     WHERE rk.round_rank + 2 >= mine.round_rank AND rk.round_rank <= mine.round_rank + 2 -- ranks are unsigned: avoid subtracting them
     ORDER BY rk.round_id, rk.round_rank, rk.team_name`,
    [teamId],
  );

  // Net-score histogram (buckets of 5) for each round this team presented in.
  const distribution = await q(
    `WITH x AS (${PRESENTATION_ROWS} ${PRESENTATION_GROUP})
     SELECT x.round_id, FLOOR(x.net_score / 5) * 5 AS bucket, COUNT(*) AS n
     FROM x
     WHERE x.net_score IS NOT NULL
       AND x.round_id IN (SELECT round_id FROM presentation WHERE team_id = ?)
     GROUP BY x.round_id, bucket
     ORDER BY x.round_id, bucket`,
    [teamId],
  );

  // Individual scores and comments, without judge names.
  const feedback = await q(
    `SELECT ja.assignment_id, ja.presentation_id, r.round_name, r.round_number, ja.score, ja.comment, ja.submitted_at
     FROM judge_assignment ja
     JOIN presentation p ON p.presentation_id = ja.presentation_id
     JOIN round r        ON r.round_id = p.round_id
     WHERE p.team_id = ? AND ja.score IS NOT NULL
     ORDER BY r.round_number, ja.submitted_at`,
    [teamId],
  );

  // Who is on each panel (title and affiliation only) and whether they've submitted.
  const panel = await q(
    `SELECT ja.assignment_id, ja.presentation_id, j.job_title,
            COALESCE(s.company_name, 'Independent') AS affiliation, ja.score IS NOT NULL AS submitted
     FROM judge_assignment ja
     JOIN presentation p ON p.presentation_id = ja.presentation_id
     JOIN judge j        ON j.account_id = ja.judge_id
     LEFT JOIN sponsor s ON s.account_id = j.sponsor_id
     WHERE p.team_id = ?
     ORDER BY ja.presentation_id, affiliation`,
    [teamId],
  );

  // Organizers on shift in the team's room while the team's round is running.
  const staff = await q(
    `SELECT DISTINCT p.presentation_id, CONCAT(u.first_name, ' ', u.last_name) AS name, u.email,
            sh.shift_role, d.department_name, sh.start_time, sh.end_time
     FROM presentation p
     JOIN round r        ON r.round_id = p.round_id
     JOIN shift sh       ON sh.room_id = p.room_id AND sh.start_time < r.end_time AND sh.end_time > r.start_time
     JOIN organizer o    ON o.account_id = sh.organizer_id
     JOIN user_account u ON u.account_id = o.account_id
     JOIN department d   ON d.department_id = o.department_id
     WHERE p.team_id = ?
     ORDER BY p.presentation_id, sh.start_time`,
    [teamId],
  );

  const penalties = await q(
    `SELECT pe.penalty_id, pe.presentation_id, pe.reason, pe.points_deducted, r.round_name
     FROM penalty pe
     JOIN presentation p ON p.presentation_id = pe.presentation_id
     JOIN round r        ON r.round_id = p.round_id
     WHERE p.team_id = ? ORDER BY r.round_number`,
    [teamId],
  );

  const prizes = await q(
    `SELECT pz.prize_id, pz.prize_name, pz.placement, pz.cash_value, s.company_name
     FROM prize pz JOIN sponsor s ON s.account_id = pz.sponsor_id
     WHERE pz.winning_team_id = ? ORDER BY pz.cash_value DESC`,
    [teamId],
  );

  const openPrizes = await q(
    `SELECT pz.prize_id, pz.prize_name, pz.placement, pz.cash_value, s.company_name
     FROM prize pz JOIN sponsor s ON s.account_id = pz.sponsor_id
     WHERE pz.winning_team_id IS NULL ORDER BY pz.cash_value DESC`,
  );

  // Sponsors with a booth; flags the ones whose judges have seen this team.
  const booths = await q(
    `SELECT s.account_id AS sponsor_id, s.company_name, st.tier_name,
            EXISTS (SELECT 1 FROM judge j
                      JOIN judge_assignment ja ON ja.judge_id = j.account_id
                      JOIN presentation p      ON p.presentation_id = ja.presentation_id
                     WHERE j.sponsor_id = s.account_id AND p.team_id = ?) AS met_team
     FROM sponsor s JOIN sponsor_tier st ON st.tier_id = s.tier_id
     WHERE st.booth_included = 1
     ORDER BY met_team DESC, s.amount DESC`,
    [teamId],
  );

  // Other teams with competitors from the same school.
  const school = await q(
    `SELECT t.team_id, t.team_name,
            COUNT(*) AS from_school,
            (SELECT MAX(r.round_number) FROM presentation p JOIN round r ON r.round_id = p.round_id WHERE p.team_id = t.team_id) AS furthest_round,
            (SELECT COUNT(*) FROM prize pz WHERE pz.winning_team_id = t.team_id) AS prizes
     FROM competitor c JOIN team t ON t.team_id = c.team_id
     WHERE c.school_id = ?
     GROUP BY t.team_id, t.team_name
     ORDER BY t.team_id = ? DESC, furthest_round DESC, prizes DESC, t.team_name`,
    [me.school_id, teamId],
  );

  const schedule = await q(
    `SELECT r.round_id, r.round_name, r.round_number, r.start_time, r.end_time,
            (SELECT COUNT(*) FROM presentation p WHERE p.round_id = r.round_id) AS presentations,
            (SELECT CONCAT(rm.building, ' ', rm.room_number) FROM presentation p JOIN room rm ON rm.room_id = p.room_id
              WHERE p.round_id = r.round_id AND p.team_id = ?) AS your_room
     FROM round r ORDER BY r.round_number`,
    [teamId],
  );

  return { me, teammates, presentations, neighbours, distribution, feedback, panel, staff, penalties, prizes, openPrizes, booths, school, schedule };
});

route("GET", "/api/portal/judges/:id", async ({ params }) => {
  const id = intParam(params[0], "id");
  const judge = await one(
    `SELECT j.account_id, CONCAT(u.first_name, ' ', u.last_name) AS name, u.first_name, u.email, j.job_title,
            COALESCE(s.company_name, 'Independent') AS affiliation, st.tier_name
     FROM judge j
     JOIN user_account u       ON u.account_id = j.account_id
     LEFT JOIN sponsor s       ON s.account_id = j.sponsor_id
     LEFT JOIN sponsor_tier st ON st.tier_id = s.tier_id
     WHERE j.account_id = ?`,
    [id],
  );
  if (!judge) throw new HttpError(404, "Judge not found");
  // panel_avg = the other judges' average on the same presentation (excludes this judge).
  const assignments = await q(
    `SELECT ja.assignment_id, ja.presentation_id, t.team_id, t.team_name,
            r.round_name, r.round_number, r.start_time, r.end_time,
            CONCAT(rm.building, ' ', rm.room_number) AS room,
            ja.score, ja.comment, ja.submitted_at,
            (SELECT ROUND(AVG(o.score), 1) FROM judge_assignment o
              WHERE o.presentation_id = ja.presentation_id AND o.judge_id <> ja.judge_id AND o.score IS NOT NULL) AS panel_avg,
            (SELECT COUNT(*) FROM judge_assignment o WHERE o.presentation_id = ja.presentation_id) AS panel_size,
            (SELECT COUNT(*) FROM competitor c WHERE c.team_id = t.team_id) AS members,
            (SELECT GROUP_CONCAT(DISTINCT sc.name ORDER BY sc.name SEPARATOR ', ')
               FROM competitor c JOIN school sc ON sc.school_id = c.school_id WHERE c.team_id = t.team_id) AS schools
     FROM judge_assignment ja
     JOIN presentation p ON p.presentation_id = ja.presentation_id
     JOIN team t         ON t.team_id = p.team_id
     JOIN round r        ON r.round_id = p.round_id
     JOIN room rm        ON rm.room_id = p.room_id
     WHERE ja.judge_id = ?
     ORDER BY ja.score IS NOT NULL, r.round_number, r.start_time, t.team_name`,
    [id],
  );
  return { judge, assignments };
});

route("GET", "/api/portal/sponsors/:id", async ({ params }) => {
  const id = intParam(params[0], "id");
  const sponsor = await one(
    `SELECT s.account_id AS sponsor_id, s.company_name, CONCAT(u.first_name, ' ', u.last_name) AS contact_name,
            u.email AS contact_email, u.phone AS contact_phone, s.amount, s.signed_date,
            st.tier_id, st.tier_name, st.min_amount, st.booth_included, st.judge_seats,
            (SELECT COUNT(*) + 1 FROM sponsor s2 WHERE s2.amount > s.amount) AS amount_rank,
            (SELECT COUNT(*) FROM sponsor) AS sponsor_count
     FROM sponsor s
     JOIN user_account u  ON u.account_id = s.account_id
     JOIN sponsor_tier st ON st.tier_id = s.tier_id
     WHERE s.account_id = ?`,
    [id],
  );
  if (!sponsor) throw new HttpError(404, "Sponsor not found");
  const nextTier = await one(
    `SELECT tier_name, min_amount, judge_seats, booth_included FROM sponsor_tier
     WHERE min_amount > ? ORDER BY min_amount LIMIT 1`,
    [sponsor.min_amount],
  );
  const judges = await q(
    `SELECT j.account_id, CONCAT(u.first_name, ' ', u.last_name) AS name, u.email, j.job_title,
            COUNT(ja.assignment_id) AS assigned, COUNT(ja.score) AS scored, ROUND(AVG(ja.score), 1) AS avg_given
     FROM judge j
     JOIN user_account u           ON u.account_id = j.account_id
     LEFT JOIN judge_assignment ja ON ja.judge_id = j.account_id
     WHERE j.sponsor_id = ?
     GROUP BY j.account_id, u.first_name, u.last_name, u.email, j.job_title
     ORDER BY u.last_name`,
    [id],
  );
  const prizes = await q(
    `SELECT pz.prize_id, pz.prize_name, pz.placement, pz.cash_value, t.team_id, t.team_name,
            (SELECT GROUP_CONCAT(DISTINCT sc.name ORDER BY sc.name SEPARATOR ', ')
               FROM competitor c JOIN school sc ON sc.school_id = c.school_id WHERE c.team_id = t.team_id) AS schools
     FROM prize pz LEFT JOIN team t ON t.team_id = pz.winning_team_id
     WHERE pz.sponsor_id = ?
     ORDER BY pz.placement IS NULL, pz.placement, pz.cash_value DESC`,
    [id],
  );
  // Teams this sponsor's judges saw, ranked by the scores those judges gave.
  const teams = await q(
    `SELECT t.team_id, t.team_name, COUNT(ja.score) AS scores, ROUND(AVG(ja.score), 1) AS avg_score,
            (SELECT COUNT(*) FROM competitor c WHERE c.team_id = t.team_id) AS members,
            (SELECT GROUP_CONCAT(DISTINCT sc.name ORDER BY sc.name SEPARATOR ', ')
               FROM competitor c JOIN school sc ON sc.school_id = c.school_id WHERE c.team_id = t.team_id) AS schools
     FROM judge_assignment ja
     JOIN judge j        ON j.account_id = ja.judge_id
     JOIN presentation p ON p.presentation_id = ja.presentation_id
     JOIN team t         ON t.team_id = p.team_id
     WHERE j.sponsor_id = ? AND ja.score IS NOT NULL
     GROUP BY t.team_id, t.team_name
     ORDER BY avg_score DESC, scores DESC
     LIMIT 12`,
    [id],
  );
  return { sponsor, nextTier, judges, prizes, teams };
});

route("GET", "/api/organizers", async () => {
  const departments = await q(`
    SELECT d.department_id, d.department_name, d.description, COUNT(o.account_id) AS organizers
    FROM department d LEFT JOIN organizer o ON o.department_id = d.department_id
    GROUP BY d.department_id, d.department_name, d.description ORDER BY organizers DESC`);
  const organizers = await q(`
    SELECT o.account_id, CONCAT(u.first_name, ' ', u.last_name) AS name, u.email, o.position, d.department_name,
           COUNT(sh.shift_id) AS shifts,
           ROUND(COALESCE(SUM(TIMESTAMPDIFF(MINUTE, sh.start_time, sh.end_time)), 0) / 60, 1) AS hours
    FROM organizer o
    JOIN user_account u   ON u.account_id = o.account_id
    JOIN department d     ON d.department_id = o.department_id
    LEFT JOIN shift sh    ON sh.organizer_id = o.account_id
    GROUP BY o.account_id, u.first_name, u.last_name, u.email, o.position, d.department_name
    ORDER BY hours DESC`);
  // Organizers on shift during each hour of event day (coverage chart).
  const coverage = await q(`
    WITH RECURSIVE hours (h) AS (SELECT 7 UNION ALL SELECT h + 1 FROM hours WHERE h < 19)
    SELECT h AS hour, COUNT(sh.shift_id) AS on_shift
    FROM hours
    LEFT JOIN shift sh ON HOUR(sh.start_time) <= h AND HOUR(sh.end_time) > h
    GROUP BY h ORDER BY h`);
  const shifts = await q(`
    SELECT sh.shift_id, sh.shift_role, sh.start_time, sh.end_time,
           CONCAT(u.first_name, ' ', u.last_name) AS organizer, CONCAT(rm.building, ' ', rm.room_number) AS room
    FROM shift sh
    JOIN user_account u ON u.account_id = sh.organizer_id
    JOIN room rm        ON rm.room_id = sh.room_id
    ORDER BY sh.start_time, rm.building, rm.room_number
    LIMIT 200`);
  return { departments, organizers, coverage, shifts };
});

// The managerial-question queries from backend/queries/*.sql, run live.
// The host supplies the files (read from disk in Node, bundled as text in the Worker).
route("GET", "/api/reports", async () =>
  Promise.all(
    [...deps().reports]
      .sort((a, b) => a.file.localeCompare(b.file))
      .map(async ({ file, text }) => {
        const [first, ...rest] = text.split("\n");
        const sql = rest.join("\n").trim();
        return { id: file.replace(/\.sql$/, ""), title: first.replace(/^--\s*/, ""), sql, rows: await q(sql) };
      }),
  ),
);

const mysqlString = (s: string) => `'${s.replace(/\\/g, "\\\\").replace(/'/g, "''")}'`;

// Exact row count of every table (for the sign-in page). Table names come from
// information_schema, so they're safe to quote into the UNION.
route("GET", "/api/rows", async () => {
  const tables = await q<{ name: string }>(
    `SELECT table_name AS name FROM information_schema.tables
     WHERE table_schema = DATABASE() AND table_type = 'BASE TABLE' AND table_name NOT LIKE '\\_\\_%'
     ORDER BY table_name`,
  );
  if (!tables.length) return { total: 0, tables: [] };
  const sql = tables
    .map(({ name }) => `SELECT ${mysqlString(name)} AS name, COUNT(*) AS n FROM \`${name.replace(/`/g, "``")}\``)
    .join(" UNION ALL ");
  const counts = (await q<{ name: string; n: number }>(sql)).sort((x, y) => y.n - x.n);
  return { total: counts.reduce((sum, t) => sum + Number(t.n), 0), tables: counts };
});
route("GET", "/api/search", async ({ query }) => {
  const term = like(query.get("q")?.trim() || null);
  if (!term) return { teams: [], people: [], sponsors: [] };
  const [teams, people, sponsors] = await Promise.all([
    q(`SELECT team_id, team_name FROM team WHERE team_name LIKE ? ORDER BY team_name LIMIT 5`, [term]),
    q(
      `SELECT u.account_id, CONCAT(u.first_name, ' ', u.last_name) AS name,
              CASE WHEN c.account_id IS NOT NULL THEN 'competitor'
                   WHEN j.account_id IS NOT NULL THEN 'judge'
                   WHEN o.account_id IS NOT NULL THEN 'organizer'
                   WHEN sp.account_id IS NOT NULL THEN 'sponsor' END AS role,
              c.team_id
       FROM user_account u
       LEFT JOIN competitor c ON c.account_id = u.account_id
       LEFT JOIN judge j      ON j.account_id = u.account_id
       LEFT JOIN organizer o  ON o.account_id = u.account_id
       LEFT JOIN sponsor sp   ON sp.account_id = u.account_id
       WHERE CONCAT(u.first_name, ' ', u.last_name) LIKE ? OR u.email LIKE ?
       ORDER BY u.last_name LIMIT 6`,
      [term, term],
    ),
    q(`SELECT account_id AS sponsor_id, company_name FROM sponsor WHERE company_name LIKE ? ORDER BY company_name LIMIT 4`, [term]),
  ]);
  return { teams, people, sponsors };
});

// Dispatch -------------------------------------------------------------------

export type ApiResult = { status: number; data: unknown };

/** Runs the route matching method + pathname. Returns null if no route matches. */
export async function handleApi(
  req: { method: string; pathname: string; query: URLSearchParams; body: Row },
  d: ApiDeps,
): Promise<ApiResult | null> {
  const match = routes.find((r) => r.method === req.method && r.pattern.test(req.pathname));
  if (!match) return null;
  try {
    const params = req.pathname.match(match.pattern)!.slice(1);
    const data = await store.run(d, () => match.handler({ params, query: req.query, body: req.body }));
    return { status: 200, data };
  } catch (err) {
    const status = err instanceof HttpError ? err.status : 500;
    if (status === 500) console.error(err);
    return { status, data: { error: err instanceof Error ? err.message : String(err) } };
  }
}

/** Parses a JSON request body; throws HttpError(400) if it isn't JSON. */
export function parseBody(text: string): Row {
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    throw new HttpError(400, "Body must be JSON");
  }
}
