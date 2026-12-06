import { useState, type ReactNode } from "react";
import { Check, Copy } from "lucide-react";

/** MySQL keywords used by the managerial queries (and then some). */
const KEYWORDS = new Set(
  `select from where join left right inner outer cross on group by order having limit offset as and or not in is null
   with recursive union all distinct case when then else end asc desc between like exists insert into values update set
   delete create table view index primary key foreign references default over partition rows range preceding following
   current row interval true false using natural straight_join`
    .split(/\s+/)
    .filter(Boolean),
);

/** Built-in functions: highlighted when followed by "(". */
const FUNCTIONS = new Set(
  `count sum avg min max round coalesce concat abs ifnull nullif cast convert date time timestamp now utc_timestamp
   year month day hour minute datediff timestampdiff date_format rank dense_rank row_number lag lead ntile greatest least
   lower upper trim length substring group_concat floor ceil ceiling`
    .split(/\s+/)
    .filter(Boolean),
);

type Kind = "keyword" | "function" | "string" | "number" | "comment" | "operator" | "ident" | "space";

const STYLE: Record<Kind, string> = {
  keyword: "text-[#7DD3A0] font-medium",
  function: "text-[#93C5FD]",
  string: "text-[#E9C46A]",
  number: "text-[#F4A6A6]",
  comment: "italic text-[#858C96]",
  operator: "text-[#9AA1AB]",
  ident: "text-[#E6E8EB]",
  space: "",
};

const TOKEN =
  /(--[^\n]*|\/\*[\s\S]*?\*\/)|('(?:[^'\\]|\\.|'')*'|"(?:[^"\\]|\\.)*")|(`[^`]*`)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_][A-Za-z0-9_]*)|(\s+)|([^\sA-Za-z0-9_])/g;

/** Splits SQL into coloured tokens. Tiny and dependency-free; good enough for display. */
export function tokenize(sql: string): { kind: Kind; text: string }[] {
  const out: { kind: Kind; text: string }[] = [];
  for (const m of sql.matchAll(TOKEN)) {
    const [text, comment, str, backtick, num, word, space] = m;
    let kind: Kind;
    if (comment) kind = "comment";
    else if (str) kind = "string";
    else if (backtick) kind = "ident";
    else if (num) kind = "number";
    else if (space) kind = "space";
    else if (word) {
      const lower = word.toLowerCase();
      const next = sql.slice(m.index! + word.length).match(/^\s*\(/);
      kind = next && FUNCTIONS.has(lower) ? "function" : KEYWORDS.has(lower) ? "keyword" : "ident";
    } else kind = "operator";
    out.push({ kind, text });
  }
  return out;
}

function highlight(line: string): ReactNode[] {
  return tokenize(line).map((t, i) =>
    t.kind === "space" ? t.text : (
      <span key={i} className={STYLE[t.kind]}>
        {t.text}
      </span>
    ),
  );
}

/** A dark SQL block with syntax highlighting, line numbers and a copy button. */
export function SqlBlock({ sql, className = "" }: { sql: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  const lines = sql.replace(/\s+$/, "").split("\n");
  const copy = () =>
    navigator.clipboard?.writeText(sql).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  return (
    <div className={`group relative bg-[#1D2125] ${className}`}>
      <button
        type="button"
        onClick={copy}
        aria-label="Copy SQL"
        className="absolute right-3 top-3 flex items-center gap-1.5 border border-white/15 bg-[#2A2F35] px-2 py-1 text-2xs font-medium text-[#C9CED5] opacity-0 transition-opacity hover:text-white focus-visible:opacity-100 group-hover:opacity-100"
      >
        {copied ? <Check className="size-3" /> : <Copy className="size-3" />}
        {copied ? "Copied" : "Copy"}
      </button>
      <pre className="m-0 overflow-auto py-4 font-mono text-xs leading-relaxed">
        <code className="grid grid-cols-[auto_1fr]">
          {lines.map((line, i) => (
            <span key={i} className="contents">
              <span className="select-none pl-4 pr-4 text-right text-[#5C636C] tabular">{i + 1}</span>
              <span className="whitespace-pre pr-4">{line ? highlight(line) : " "}</span>
            </span>
          ))}
        </code>
      </pre>
    </div>
  );
}
