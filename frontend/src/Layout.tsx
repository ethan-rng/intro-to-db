import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Award,
  BarChart3,
  CalendarClock,
  ChevronRight,
  ClipboardCheck,
  GraduationCap,
  Database,
  Gavel,
  LayoutDashboard,
  Menu,
  Presentation,
  Search,
  Users,
} from "lucide-react";
import { api, useApi, type Directory, type SearchResults } from "./api";
import { navigate, recalledId, roleOf, type Page, type Role } from "./router";

/** The one logo: a green tile with a white podium. */
export function Logo({ className = "size-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" fill="#15803D" />
      <rect x="6" y="15" width="6" height="11" fill="#fff" />
      <rect x="13" y="8" width="6" height="18" fill="#fff" />
      <rect x="20" y="19" width="6" height="7" fill="#fff" />
    </svg>
  );
}

export const NAV: { group?: string; items: { page: Page; label: string; icon: typeof Users; table: string }[] }[] = [
  { items: [{ page: "overview", label: "Overview", icon: LayoutDashboard, table: "all tables" }] },
  {
    group: "Competition",
    items: [
      { page: "presentations", label: "Presentations", icon: Presentation, table: "presentation · judge_assignment · penalty" },
      { page: "teams", label: "Teams", icon: Users, table: "team · competitor · school" },
      { page: "judges", label: "Judges", icon: Gavel, table: "judge · user_account" },
    ],
  },
  { group: "Partners", items: [{ page: "sponsors", label: "Sponsors & Prizes", icon: Award, table: "sponsor · sponsor_tier · prize" }] },
  { group: "Operations", items: [{ page: "organizers", label: "Organizers & Shifts", icon: CalendarClock, table: "organizer · department · shift · room" }] },
  { group: "Analytics", items: [{ page: "reports", label: "Reports", icon: BarChart3, table: "managerial queries" }] },
];
/** The judge and sponsor views each get their own, much smaller, navigation. */
const ROLE_NAV: Record<Exclude<Role, "organizer">, (typeof NAV)[number]> = {
  judge: { group: "Judging", items: [{ page: "judge-view", label: "My assignments", icon: ClipboardCheck, table: "judge_assignment" }] },
  sponsor: { group: "Sponsorship", items: [{ page: "sponsor-view", label: "Sponsor dashboard", icon: Award, table: "sponsor · judge · prize" }] },
  competitor: { group: "My team", items: [{ page: "competitor-view", label: "Team dashboard", icon: GraduationCap, table: "competitor · team · presentation" }] },
};
const LABELS = Object.fromEntries(
  [...NAV, ...Object.values(ROLE_NAV)].flatMap((g) => g.items.map((i) => [i.page, i])),
) as Record<Page, (typeof NAV)[number]["items"][number]>;

const ROLES: { role: Role; label: string }[] = [
  { role: "organizer", label: "Organizer" },
  { role: "judge", label: "Judge" },
  { role: "sponsor", label: "Sponsor" },
  { role: "competitor", label: "Competitor" },
];
function switchRole(role: Role) {
  if (role === "organizer") return navigate("overview");
  const page = role === "judge" ? "judge-view" : role === "sponsor" ? "sponsor-view" : "competitor-view";
  navigate(page, recalledId(page));
}

