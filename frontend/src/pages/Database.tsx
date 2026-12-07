import { useEffect, useMemo, useState, type ReactNode } from "react";
import { ArrowLeft, Download, ExternalLink, FileCode2, Network, Sprout } from "lucide-react";
import erdUrl from "../../../backend/schemas/erd-barker.svg?url";
import erdPngUrl from "../../../backend/schemas/erd-barker.png?url";
import schemaSql from "../../../backend/schemas/schema.sql?raw";
// seed.sql is ~480 KB, so it is fetched only when its tab opens instead of being bundled.
import seedUrl from "../../../backend/schemas/seed.sql?url";
import { BrandName, Logo } from "../Layout";
import { SqlBlock } from "../sql";
import { ErrorBox, Loading, num } from "../ui";

export type DbTab = "erd" | "schema" | "seed";

const TABS: { id: DbTab; label: string; file: string; icon: typeof Network; blurb: string }[] = [
  { id: "erd", label: "ERD", file: "erd-barker.svg", icon: Network, blurb: "Entities, attributes and relationships in Barker notation." },
  { id: "schema", label: "Schema", file: "schema.sql", icon: FileCode2, blurb: "CREATE TABLE statements, keys and constraints for every table." },
  { id: "seed", label: "Seed data", file: "seed.sql", icon: Sprout, blurb: "INSERT statements for every row the database starts with." },
];

const linkCls = "inline-flex items-center gap-1.5 text-[13px] font-medium text-action no-underline hover:underline";

