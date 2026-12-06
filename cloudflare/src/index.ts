/**
 * Western International Case Competition: Cloudflare Worker.
 * Static assets serve the React app; /api/* runs the shared routes in
 * backend/src/api.ts against the external MySQL through Hyperdrive.
 */
import { createConnection } from "mysql2/promise";
import { handleApi, HttpError, parseBody, type ReportFile } from "../../backend/src/api";
import q1 from "../../backend/queries/q1.sql";
import q2 from "../../backend/queries/q2.sql";
import q3 from "../../backend/queries/q3.sql";

// Add new files from backend/queries/ here too.
const reports: ReportFile[] = [
  { file: "q1.sql", text: q1 },
  { file: "q2.sql", text: q2 },
  { file: "q3.sql", text: q3 },
];

interface Env {
  HYPERDRIVE: Hyperdrive;
}

const json = (status: number, data: unknown) =>
  new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json" } });

export default {
  async fetch(request, env, ctx): Promise<Response> {
    const url = new URL(request.url);
    let conn: Awaited<ReturnType<typeof createConnection>> | undefined;
    try {
      const body = request.method === "POST" || request.method === "PUT" ? parseBody(await request.text()) : {};
      conn = await createConnection({
        host: env.HYPERDRIVE.host,
        port: env.HYPERDRIVE.port,
        user: env.HYPERDRIVE.user,
        password: env.HYPERDRIVE.password,
        database: env.HYPERDRIVE.database,
        disableEval: true, // required in Workers
        timezone: "Z",
        decimalNumbers: true,
      });
      await conn.query("SET time_zone = '+00:00'");
      const result = await handleApi(
        { method: request.method, pathname: url.pathname, query: url.searchParams, body },
        { db: conn, reports },
      );
      return result ? json(result.status, result.data) : json(404, { error: "Not found" });
    } catch (err) {
      console.error(err);
      return json(err instanceof HttpError ? err.status : 500, { error: err instanceof Error ? err.message : String(err) });
    } finally {
      if (conn) ctx.waitUntil(conn.end());
    }
  },
} satisfies ExportedHandler<Env>;