/** "View as" switcher plus, for judges and sponsors, which account is signed in. */
function RoleSwitcher({ page, id }: { page: Page; id: number | null }) {
  const role = roleOf(page);
  const dir = useApi<Directory>(role === "organizer" ? null : "/portal/directory");
  return (
    <div className="mx-3 mt-3">
      <div className="mb-1.5 text-2xs font-semibold uppercase tracking-[0.06em] text-ink-faint">View as</div>
      <div className="grid grid-cols-2 gap-px border border-line-strong bg-line-strong" role="tablist">
        {ROLES.map((r) => (
          <button
            key={r.role}
            type="button"
            role="tab"
            aria-selected={r.role === role}
            onClick={() => r.role !== role && switchRole(r.role)}
            className={`h-8 text-[12.5px] font-medium transition-colors ${
              r.role === role ? "bg-action text-white" : "bg-surface text-ink-muted hover:bg-sunken hover:text-ink"
            }`}
          >
            {r.label}
          </button>
        ))}
      </div>
      {role !== "organizer" && (
        <select
          aria-label={`Signed in as ${role}`}
          value={id ?? ""}
          onChange={(e) => navigate(page, e.target.value ? Number(e.target.value) : null)}
          className="mt-2 h-9 w-full border border-line-strong bg-surface px-2 text-[13px] text-ink focus:border-action focus:outline-none focus:ring-2 focus:ring-action/20"
        >
          <option value="">{`Choose a ${role}…`}</option>
          {role === "competitor" &&
            Object.entries(
              (dir.data?.competitors ?? []).reduce<Record<string, Directory["competitors"]>>((g, c) => {
                (g[c.team_name] ??= []).push(c);
                return g;
              }, {}),
            ).map(([team, members]) => (
              <optgroup key={team} label={team}>
                {members.map((c) => (
                  <option key={c.account_id} value={c.account_id}>
                    {c.name}
                  </option>
                ))}
              </optgroup>
            ))}
          {role === "judge"
            ? dir.data?.judges.map((j) => (
                <option key={j.account_id} value={j.account_id}>
                  {j.name} · {j.affiliation}
                </option>
              ))
            : role === "sponsor" &&
              dir.data?.sponsors.map((s) => (
                <option key={s.sponsor_id} value={s.sponsor_id}>
                  {s.company_name} · {s.tier_name}
                </option>
              ))}
        </select>
      )}
    </div>
  );
}

function useApiStatus() {
  const [ok, setOk] = useState<boolean | null>(null);
  useEffect(() => {
    const check = () => fetch("/api/rounds").then((r) => setOk(r.ok)).catch(() => setOk(false));
    check();
    const t = setInterval(check, 15000);
    return () => clearInterval(t);
  }, []);
  return ok;
}

