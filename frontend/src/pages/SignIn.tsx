import { useMemo, useState } from "react";
import { ArrowRight, Award, BarChart3, CalendarClock, ChevronRight, Database, FileCode2, FileText, Gavel, GraduationCap, Network, Search, Sprout } from "lucide-react";
import { useApi, type Directory, type Overview, type Report, type RowCounts } from "../api";
import { ReportCard } from "./Reports";
import { BrandName, Logo } from "../Layout";
import { signIn, type Role } from "../router";
import { date, Drawer, ErrorBox, Loading, num } from "../ui";

type Person = { id: number; name: string; sub: string; group?: string };

const ROLES: { role: Role; label: string; icon: typeof Gavel; blurb: string }[] = [
  { role: "organizer", label: "Organizer", icon: CalendarClock, blurb: "Run the event: presentations, scores, penalties, shifts and reports." },
  { role: "judge", label: "Judge", icon: Gavel, blurb: "Score the presentations assigned to you." },
  { role: "sponsor", label: "Sponsor", icon: Award, blurb: "See your tier, the judges you supply and the prizes you fund." },
  { role: "competitor", label: "Competitor", icon: GraduationCap, blurb: "Follow your team's rank, scores, feedback and schedule." },
];

/** How many people to list before asking for a narrower search (there are 1,000+ competitors). */
const LIST_LIMIT = 150;

function people(dir: Directory, role: Role): Person[] {
  switch (role) {
    case "organizer":
      return dir.organizers.map((o) => ({ id: o.account_id, name: o.name, sub: o.position ? `${o.position} · ${o.department}` : o.department }));
    case "judge":
      return dir.judges.map((j) => ({ id: j.account_id, name: j.name, sub: j.pending ? `${j.affiliation} · ${j.pending} to score` : j.affiliation }));
    case "sponsor":
      return dir.sponsors.map((s) => ({ id: s.sponsor_id, name: s.contact_name, sub: `${s.company_name} · ${s.tier_name} sponsor` }));
    case "competitor":
      return dir.competitors.map((c) => ({ id: c.account_id, name: c.name, sub: c.team_name }));
  }
}

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");

