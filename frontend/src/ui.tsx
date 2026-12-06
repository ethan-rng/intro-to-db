import { useEffect, type ReactNode } from "react";
import { AlertTriangle, Loader2, X } from "lucide-react";

// ---------------------------------------------------------------------------
// Formatting
// ---------------------------------------------------------------------------

export const num = (n: number | null | undefined, digits = 0) =>
  n === null || n === undefined ? "—" : n.toLocaleString("en-CA", { maximumFractionDigits: digits, minimumFractionDigits: digits });
export const money = (n: number | null | undefined) =>
  n === null || n === undefined ? "—" : n.toLocaleString("en-CA", { style: "currency", currency: "CAD", maximumFractionDigits: 0 });
export const time = (iso: string | null) =>
  iso ? new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "UTC" }) : "—";
export const date = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("en-CA", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }) : "—";

// ---------------------------------------------------------------------------
// Layout primitives
// ---------------------------------------------------------------------------

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="m-0 text-[26px] font-semibold tracking-[-0.01em] text-ink">{title}</h1>
        {description && <p className="m-0 mt-1 max-w-3xl text-sm text-ink-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Card({
  title,
  subtitle,
  actions,
  children,
  flush,
  className = "",
}: {
  title?: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  flush?: boolean;
  className?: string;
}) {
  return (
    <section className={`border border-line bg-surface ${className}`}>
      {(title || actions) && (
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line-soft px-5 py-3.5">
          <div>
            {title && <h2 className="m-0 text-[15px] font-semibold text-ink">{title}</h2>}
            {subtitle && <p className="m-0 mt-0.5 text-xs text-ink-faint">{subtitle}</p>}
          </div>
          {actions}
        </header>
      )}
      <div className={flush ? "" : "p-5"}>{children}</div>
    </section>
  );
}

export function Stat({ label, value, sub, accent }: { label: string; value: ReactNode; sub?: ReactNode; accent?: boolean }) {
  return (
    <div className={`border bg-surface px-5 py-4 ${accent ? "border-brand border-t-[3px]" : "border-line"}`}>
      <div className="text-2xs font-semibold uppercase tracking-[0.06em] text-ink-faint">{label}</div>
      <div className="mt-1.5 text-[26px] font-semibold leading-none text-ink tabular">{value}</div>
      {sub && <div className="mt-2 text-xs text-ink-muted">{sub}</div>}
    </div>
  );
}

