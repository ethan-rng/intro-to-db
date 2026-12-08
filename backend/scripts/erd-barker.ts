/**
 * Draws an ERD in Barker (Oracle CASE*Method) notation from src/db/schema.ts.
 *   schemas/erd-barker.svg   the diagram
 *   schemas/erd-barker.png   same, rasterised (only if rsvg-convert is installed)
 *   schemas/erd-barker.md    every relationship written out as Barker sentences
 * No database connection needed. Run with: npm run db:erd
 *
 * What comes from schema.ts (automatic):
 *   entities, attributes (# unique identifier, * mandatory, o optional),
 *   relationships, cardinality (crow's foot = many; none when the FK is unique),
 *   child optionality (solid half when the FK is NOT NULL, dashed when nullable),
 *   UID bars (FK is part of the child's primary key) and supertype/subtype
 *   nesting (a table whose whole PK is an FK to another table's PK).
 *
 * What comes from the CONFIG section below (diagram-specific):
 *   where each entity sits on the grid, how lines are routed, and the
 *   relationship phrases ("enrolled at" / "attended by"). Anything not listed
 *   still gets drawn: unplaced entities go in an extra row at the bottom and
 *   unnamed relationships get generic phrases.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { is } from "drizzle-orm";
import { getTableConfig, MySqlTable } from "drizzle-orm/mysql-core";
import * as schema from "../src/db/schema";

// ===========================================================================
// CONFIG
// ===========================================================================

const TITLE = "Western International Case Competition — Entity Relationship Diagram (Barker Notation)";

// Draw subtypes nested inside their supertype (true), or as separate boxes
// joined by a 1:1 identifying relationship (false).
const NEST_SUBTYPES = false;

// [column, row] on the grid. Layout chosen so no lines cross.
const LAYOUT: Record<string, [number, number]> = {
  department: [1, 0],
  organizer: [2, 0],
  shift: [3, 0],
  user_account: [2, 1],
  school: [0, 2],
  competitor: [1, 2],
  sponsor_tier: [2, 2],
  sponsor: [3, 2],
  judge: [4, 2],
  team: [1, 3],
  prize: [3, 3],
  judge_assignment: [4, 3],
  presentation: [4, 4],
  room: [5, 4],
  legend: [0, 5],
  round: [3, 5],
  penalty: [4, 5],
};

type Side = "left" | "right" | "top" | "bottom";
type Route = {
  exit: Side; // side of the child (FK) entity the line leaves from
  enter: Side; // side of the parent entity it arrives at
  exitAt?: number; // 0..1 along that side (default: aligned / centre)
  enterAt?: number;
  lane?: { col?: number; row?: number; offset?: number }; // run the middle leg in the gap after this column / row
};

// Relationship phrases, keyed by "child_table.fk_column".
// Read as: "Each <child> must/may be <child phrase> one and only one <parent>"
//          "Each <parent> must/may be <parent phrase> one or more <child>s"
// parentMust: every parent row must have at least one child (solid parent half).
type Rel = { child: string; parent: string; parentMust?: boolean; route?: Route; flipLabels?: boolean };
const RELATIONSHIPS: Record<string, Rel> = {
  "organizer.account_id": { child: "identified by", parent: "registered as" },
  "competitor.account_id": { child: "identified by", parent: "registered as", route: { exit: "top", enter: "left" } },
  "judge.account_id": { child: "identified by", parent: "registered as", route: { exit: "top", enter: "right", enterAt: 0.3 } },
  "sponsor.account_id": { child: "identified by", parent: "registered as", route: { exit: "top", enter: "right", enterAt: 0.75 } },
  "competitor.school_id": { child: "enrolled at", parent: "attended by" },
  "competitor.team_id": { child: "a member of", parent: "made up of", parentMust: true },
  "organizer.department_id": { child: "assigned to", parent: "staffed by" },
  "shift.organizer_id": { child: "worked by", parent: "scheduled for" },
  "shift.room_id": { child: "located in", parent: "the location of", route: { exit: "right", enter: "top" } },
  "sponsor.tier_id": { child: "classified as", parent: "the level of" },
  "judge.sponsor_id": { child: "employed by", parent: "the employer of" },
  "prize.sponsor_id": { child: "funded by", parent: "the funder of" },
  "prize.winning_team_id": { child: "won by", parent: "the winner of" },
  "presentation.team_id": { child: "given by", parent: "the presenter of", route: { exit: "left", exitAt: 0.35, enter: "bottom" } },
  "presentation.room_id": { child: "held in", parent: "the venue for" },
  "presentation.round_id": {
    child: "part of",
    parent: "made up of",
    parentMust: true,
    route: { exit: "left", exitAt: 0.8, enter: "top" },
  },
  "penalty.presentation_id": { child: "applied to", parent: "subject to" },
  "judge_assignment.presentation_id": { child: "an evaluation of", parent: "evaluated through" },
  "judge_assignment.judge_id": { child: "performed by", parent: "responsible for" },
};

// ===========================================================================
// Read the schema
// ===========================================================================

type Config = ReturnType<typeof getTableConfig>;
const tables: Config[] = (Object.values(schema) as unknown[])
  .filter((x): x is MySqlTable => is(x, MySqlTable))
  .map((t) => getTableConfig(t));

const pkCols = (t: Config) =>
  new Set([
    ...t.columns.filter((c) => c.primary).map((c) => c.name),
    ...t.primaryKeys.flatMap((pk) => pk.columns.map((c) => c.name)),
  ]);
const sameSet = (a: Set<string>, b: string[]) => a.size === b.length && b.every((x) => a.has(x));

type Relationship = {
  key: string;
  child: string;
  parent: string;
  cols: string[];
  childMust: boolean;
  parentMust: boolean;
  oneToOne: boolean;
  identifying: boolean;
  subtype: boolean;
  childPhrase: string;
  parentPhrase: string;
  route?: Route;
  flipLabels?: boolean;
};

const relationships: Relationship[] = tables.flatMap((t) =>
  t.foreignKeys.map((fk) => {
    const ref = fk.reference();
    const cols = ref.columns.map((c) => c.name);
    const parent = getTableConfig(ref.foreignTable as MySqlTable);
    const childPk = pkCols(t);
    const uniques = [
      ...t.columns.filter((c) => c.isUnique).map((c) => [c.name]),
      ...t.uniqueConstraints.map((u) => u.columns.map((c) => c.name)),
    ];
    const subtype = sameSet(childPk, cols) && sameSet(pkCols(parent), ref.foreignColumns.map((c) => c.name));
    const key = `${t.name}.${cols.join(",")}`;
    const cfg = RELATIONSHIPS[key];
    return {
      key,
      child: t.name,
      parent: parent.name,
      cols,
      childMust: cols.every((n) => t.columns.find((c) => c.name === n)!.notNull),
      parentMust: cfg?.parentMust ?? false,
      oneToOne: sameSet(childPk, cols) || uniques.some((u) => sameSet(new Set(u), cols)),
      identifying: !(subtype && NEST_SUBTYPES) && cols.some((c) => childPk.has(c)),
      subtype,
      childPhrase: cfg?.child ?? "for",
      parentPhrase: cfg?.parent ?? "the subject of",
      route: cfg?.route,
      flipLabels: cfg?.flipLabels,
    };
  }),
);

const nested = (r: Relationship) => r.subtype && NEST_SUBTYPES;
const supertypeOf = new Map(relationships.filter(nested).map((r) => [r.child, r.parent]));
const subtypesOf = (name: string) => tables.filter((t) => supertypeOf.get(t.name) === name).map((t) => t.name);
const fkColsOf = (name: string) => new Set(relationships.filter((r) => r.child === name).flatMap((r) => r.cols));

// ===========================================================================
// Measuring text (no DOM here, so approximate Helvetica widths)
// ===========================================================================

const FONT = "Helvetica, Arial, sans-serif";
function textWidth(s: string, size: number, bold = false): number {
  let w = 0;
  for (const ch of s) {
    if ("iljtf.,:;'!|[]() ".includes(ch)) w += 0.3;
    else if ("mwMW".includes(ch)) w += 0.86;
    else if (ch === "#") w += 0.56;
    else if (ch >= "A" && ch <= "Z") w += bold ? 0.72 : 0.67;
    else w += 0.56;
  }
  return w * size * (bold ? 1.04 : 1);
}

// ===========================================================================
// Entity boxes
// ===========================================================================

const NAME_SIZE = 13;
const ATTR_SIZE = 12;
const LINE = 18;
const PAD = 12;
const HEADER = 30; // name band height
const NEST = 16; // supertype padding around subtypes

const display = (col: string) => col; // keep underscores, as in the schema
const entityName = (t: string) => t.toUpperCase();

type Attr = { sym: "#" | "*" | "o"; text: string };
function attributes(t: Config): Attr[] {
  const pk = pkCols(t);
  const fks = fkColsOf(t.name);
  const rank = { "#": 0, "*": 1, o: 2 };
  return t.columns
    .filter((c) => !fks.has(c.name)) // Barker: relationships stand in for FKs
    .map((c): Attr => ({ sym: pk.has(c.name) ? "#" : c.notNull ? "*" : "o", text: display(c.name) }))
    .sort((a, b) => rank[a.sym] - rank[b.sym]);
}

type Box = { x: number; y: number; w: number; h: number };
const byName = new Map(tables.map((t) => [t.name, t]));

// Natural size of a plain entity (or, for a supertype, of its header block).
function natural(name: string): { w: number; h: number; cols: Attr[][] } {
  const t = byName.get(name)!;
  const attrs = attributes(t);
  const isSuper = subtypesOf(name).length > 0;
  // Supertypes flow their attributes into two columns to stay compact.
  const split = isSuper && attrs.length > 5 ? Math.ceil(attrs.length / 2) : attrs.length;
  const cols = split < attrs.length ? [attrs.slice(0, split), attrs.slice(split)] : [attrs];
  const colW = cols.map((c) => Math.max(0, ...c.map((a) => textWidth(`${a.sym}  ${a.text}`, ATTR_SIZE))));
  const w = Math.max(textWidth(entityName(name), NAME_SIZE, true), colW.reduce((a, b) => a + b, 0) + (cols.length - 1) * 24) + PAD * 2;
  const h = HEADER + Math.max(...cols.map((c) => c.length)) * LINE + (attrs.length ? 8 : 0);
  return { w: Math.ceil(w), h, cols };
}

// ===========================================================================
// Grid layout
// ===========================================================================

const COL_GAP = 150;
const ROW_GAP = 76;
const MARGIN = 40;
const TITLE_H = 44;

const LEGEND = { w: 270, h: 228 };
const topLevel = tables.filter((t) => !supertypeOf.has(t.name)).map((t) => t.name);
const placed = new Map<string, [number, number]>();
for (const [k, v] of Object.entries(LAYOUT)) if (k === "legend" || byName.has(k)) placed.set(k, v);
// Anything new in the schema that isn't in LAYOUT goes in an extra bottom row.
const maxRow = Math.max(...[...placed.values()].map(([, r]) => r));
let spill = 0;
for (const t of tables.map((t) => t.name)) if (!placed.has(t)) placed.set(t, [spill++, maxRow + 1]);

const nCols = Math.max(...[...placed.values()].map(([c]) => c)) + 1;
const nRows = Math.max(...[...placed.values()].map(([, r]) => r)) + 1;
const colW = Array(nCols).fill(0);
const rowH = Array(nRows).fill(0);

const sizeOf = (name: string) => (name === "legend" ? LEGEND : natural(name));
for (const [name, [c, r]] of placed) {
  const s = sizeOf(name);
  const isSub = supertypeOf.has(name);
  colW[c] = Math.max(colW[c], s.w + (isSub ? NEST * 2 : 0));
  rowH[r] = Math.max(rowH[r], s.h);
}
const colX: number[] = [];
const rowY: number[] = [];
colW.reduce((x, w, i) => ((colX[i] = x), x + w + COL_GAP), MARGIN);
// A row holding only supertype headers sits tight against the subtypes below it.
const headerOnly = (r: number) => [...placed].filter(([, [, row]]) => row === r).every(([n]) => subtypesOf(n).length > 0);
rowH.reduce((y, h, i) => ((rowY[i] = y), y + h + (headerOnly(i) ? 8 : ROW_GAP)), MARGIN + TITLE_H);

const boxes = new Map<string, Box>();
for (const [name, [c, r]] of placed) {
  if (subtypesOf(name).length > 0) continue; // supertypes are sized after their subtypes
  const s = sizeOf(name);
  const w = supertypeOf.has(name) ? colW[c] - NEST * 2 : s.w;
  boxes.set(name, { x: colX[c] + (colW[c] - w) / 2, y: rowY[r] + (rowH[r] - s.h) / 2, w, h: s.h });
}
for (const name of topLevel.filter((n) => subtypesOf(n).length > 0)) {
  const [c, r] = placed.get(name)!;
  const inner = subtypesOf(name).map((s) => boxes.get(s)!);
  const bottom = Math.max(...inner.map((b) => b.y + b.h)) + NEST;
  boxes.set(name, { x: colX[c], y: rowY[r], w: colW[c], h: bottom - rowY[r] });
}

const width = colX[nCols - 1]! + colW[nCols - 1] + MARGIN;
const height = rowY[nRows - 1]! + rowH[nRows - 1] + ROW_GAP / 2 + MARGIN;

// ===========================================================================
// Relationship routing
// ===========================================================================

type P = { x: number; y: number };
const gutterX = (col: number) => colX[col]! + colW[col] + COL_GAP / 2;
const gutterY = (row: number) => rowY[row]! + rowH[row] + ROW_GAP / 2;
const horizontal = (s: Side) => s === "left" || s === "right";

function sidePoint(b: Box, side: Side, at: number): P {
  switch (side) {
    case "left": return { x: b.x, y: b.y + b.h * at };
    case "right": return { x: b.x + b.w, y: b.y + b.h * at };
    case "top": return { x: b.x + b.w * at, y: b.y };
    case "bottom": return { x: b.x + b.w * at, y: b.y + b.h };
  }
}

function defaultRoute(a: Box, b: Box): Route {
  const overlapY = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  const overlapX = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  if (overlapY > 10) return a.x < b.x ? { exit: "right", enter: "left" } : { exit: "left", enter: "right" };
  if (overlapX > 10) return a.y < b.y ? { exit: "bottom", enter: "top" } : { exit: "top", enter: "bottom" };
  return { exit: a.x < b.x ? "right" : "left", enter: a.y < b.y ? "top" : "bottom" };
}

function route(r: Relationship): P[] {
  const a = boxes.get(r.child)!;
  const b = boxes.get(r.parent)!;
  const rt = r.route ?? defaultRoute(a, b);
  let exitAt = rt.exitAt;
  let enterAt = rt.enterAt;
  // Opposite sides with no explicit position: line up for a straight line.
  if (horizontal(rt.exit) && horizontal(rt.enter)) {
    const lo = Math.max(a.y, b.y);
    const hi = Math.min(a.y + a.h, b.y + b.h);
    const y = hi > lo ? (lo + hi) / 2 : null;
    if (y !== null) {
      exitAt ??= (y - a.y) / a.h;
      enterAt ??= (y - b.y) / b.h;
    }
  } else if (!horizontal(rt.exit) && !horizontal(rt.enter)) {
    const lo = Math.max(a.x, b.x);
    const hi = Math.min(a.x + a.w, b.x + b.w);
    const x = hi > lo ? (lo + hi) / 2 : null;
    if (x !== null && rt.exit !== rt.enter) {
      exitAt ??= (x - a.x) / a.w;
      enterAt ??= (x - b.x) / b.w;
    }
  }
  const p0 = sidePoint(a, rt.exit, exitAt ?? 0.5);
  const p1 = sidePoint(b, rt.enter, enterAt ?? 0.5);
  const off = rt.lane?.offset ?? 0;
  if (horizontal(rt.exit) && horizontal(rt.enter)) {
    if (Math.abs(p0.y - p1.y) < 0.5) return [p0, { x: p1.x, y: p0.y }];
    const mx = (rt.lane?.col !== undefined ? gutterX(rt.lane.col) : (p0.x + p1.x) / 2) + off;
    return [p0, { x: mx, y: p0.y }, { x: mx, y: p1.y }, p1];
  }
  if (!horizontal(rt.exit) && !horizontal(rt.enter)) {
    if (Math.abs(p0.x - p1.x) < 0.5) return [p0, { x: p0.x, y: p1.y }];
    const my = (rt.lane?.row !== undefined ? gutterY(rt.lane.row) : (p0.y + p1.y) / 2) + off;
    return [p0, { x: p0.x, y: my }, { x: p1.x, y: my }, p1];
  }
  return horizontal(rt.exit) ? [p0, { x: p1.x, y: p0.y }, p1] : [p0, { x: p0.x, y: p1.y }, p1];
}

// Split a polyline at half its length (Barker: each half shows one side's optionality).
function splitHalf(pts: P[]): [P[], P[]] {
  const segLen = pts.slice(1).map((p, i) => Math.hypot(p.x - pts[i]!.x, p.y - pts[i]!.y));
  let remaining = segLen.reduce((a, b) => a + b, 0) / 2;
  for (let i = 0; i < segLen.length; i++) {
    if (remaining <= segLen[i]!) {
      const t = remaining / segLen[i]!;
      const a = pts[i]!;
      const b = pts[i + 1]!;
      const m = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
      return [[...pts.slice(0, i + 1), m], [m, ...pts.slice(i + 1)]];
    }
    remaining -= segLen[i]!;
  }
  return [pts, [pts[pts.length - 1]!]];
}

// ===========================================================================
// SVG drawing
// ===========================================================================

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const f = (n: number) => +n.toFixed(1);
const poly = (pts: P[], cls: string) => `<polyline class="${cls}" points="${pts.map((p) => `${f(p.x)},${f(p.y)}`).join(" ")}"/>`;
const unit = (a: P, b: P) => {
  const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  return { x: (b.x - a.x) / d, y: (b.y - a.y) / d };
};

// Crow's foot (many) and/or UID bar at endpoint p, line heading away along d.
function endMarks(p: P, d: P, crow: boolean, uid: boolean): string {
  const n = { x: -d.y, y: d.x };
  const out: string[] = [];
  if (crow) {
    const q = { x: p.x + d.x * 15, y: p.y + d.y * 15 };
    for (const k of [-1, 0, 1]) out.push(`<line class="mark" x1="${f(q.x)}" y1="${f(q.y)}" x2="${f(p.x + n.x * 9 * k)}" y2="${f(p.y + n.y * 9 * k)}"/>`);
  }
  if (uid) {
    const c = { x: p.x + d.x * (crow ? 22 : 10), y: p.y + d.y * (crow ? 22 : 10) };
    out.push(`<line class="mark" x1="${f(c.x + n.x * 9)}" y1="${f(c.y + n.y * 9)}" x2="${f(c.x - n.x * 9)}" y2="${f(c.y - n.y * 9)}"/>`);
  }
  return out.join("");
}

// Relationship phrase next to an endpoint: above/below a horizontal line,
// right/left of a vertical one. `side` 1 or -1 picks which.
function phrase(p: P, d: P, text: string, side: 1 | -1): string {
  if (Math.abs(d.x) > 0.5) {
    const x = p.x + d.x * 26;
    const y = side === 1 ? p.y - 6 : p.y + 14;
    return `<text class="rel" x="${f(x)}" y="${f(y)}" text-anchor="${d.x > 0 ? "start" : "end"}">${esc(text)}</text>`;
  }
  const x = p.x + (side === 1 ? 7 : -7);
  const y = p.y + d.y * 30 + (d.y > 0 ? 4 : 4);
  return `<text class="rel" x="${f(x)}" y="${f(y)}" text-anchor="${side === 1 ? "start" : "end"}">${esc(text)}</text>`;
}

function drawRelationship(r: Relationship): string {
  const pts = route(r);
  const [childHalf, parentHalf] = splitHalf(pts);
  const c0 = pts[0]!;
  const cd = unit(c0, pts[1]!);
  const p0 = pts[pts.length - 1]!;
  const pd = unit(p0, pts[pts.length - 2]!);
  const s: 1 | -1 = r.flipLabels ? -1 : 1;
  return [
    `<g class="relationship" data-fk="${esc(r.key)}">`,
    poly(childHalf, r.childMust ? "line" : "line dashed"),
    poly(parentHalf, r.parentMust ? "line" : "line dashed"),
    endMarks(c0, cd, !r.oneToOne, r.identifying),
    phrase(c0, cd, r.childPhrase, s),
    phrase(p0, pd, r.parentPhrase, (-s) as 1 | -1),
    "</g>",
  ].join("");
}

function drawEntity(name: string, sub = false): string {
  const b = boxes.get(name)!;
  const { cols } = natural(name);
  const isSuper = subtypesOf(name).length > 0;
  const out = [
    `<g class="entity" data-table="${name}">`,
    `<rect class="${isSuper ? "super" : sub ? "sub" : "box"}" x="${f(b.x)}" y="${f(b.y)}" width="${f(b.w)}" height="${f(b.h)}" rx="14"/>`,
    `<text class="name" x="${f(b.x + PAD)}" y="${f(b.y + 20)}">${esc(entityName(name))}</text>`,
  ];
  let x = b.x + PAD;
  for (const col of cols) {
    col.forEach((a, i) => {
      const y = b.y + HEADER + 10 + i * LINE;
      out.push(`<text class="attr" x="${f(x)}" y="${f(y)}"><tspan class="sym">${a.sym}</tspan>  ${esc(a.text)}</text>`);
    });
    x += Math.max(...col.map((a) => textWidth(`${a.sym}  ${a.text}`, ATTR_SIZE))) + 24;
  }
  for (const s of subtypesOf(name)) out.push(drawEntity(s, true));
  out.push("</g>");
  return out.join("");
}

function drawLegend(): string {
  const [c, r] = placed.get("legend")!;
  const x = colX[c]! + (colW[c] - LEGEND.w) / 2;
  const y = rowY[r]! + (rowH[r] - LEGEND.h) / 2;
  const row = (i: number) => y + 46 + i * 22;
  const sample = (i: number, cls: string, crow: boolean, uid = false) => {
    const yy = row(i) - 4;
    return `<line class="${cls}" x1="${x + 16}" y1="${yy}" x2="${x + 76}" y2="${yy}"/>` + endMarks({ x: x + 76, y: yy }, { x: -1, y: 0 }, crow, uid);
  };
  const text = (i: number, s: string) => `<text class="legend" x="${x + 90}" y="${row(i)}">${esc(s)}</text>`;
  return [
    `<g class="legend-box">`,
    `<rect class="legend-bg" x="${x}" y="${y}" width="${LEGEND.w}" height="${LEGEND.h}" rx="8"/>`,
    `<text class="name" x="${x + 16}" y="${y + 24}">LEGEND</text>`,
    sample(0, "line", false), text(0, "must be (mandatory)"),
    sample(1, "line dashed", false), text(1, "may be (optional)"),
    sample(2, "line", true), text(2, "one or more"),
    sample(3, "line", false), text(3, "one and only one"),
    sample(4, "line", false, true), text(4, "part of unique identifier"),
    `<text class="legend" x="${x + 16}" y="${row(5)}"><tspan class="sym">#</tspan> unique identifier   <tspan class="sym">*</tspan> mandatory   <tspan class="sym">o</tspan> optional</text>`,
    `<text class="legend" x="${x + 16}" y="${row(6)}">${NEST_SUBTYPES ? "Box inside a box = subtype of supertype" : "1:1 with bar = subtype / role of account"}</text>`,
    `<text class="legend" x="${x + 16}" y="${row(7)}">Read: Each A must/may be phrase B</text>`,
    "</g>",
  ].join("");
}

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${f(width)}" height="${f(height)}" viewBox="0 0 ${f(width)} ${f(height)}">
<style>
  text { font-family: ${FONT}; fill: #1f2933; }
  .title { font-size: 18px; font-weight: 700; }
  .name { font-size: ${NAME_SIZE}px; font-weight: 700; letter-spacing: 0.3px; }
  .attr { font-size: ${ATTR_SIZE}px; }
  .sym { font-weight: 700; fill: #b4462b; }
  .rel { font-size: 10.5px; font-style: italic; fill: #52606d; }
  .legend { font-size: 11.5px; }
  .box { fill: #fff8e1; stroke: #33404d; stroke-width: 1.4; }
  .super { fill: #eaf2fb; stroke: #33404d; stroke-width: 1.6; }
  .sub { fill: #fff8e1; stroke: #33404d; stroke-width: 1.2; }
  .legend-bg { fill: #ffffff; stroke: #9aa5b1; stroke-width: 1; }
  .line { fill: none; stroke: #33404d; stroke-width: 1.4; }
  .dashed { stroke-dasharray: 7 5; }
  .mark { stroke: #33404d; stroke-width: 1.4; }
</style>
<rect width="100%" height="100%" fill="#ffffff"/>
<text class="title" x="${MARGIN}" y="${MARGIN + 6}">${esc(TITLE)}</text>
${drawLegend()}
${topLevel.map((n) => drawEntity(n)).join("\n")}
${relationships.filter((r) => !nested(r)).map(drawRelationship).join("\n")}
</svg>
`;

// ===========================================================================
// Relationship sentences
// ===========================================================================

const plural = (s: string) => (/(s|sh|ch|x)$/i.test(s) ? `${s}ES` : /[^aeiou]y$/i.test(s) ? `${s.slice(0, -1)}IES` : `${s}S`);
const sentences = relationships.map((r) => {
  const C = entityName(r.child);
  const Pn = entityName(r.parent);
  if (nested(r)) return `- Each **${C}** is a **${Pn}** (subtype).`;
  const many = r.oneToOne ? `one and only one ${C}` : `one or more ${plural(C)}`;
  return [
    `- Each **${C}** ${r.childMust ? "must" : "may"} be ${r.childPhrase} one and only one **${Pn}**.`,
    `- Each **${Pn}** ${r.parentMust ? "must" : "may"} be ${r.parentPhrase} ${many.replace(/^(one and only one|one or more) (.+)$/, "$1 **$2**")}.`,
    ...(r.subtype ? [`- (${C} is a subtype of ${Pn}.)`] : []),
  ].join("\n");
});
const md = `# ${TITLE}\n\nGenerated by scripts/erd-barker.ts from src/db/schema.ts. Do not edit by hand; run \`npm run db:erd\`.\n\n![ERD](erd-barker.svg)\n\n## Relationships\n\n${sentences.join("\n\n")}\n`;

// ===========================================================================
// Write files
// ===========================================================================

const OUT = "schemas";
mkdirSync(OUT, { recursive: true });
writeFileSync(`${OUT}/erd-barker.svg`, svg);
writeFileSync(`${OUT}/erd-barker.md`, md);
console.log(`Wrote ${OUT}/erd-barker.svg and ${OUT}/erd-barker.md (${tables.length} entities, ${relationships.length} relationships)`);
try {
  execFileSync("rsvg-convert", ["--zoom", "2", "-o", `${OUT}/erd-barker.png`, `${OUT}/erd-barker.svg`], { stdio: "ignore" });
  console.log(`Wrote ${OUT}/erd-barker.png`);
} catch {
  console.log("Skipped PNG (install librsvg for rsvg-convert, or open the SVG in a browser and export).");
}