/** The root page: choose a role, then click a person to sign in as them. No credentials. */
export function SignIn({ initialRole = "organizer" }: { initialRole?: Role }) {
  const dir = useApi<Directory>("/portal/directory");
  const overview = useApi<Overview>("/overview");
  const rows = useApi<RowCounts>("/rows");
  const [role, setRole] = useState<Role>(initialRole);
  const [q, setQ] = useState("");
  const [panel, setPanel] = useState<"reports" | null>(null);

  const all = useMemo(() => (dir.data ? people(dir.data, role) : []), [dir.data, role]);
  const term = q.trim().toLowerCase();
  const matches = term ? all.filter((p) => `${p.name} ${p.sub}`.toLowerCase().includes(term)) : all;
  const shown = matches.slice(0, LIST_LIMIT);
  const count = (r: Role) => (dir.data ? people(dir.data, r).length : null);
  const c = overview.data?.counts;
  const firstRound = overview.data?.rounds[0];
  const current = ROLES.find((r) => r.role === role)!;

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <header className="flex h-14 items-center gap-2.5 border-b border-line bg-surface px-4 lg:px-8">
        <Logo />
        <BrandName />
        <span className="ml-auto hidden font-mono text-2xs text-ink-faint sm:inline">judging console</span>
        <a
          href="#/database"
          className="ml-4 inline-flex items-center gap-1.5 border border-line-strong px-3 py-1.5 text-[13px] font-medium text-action no-underline transition-colors hover:border-action hover:bg-action-soft max-sm:ml-auto"
        >
          <Database className="size-3.5" /> Database
        </a>
      </header>

      <main className="mx-auto grid w-full max-w-[1180px] flex-1 gap-8 px-4 py-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-12 lg:px-8 lg:py-16">
        {/* Event panel */}
        <section className="lg:pt-4">
          <Logo className="mb-8 size-16" />
          <div className="text-2xs font-semibold uppercase tracking-[0.08em] text-action">
            {firstRound ? `${date(firstRound.start_time)} · ${firstRound.round_name} round` : "2026 competition"}
          </div>
          <h1 className="mt-3 text-[32px] font-semibold leading-[1.15] tracking-[-0.01em] text-ink lg:text-[40px]">
            Western International
            <br />
            Case Competition
          </h1>
          <p className="mt-4 max-w-[440px] text-[15px] leading-relaxed text-ink-muted">
            The live judging console for teams, judges, sponsors and organizers. Pick who you are and you're in.
          </p>

          <dl className="mt-8 grid max-w-[440px] grid-cols-2 gap-px border border-line bg-line">
            {[
              ["Teams", c?.teams],
              ["Schools", c?.schools],
              ["Judges", c?.judges],
              ["Sponsors", c?.sponsors],
            ].map(([label, value]) => (
              <div key={label as string} className="bg-surface px-4 py-3">
                <dt className="text-2xs font-semibold uppercase tracking-[0.06em] text-ink-faint">{label}</dt>
                <dd className="tabular mt-0.5 text-[22px] font-semibold text-ink">{value == null ? "–" : num(value as number)}</dd>
              </div>
            ))}
          </dl>

          <details className="group mt-4 max-w-[440px] border border-line bg-surface">
            <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
              <Database className="size-4 shrink-0 text-action" />
              <span className="min-w-0 flex-1">
                <span className="tabular block text-[15px] font-semibold text-ink">
                  {rows.data ? `${num(rows.data.total)} rows` : "Counting rows…"}
                </span>
                <span className="block text-[12px] text-ink-faint">
                  {rows.data ? `live from MySQL across ${rows.data.tables.length} tables` : "live from MySQL"}
                </span>
              </span>
              <ChevronRight className="size-4 text-ink-faint transition-transform group-open:rotate-90" />
            </summary>
            {rows.data && (
              <ul className="grid grid-cols-2 gap-x-6 border-t border-line px-4 py-3">
                {rows.data.tables.map((t) => (
                  <li key={t.name} className="flex items-baseline justify-between gap-2 py-0.5">
                    <span className="truncate font-mono text-[12px] text-ink-muted">{t.name}</span>
                    <span className="tabular text-[12px] font-medium text-ink">{num(t.n)}</span>
                  </li>
                ))}
              </ul>
            )}
          </details>

          <div className="mt-6 max-w-[440px]">
            <div className="mb-2 text-2xs font-semibold uppercase tracking-[0.08em] text-ink-faint">Explore the project</div>
            <a
              href="#/database"
              className="group block border border-action bg-surface no-underline transition-colors hover:bg-action-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action"
            >
              <span className="flex items-center gap-3 px-4 pt-3.5">
                <span className="flex size-9 shrink-0 items-center justify-center bg-action text-white">
                  <Database className="size-[18px]" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-semibold text-ink">Database design</span>
                  <span className="block text-[12.5px] text-ink-muted">The ERD, the schema and the seed data, in SQL</span>
                </span>
                <ArrowRight className="size-4 text-action transition-transform group-hover:translate-x-0.5" />
              </span>
              <span className="mt-3 grid grid-cols-3 border-t border-line text-[12px] font-medium text-ink-muted">
                {[
                  [Network, "ERD"],
                  [FileCode2, "schema.sql"],
                  [Sprout, "seed.sql"],
                ].map(([Icon, label], i) => {
                  const I = Icon as typeof Network;
                  return (
                    <span key={label as string} className={`flex items-center justify-center gap-1.5 py-2 ${i ? "border-l border-line" : ""}`}>
                      <I className="size-3.5 text-action" />
                      <span className={i ? "font-mono" : ""}>{label as string}</span>
                    </span>
                  );
                })}
              </span>
            </a>
            <div className="mt-px grid grid-cols-2 gap-px border border-t-0 border-line bg-line">
              <ExploreButton icon={BarChart3} label="Managerial questions" onClick={() => setPanel("reports")} />
              <ExploreButton icon={FileText} label="The case" href="/assets/case.pdf" />
            </div>
          </div>

          <p className="mt-6 max-w-[440px] border-l-[3px] border-line-strong pl-3 text-[12.5px] leading-relaxed text-ink-faint">
            Demo sign-in: there are no passwords. Choosing a person opens the console exactly as they would see it.
          </p>
        </section>

        {/* Sign-in panel */}
        <section className="border border-line bg-surface">
          <div className="border-b border-line px-5 py-4 lg:px-6">
            <h2 className="text-[17px] font-semibold text-ink">Sign in</h2>
            <p className="mt-0.5 text-[13px] text-ink-muted">Choose a role, then the person you want to sign in as.</p>
          </div>

          <div className="grid grid-cols-2 gap-px border-b border-line bg-line" role="tablist" aria-label="Role">
            {ROLES.map(({ role: r, label, icon: Icon, blurb }) => {
              const active = r === role;
              const n = count(r);
              return (
                <button
                  key={r}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setRole(r);
                    setQ("");
                  }}
                  className={`relative flex flex-col items-start gap-1.5 px-5 py-4 text-left transition-colors lg:px-6 ${
                    active ? "bg-action-soft" : "bg-surface hover:bg-sunken"
                  }`}
                >
                  {active && <span className="absolute inset-y-0 left-0 w-[3px] bg-action" />}
                  <span className="flex w-full items-center gap-2">
                    <Icon className={`size-4 ${active ? "text-action" : "text-ink-muted"}`} />
                    <span className={`text-[14px] font-semibold ${active ? "text-action" : "text-ink"}`}>{label}</span>
                    {n != null && <span className="tabular ml-auto font-mono text-2xs text-ink-faint">{num(n)}</span>}
                  </span>
                  <span className="text-[12.5px] leading-snug text-ink-muted">{blurb}</span>
                </button>
              );
            })}
          </div>

          <div className="px-5 py-4 lg:px-6">
            <label className="relative block">
              <span className="sr-only">{`Search ${current.label.toLowerCase()}s`}</span>
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-faint" />
              <input
                autoFocus
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && shown.length === 1 && signIn(role, shown[0]!.id)}
                placeholder={role === "competitor" ? "Search by name or team" : role === "sponsor" ? "Search by name, company or tier" : "Search by name"}
                className="h-10 w-full border border-line-strong bg-surface pl-9 pr-3 text-[14px] text-ink placeholder:text-ink-faint focus:border-action focus:outline-none focus:ring-2 focus:ring-action/20"
              />
            </label>
          </div>

          {dir.error ? (
            <div className="px-5 pb-5 lg:px-6">
              <ErrorBox message={dir.error} onRetry={dir.reload} />
            </div>
          ) : (
            <ul className="max-h-[420px] overflow-y-auto border-t border-line" aria-label={`${current.label}s`}>
              {!dir.data && <li className="px-6 py-6 text-[13px] text-ink-faint">Loading people…</li>}
              {dir.data && shown.length === 0 && <li className="px-6 py-6 text-[13px] text-ink-faint">No one matches “{q}”.</li>}
              {shown.map((p) => (
                <li key={p.id} className="border-b border-line-soft last:border-b-0">
                  <button
                    type="button"
                    onClick={() => signIn(role, p.id)}
                    className="group flex w-full items-center gap-3 px-5 py-2.5 text-left transition-colors hover:bg-action-soft focus-visible:bg-action-soft focus-visible:outline-none lg:px-6"
                  >
                    <span className="flex size-8 shrink-0 items-center justify-center bg-sunken text-2xs font-semibold text-ink-muted group-hover:bg-action group-hover:text-white">
                      {initials(p.name)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13.5px] font-medium text-ink">{p.name}</span>
                      <span className="block truncate text-[12px] text-ink-faint">{p.sub}</span>
                    </span>
                    <span className="flex items-center gap-1 text-[12.5px] font-medium text-action opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                      Sign in <ArrowRight className="size-3.5" />
                    </span>
                  </button>
                </li>
              ))}
              {matches.length > shown.length && (
                <li className="px-6 py-3 text-[12.5px] text-ink-faint">
                  Showing {num(shown.length)} of {num(matches.length)}. Type to narrow the list.
                </li>
              )}
            </ul>
          )}
        </section>
      </main>

      <Drawer
        wide
        open={panel === "reports"}
        onClose={() => setPanel(null)}
        title="Managerial questions"
        subtitle="Three questions event leadership would ask, each answered by a SQL query (backend/queries/*.sql) run live against MySQL."
      >
        <ReportsList />
      </Drawer>
    </div>
  );
}

function ExploreButton({ icon: Icon, label, onClick, href }: { icon: typeof Gavel; label: string; onClick?: () => void; href?: string }) {
  const cls =
    "flex flex-col items-start gap-2 bg-surface px-3 py-3 text-left text-[13px] font-medium text-ink no-underline transition-colors hover:bg-action-soft hover:text-action focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-action";
  const body = (
    <>
      <Icon className="size-4 text-action" />
      <span className="leading-tight">{label}</span>
    </>
  );
  return href ? (
    <a href={href} target="_blank" rel="noreferrer" className={cls}>
      {body}
    </a>
  ) : (
    <button type="button" onClick={onClick} className={cls}>
      {body}
    </button>
  );
}

/** Loads the managerial queries only when the drawer opens (they run live). */
function ReportsList() {
  const { data, error, reload } = useApi<Report[]>("/reports");
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (!data) return <Loading label="Running queries…" />;
  return (
    <>
      {data.map((r) => (
        <ReportCard key={r.id} report={r} />
      ))}
    </>
  );
}