function Sidebar({ page, id, open, onClose }: { page: Page; id: number | null; open: boolean; onClose: () => void }) {
  const apiOk = useApiStatus();
  const role = roleOf(page);
  const nav = role === "organizer" ? NAV : [ROLE_NAV[role]];
  return (
    <>
      {open && <div className="fixed inset-0 z-30 bg-ink/30 lg:hidden" onClick={onClose} />}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[248px] flex-col border-r border-line bg-surface transition-transform lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-14 items-center gap-2.5 border-b border-line px-4">
          <Logo />
          <div className="min-w-0 leading-tight">
            <div className="text-[13px] font-semibold text-ink">Western International</div>
            <div className="text-[13px] font-semibold text-ink">Case Competition</div>
          </div>
        </div>

        <RoleSwitcher page={page} id={id} />

        <nav className="mt-3 flex-1 overflow-y-auto pb-4">
          {nav.map((g, gi) => (
            <div key={gi} className="mt-2">
              {g.group && <div className="px-5 pb-1 pt-3 text-2xs font-semibold uppercase tracking-[0.08em] text-ink-faint">{g.group}</div>}
              {g.items.map(({ page: p, label, icon: Icon }) => {
                const active = p === page;
                return (
                  <a
                    key={p}
                    href={role === "organizer" ? `#/${p}` : `#/${p}${id ? `/${id}` : ""}`}
                    onClick={onClose}
                    aria-current={active ? "page" : undefined}
                    className={`relative flex items-center gap-3 px-5 py-2 text-[13.5px] no-underline transition-colors ${
                      active ? "bg-action-soft font-semibold text-action" : "text-ink-muted hover:bg-sunken hover:text-ink"
                    }`}
                  >
                    {active && <span className="absolute inset-y-0 left-0 w-[3px] bg-action" />}
                    <Icon className="size-4 shrink-0" />
                    {label}
                  </a>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="border-t border-line px-5 py-3 text-xs text-ink-muted">
          <div className="flex items-center gap-2">
            <span className={`size-2 rounded-full ${apiOk === null ? "bg-line-strong" : apiOk ? "bg-ok" : "bg-bad"}`} />
            {apiOk === null ? "Checking API…" : apiOk ? "API connected" : "API offline"}
          </div>
          <div className="mt-1 flex items-center gap-2 text-ink-faint">
            <Database className="size-3.5" /> MySQL · final_project
          </div>
        </div>
      </aside>
    </>
  );
}

function GlobalSearch() {
  const [q, setQ] = useState("");
  const [res, setRes] = useState<SearchResults | null>(null);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!q.trim()) return setRes(null);
    const t = setTimeout(() => api<SearchResults>(`/search?q=${encodeURIComponent(q)}`).then(setRes).catch(() => setRes(null)), 180);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "/" && document.activeElement?.tagName !== "INPUT" && document.activeElement?.tagName !== "TEXTAREA") {
        e.preventDefault();
        ref.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const go = (page: Page, id?: number) => {
    navigate(page, id);
    setQ("");
    setOpen(false);
  };
  const hasAny = res && (res.teams.length || res.people.length || res.sponsors.length);

  return (
    <div className="relative w-full max-w-[420px]">
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-faint" />
      <input
        ref={ref}
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        placeholder="Search teams, people, sponsors"
        className="h-9 w-full border border-line-strong bg-surface pl-9 pr-9 text-[13px] text-ink placeholder:text-ink-faint focus:border-action focus:outline-none focus:ring-2 focus:ring-action/20"
      />
      <kbd className="absolute right-2 top-1/2 -translate-y-1/2 border border-line px-1.5 text-2xs text-ink-faint">/</kbd>
      {open && q.trim() && (
        <div className="absolute left-0 right-0 top-[calc(100%+4px)] z-50 border border-line bg-surface py-1 shadow-[0_8px_24px_rgba(29,33,37,0.12)]">
          {!hasAny && <div className="px-3 py-2 text-[13px] text-ink-faint">No matches</div>}
          {res?.teams.map((t) => (
            <SearchItem key={`t${t.team_id}`} kind="Team" label={t.team_name} onClick={() => go("teams", t.team_id)} />
          ))}
          {res?.people.map((p) => (
            <SearchItem
              key={`p${p.account_id}`}
              kind={p.role ?? "Account"}
              label={p.name}
              onClick={() => (p.role === "judge" ? go("judges", p.account_id) : p.role === "competitor" && p.team_id ? go("teams", p.team_id) : go("organizers"))}
            />
          ))}
          {res?.sponsors.map((s) => (
            <SearchItem key={`s${s.sponsor_id}`} kind="Sponsor" label={s.company_name} onClick={() => go("sponsors")} />
          ))}
        </div>
      )}
    </div>
  );
}

function SearchItem({ kind, label, onClick }: { kind: string; label: string; onClick: () => void }) {
  return (
    <button type="button" onMouseDown={onClick} className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-[13px] hover:bg-action-soft">
      <span className="text-ink">{label}</span>
      <span className="text-2xs font-semibold uppercase tracking-[0.05em] text-ink-faint">{kind}</span>
    </button>
  );
}

export function Layout({ page, id, children }: { page: Page; id: number | null; children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const meta = LABELS[page];
  const role = roleOf(page);
  return (
    <div className="min-h-screen bg-canvas">
      <Sidebar page={page} id={id} open={menuOpen} onClose={() => setMenuOpen(false)} />
      <div className="lg:pl-[248px]">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-4 border-b border-line bg-surface px-4 lg:px-8">
          <button type="button" aria-label="Open menu" onClick={() => setMenuOpen(true)} className="flex size-9 items-center justify-center text-ink-muted hover:bg-sunken lg:hidden">
            <Menu className="size-5" />
          </button>
          <nav aria-label="Breadcrumb" className="hidden min-w-0 items-center gap-1.5 text-[13px] text-ink-muted md:flex">
            <span>Western International Case Competition 2026</span>
            <ChevronRight className="size-3.5 text-ink-faint" />
            <span className="truncate font-medium text-ink">{meta.label}</span>
            <span className="ml-2 hidden truncate font-mono text-2xs text-ink-faint xl:inline">{meta.table}</span>
          </nav>
          <div className="ml-auto flex flex-1 items-center justify-end gap-3">
            {role === "organizer" && <GlobalSearch />}
            <span className="flex size-8 shrink-0 items-center justify-center bg-action text-2xs font-semibold text-white" title={`Viewing as ${role}`}>
              {{ organizer: "OR", judge: "JU", sponsor: "SP", competitor: "CO" }[role]}
            </span>
          </div>
        </header>
        <main className="mx-auto max-w-[1440px] px-4 py-7 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