/** The database design: ERD, schema.sql and seed.sql, one tab each. */
export function Database({ tab, onTab }: { tab: DbTab; onTab: (t: DbTab) => void }) {
  return (
    <>
      <div className="mb-6">
        <h1 className="m-0 text-[26px] font-semibold tracking-[-0.01em] text-ink">Database</h1>
        <p className="m-0 mt-1 max-w-3xl text-sm text-ink-muted">
          How the competition's MySQL database is built: the entity relationship diagram, the SQL that creates every table, and the SQL that loads the data. Everyone who signs in has a{" "}
          <code className="font-mono text-[13px]">user_account</code>; competitors, organizers, judges and sponsors are subtypes of it.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-px border border-line bg-line sm:grid-cols-3" role="tablist" aria-label="Database files">
        {TABS.map(({ id, label, file, icon: Icon, blurb }) => {
          const active = id === tab;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onTab(id)}
              className={`relative flex flex-col items-start gap-1 px-5 py-4 text-left transition-colors ${active ? "bg-action-soft" : "bg-surface hover:bg-sunken"}`}
            >
              {active && <span className="absolute inset-x-0 bottom-0 h-[3px] bg-action" />}
              <span className="flex items-center gap-2">
                <Icon className={`size-4 ${active ? "text-action" : "text-ink-muted"}`} />
                <span className={`text-[15px] font-semibold ${active ? "text-action" : "text-ink"}`}>{label}</span>
                <span className="font-mono text-2xs text-ink-faint">{file}</span>
              </span>
              <span className="text-[12.5px] leading-snug text-ink-muted">{blurb}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-5">
        {tab === "erd" && <ErdTab />}
        {tab === "schema" && <SchemaTab />}
        {tab === "seed" && <SeedTab />}
      </div>
    </>
  );
}

function FileBar({ path, children }: { path: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
      <span className="font-mono text-[12.5px] text-ink-muted">{path}</span>
      <div className="flex items-center gap-4">{children}</div>
    </div>
  );
}

function ErdTab() {
  return (
    <div className="border border-line bg-surface">
      <FileBar path="backend/schemas/erd-barker.svg">
        <a href={erdUrl} target="_blank" rel="noreferrer" className={linkCls}>
          Open full size <ExternalLink className="size-3.5" />
        </a>
        <a href={erdPngUrl} download="erd-barker.png" className={linkCls}>
          PNG <Download className="size-3.5" />
        </a>
        <a href={erdUrl} download="erd-barker.svg" className={linkCls}>
          SVG <Download className="size-3.5" />
        </a>
      </FileBar>
      <div className="overflow-auto bg-white">
        <img src={erdUrl} alt="Entity relationship diagram of the competition database" className="block w-full min-w-[900px]" />
      </div>
    </div>
  );
}

function SchemaTab() {
  const tables = (schemaSql.match(/^CREATE TABLE/gm) ?? []).length;
  return (
    <div className="border border-line bg-surface">
      <FileBar path={`backend/schemas/schema.sql · ${tables} tables`}>
        <a href={`data:text/plain;charset=utf-8,${encodeURIComponent(schemaSql)}`} download="schema.sql" className={linkCls}>
          Download <Download className="size-3.5" />
        </a>
      </FileBar>
      <SqlBlock sql={schemaSql} />
    </div>
  );
}

type Section = { name: string; rows: number; sql: string };

/** Splits seed.sql on its "-- table (N rows)" headers so one table is shown at a time. */
function parseSeed(text: string): { preamble: string; sections: Section[] } {
  const parts = text.split(/^(?=-- \w+ \(\d+ rows\)$)/m);
  const sections: Section[] = [];
  let preamble = "";
  for (const part of parts) {
    const m = part.match(/^-- (\w+) \((\d+) rows\)$/m);
    if (m && part.startsWith("-- " + m[1])) sections.push({ name: m[1]!, rows: Number(m[2]), sql: part.replace(/\n*SET FOREIGN_KEY_CHECKS = 1;\s*$/, "").trimEnd() });
    else preamble += part;
  }
  return { preamble: preamble.trim(), sections };
}

function SeedTab() {
  const [text, setText] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [table, setTable] = useState<string | null>(null);
  const load = () => {
    setError(null);
    fetch(seedUrl)
      .then((r) => (r.ok ? r.text() : Promise.reject(new Error(`seed.sql: HTTP ${r.status}`))))
      .then(setText)
      .catch((e: Error) => setError(e.message));
  };
  useEffect(load, []);
  const seed = useMemo(() => (text ? parseSeed(text) : null), [text]);

  if (error) return <ErrorBox message={error} onRetry={load} />;
  if (!seed) return <Loading label="Loading seed.sql…" />;
  const total = seed.sections.reduce((t, s) => t + s.rows, 0);
  const current = seed.sections.find((s) => s.name === table) ?? seed.sections[0]!;

  return (
    <div className="border border-line bg-surface">
      <FileBar path={`backend/schemas/seed.sql · ${num(total)} rows in ${seed.sections.length} tables`}>
        <a href={seedUrl} download="seed.sql" className={linkCls}>
          Download <Download className="size-3.5" />
        </a>
      </FileBar>
      <div className="grid grid-cols-1 md:grid-cols-[220px_minmax(0,1fr)]">
        <nav aria-label="Seeded tables" className="border-b border-line py-2 md:border-b-0 md:border-r">
          <div className="px-4 pb-1 pt-1 text-2xs font-semibold uppercase tracking-[0.08em] text-ink-faint">Insert order</div>
          {seed.sections.map((s) => {
            const active = s.name === current.name;
            return (
              <button
                key={s.name}
                type="button"
                onClick={() => setTable(s.name)}
                aria-current={active ? "true" : undefined}
                className={`relative flex w-full items-baseline justify-between gap-2 px-4 py-1.5 text-left transition-colors ${active ? "bg-action-soft" : "hover:bg-sunken"}`}
              >
                {active && <span className="absolute inset-y-0 left-0 w-[3px] bg-action" />}
                <span className={`truncate font-mono text-[12.5px] ${active ? "font-semibold text-action" : "text-ink-muted"}`}>{s.name}</span>
                <span className="tabular text-[12px] text-ink-faint">{num(s.rows)}</span>
              </button>
            );
          })}
          <p className="m-0 mt-2 px-4 text-[11.5px] leading-snug text-ink-faint">
            Parents load before children. The file runs with <code className="font-mono">FOREIGN_KEY_CHECKS = 0</code> and in UTC.
          </p>
        </nav>
        <div className="min-w-0">
          <SqlBlock sql={`${seed.preamble.replace(/^--.*\n/gm, "").trim()}\n\n${current.sql}`} className="max-h-[70vh] overflow-auto" />
        </div>
      </div>
    </div>
  );
}

/** Standalone frame for visitors who aren't signed in as an organizer (the page is public). */
export function DatabasePublic({ tab, onTab }: { tab: DbTab; onTab: (t: DbTab) => void }) {
  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <header className="flex h-14 items-center gap-2.5 border-b border-line bg-surface px-4 lg:px-8">
        <Logo />
        <BrandName />
        <a href="#/" className="ml-auto inline-flex items-center gap-1.5 text-[13px] font-medium text-action no-underline hover:underline">
          <ArrowLeft className="size-3.5" /> Back to sign in
        </a>
      </header>
      <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-8 lg:px-8">
        <Database tab={tab} onTab={onTab} />
      </main>
    </div>
  );
}