type Tone = "neutral" | "accent" | "green" | "pending" | "red" | "brand";
const TONES: Record<Tone, string> = {
  neutral: "bg-sunken text-ink-muted border-line",
  accent: "bg-action-soft text-action border-action/25",
  green: "bg-ok-soft text-ok border-ok/25",
  pending: "bg-warn-soft text-warn border-warn/25",
  red: "bg-bad-soft text-bad border-bad/25",
  brand: "bg-brand-soft text-brand-dark border-brand/30",
};
export function Badge({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  return <span className={`inline-flex items-center whitespace-nowrap border px-1.5 py-px text-2xs font-semibold ${TONES[tone]}`}>{children}</span>;
}

export function Button({
  variant = "secondary",
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "danger" | "ghost" }) {
  const styles = {
    primary: "border-action bg-action text-white hover:bg-action-dark",
    secondary: "border-line-strong bg-surface text-ink hover:bg-sunken",
    danger: "border-bad/40 bg-surface text-bad hover:bg-bad-soft",
    ghost: "border-transparent bg-transparent text-action hover:bg-action-soft",
  }[variant];
  return (
    <button
      type="button"
      {...props}
      className={`inline-flex h-8 items-center justify-center gap-1.5 border px-3 text-[13px] font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-action disabled:cursor-not-allowed disabled:opacity-50 ${styles} ${className}`}
    />
  );
}

export const inputClass =
  "h-8 border border-line-strong bg-surface px-2.5 text-[13px] text-ink placeholder:text-ink-faint focus:border-action focus:outline-none focus:ring-2 focus:ring-action/20";

export function Segmented<T extends string | number>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
}) {
  return (
    <div className="inline-flex border border-line-strong bg-surface" role="tablist">
      {options.map((o, i) => (
        <button
          key={String(o.value)}
          type="button"
          role="tab"
          aria-selected={o.value === value}
          onClick={() => onChange(o.value)}
          className={`h-8 px-3 text-[13px] font-medium transition-colors ${i > 0 ? "border-l border-line-strong" : ""} ${
            o.value === value ? "bg-action text-white" : "text-ink-muted hover:bg-sunken hover:text-ink"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Data table
// ---------------------------------------------------------------------------

export type Column<T> = {
  key: string;
  label: string;
  align?: "left" | "right" | "center";
  width?: string;
  render?: (row: T) => ReactNode;
};

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  onRowClick,
  empty = "No rows",
  maxHeight,
}: {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T, i: number) => string | number;
  onRowClick?: (row: T) => void;
  empty?: string;
  maxHeight?: number;
}) {
  return (
    <div className="overflow-auto" style={maxHeight ? { maxHeight } : undefined}>
      <table className="w-full border-collapse text-[13px]">
        <thead className="sticky top-0 z-10 bg-sunken">
          <tr>
            {columns.map((c) => (
              <th
                key={c.key}
                style={{ width: c.width }}
                className={`whitespace-nowrap border-b border-line px-4 py-2 text-2xs font-semibold uppercase tracking-[0.05em] text-ink-faint ${
                  c.align === "right" ? "text-right" : c.align === "center" ? "text-center" : "text-left"
                }`}
              >
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && (
            <tr>
              <td colSpan={columns.length} className="px-4 py-8 text-center text-ink-faint">
                {empty}
              </td>
            </tr>
          )}
          {rows.map((row, i) => (
            <tr
              key={rowKey(row, i)}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              className={`border-b border-line-soft last:border-b-0 ${onRowClick ? "cursor-pointer hover:bg-action-soft/60" : ""}`}
            >
              {columns.map((c) => (
                <td
                  key={c.key}
                  className={`px-4 py-2.5 align-middle text-ink ${
                    c.align === "right" ? "text-right tabular" : c.align === "center" ? "text-center" : "text-left"
                  }`}
                >
                  {c.render ? c.render(row) : String((row as Record<string, unknown>)[c.key] ?? "—")}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Small charts
// ---------------------------------------------------------------------------

export function Meter({ value, max, tone = "accent" }: { value: number; max: number; tone?: "accent" | "green" | "brand" }) {
  const pct = max ? Math.min(100, (value / max) * 100) : 0;
  const color = { accent: "bg-action", green: "bg-ok", brand: "bg-brand" }[tone];
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-20 bg-line-soft">
        <div className={`h-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs text-ink-muted tabular">
        {value}/{max}
      </span>
    </div>
  );
}

export function BarChart({ data, height = 160, color = "#0F7A3D" }: { data: { label: string; value: number }[]; height?: number; color?: string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div>
      <div className="flex items-end gap-1.5 border-b border-line" style={{ height }}>
        {data.map((d) => (
          <div key={d.label} className="group relative flex h-full flex-1 flex-col justify-end">
            <span className="pointer-events-none absolute -top-5 left-1/2 hidden -translate-x-1/2 text-2xs font-semibold text-ink group-hover:block tabular">
              {d.value}
            </span>
            <div style={{ height: `${(d.value / max) * 100}%`, background: color }} className="min-h-[2px] opacity-85 transition-opacity group-hover:opacity-100" />
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex gap-1.5">
        {data.map((d) => (
          <span key={d.label} className="flex-1 truncate text-center text-2xs text-ink-faint">
            {d.label}
          </span>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Feedback states and drawer
// ---------------------------------------------------------------------------

export function Loading({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="flex items-center gap-2 p-6 text-sm text-ink-faint">
      <Loader2 className="size-4 animate-spin" /> {label}
    </div>
  );
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex flex-wrap items-center gap-3 border border-bad/30 bg-bad-soft px-4 py-3 text-sm text-bad">
      <AlertTriangle className="size-4" />
      <span className="flex-1">
        {message}
        {message.includes("fetch") || message.includes("Not Found") || message.includes("Proxy")
          ? " — is the API running? (cd backend && npm run api)"
          : ""}
      </span>
      {onRetry && (
        <Button variant="danger" onClick={onRetry}>
          Retry
        </Button>
      )}
    </div>
  );
}

export function Drawer({
  open,
  onClose,
  title,
  subtitle,
  children,
  wide = false,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  subtitle?: ReactNode;
  children: ReactNode;
  /** 1200px instead of 760px, for diagrams and wide tables. */
  wide?: boolean;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-ink/25" onClick={onClose} />
      <aside className={`slide-in relative flex h-full w-full ${wide ? "max-w-[1200px]" : "max-w-[760px]"} flex-col border-l border-line bg-canvas shadow-[-12px_0_32px_rgba(29,33,37,0.12)]`}>
        <header className="flex items-start justify-between gap-4 border-b border-line bg-surface px-6 py-4">
          <div>
            <h2 className="m-0 text-lg font-semibold text-ink">{title}</h2>
            {subtitle && <div className="mt-0.5 text-xs text-ink-muted">{subtitle}</div>}
          </div>
          <button type="button" aria-label="Close" onClick={onClose} className="flex size-8 items-center justify-center text-ink-muted hover:bg-sunken hover:text-ink">
            <X className="size-4" />
          </button>
        </header>
        <div className="flex-1 space-y-5 overflow-y-auto p-6">{children}</div>
      </aside>
    </div>
  );
}
