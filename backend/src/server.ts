/**
 * Node host for the JSON API (the routes live in src/api.ts).
 * Run with: npm run api   (listens on http://localhost:3001)
 *
 * MySQL is always a separate server, given by DATABASE_URL. When STATIC_DIR
 * is set (the Docker image), the built frontend is served from "/" too.
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join, normalize } from "node:path";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import mysql from "mysql2/promise";
import { handleApi, HttpError, parseBody, type ReportFile } from "./api";
import { env } from "./env";

const PORT = Number(process.env.API_PORT ?? 3001);
const STATIC_DIR = process.env.STATIC_DIR;

const pool = mysql.createPool({
  uri: env.DATABASE_URL,
  connectionLimit: 10,
  timezone: "Z",
  decimalNumbers: true, // DECIMAL / SUM / AVG come back as numbers, not strings
  multipleStatements: false,
});
pool.pool.on("connection", (conn) => {
  conn.query("SET time_zone = '+00:00'");
});

const QUERY_DIR = new URL("../queries/", import.meta.url);
const reports: ReportFile[] = readdirSync(QUERY_DIR)
  .filter((f) => f.endsWith(".sql"))
  .map((file) => ({ file, text: readFileSync(new URL(file, QUERY_DIR), "utf8") }));

async function readBody(req: IncomingMessage) {
  if (req.method !== "POST" && req.method !== "PUT") return {};
  const chunks: Buffer[] = [];
  for await (const c of req) chunks.push(c as Buffer);
  return parseBody(Buffer.concat(chunks).toString("utf8"));
}

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".json": "application/json",
  ".woff2": "font/woff2",
};

/** Serves the built frontend (STATIC_DIR) for non-API GET requests. Returns false if not handled. */
function serveStatic(pathname: string, res: ServerResponse): boolean {
  if (!STATIC_DIR) return false;
  const rel = normalize(decodeURIComponent(pathname)).replace(/^(\.\.[/\\])+/, "");
  let file = join(STATIC_DIR, rel);
  if (!file.startsWith(STATIC_DIR) || !existsSync(file) || statSync(file).isDirectory()) {
    file = join(STATIC_DIR, "index.html"); // hash router: everything else is the app shell
  }
  const hashed = /\/assets\/.+-[A-Za-z0-9_-]{8}\.(js|css|svg)$/.test(file); // Vite's content-hashed bundles
  res.writeHead(200, {
    "Content-Type": MIME[extname(file)] ?? "application/octet-stream",
    "Cache-Control": hashed ? "public, max-age=31536000, immutable" : "no-cache",
  });
  res.end(readFileSync(file));
  return true;
}

function send(res: ServerResponse, status: number, data: unknown) {
  res.writeHead(status, { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" });
  res.end(JSON.stringify(data));
}

createServer(async (req, res) => {
  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET,POST,DELETE,OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    });
    return res.end();
  }
  const url = new URL(req.url ?? "/", "http://localhost");
  try {
    const result = await handleApi(
      { method: req.method ?? "GET", pathname: url.pathname, query: url.searchParams, body: await readBody(req) },
      { db: pool, reports },
    );
    if (result) return send(res, result.status, result.data);
    if (req.method === "GET" && !url.pathname.startsWith("/api/") && serveStatic(url.pathname, res)) return;
    send(res, 404, { error: "Not found" });
  } catch (err) {
    send(res, err instanceof HttpError ? err.status : 500, { error: err instanceof Error ? err.message : String(err) });
  }
}).listen(PORT, "0.0.0.0", () => console.log(`API listening on http://localhost:${PORT}`));
