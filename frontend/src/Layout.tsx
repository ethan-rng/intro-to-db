import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Award,
  BarChart3,
  CalendarClock,
  ChevronRight,
  ClipboardCheck,
  GraduationCap,
  Database,
  LogOut,
  Gavel,
  LayoutDashboard,
  Menu,
  Presentation,
  Search,
  Users,
} from "lucide-react";
import { api, useApi, type Directory, type SearchResults } from "./api";
import { navigate, roleOf, signedInOrganizer, signOut, type Page, type Role } from "./router";
import { initials } from "./pages/SignIn";

type ConsolePage = Exclude<Page, "signin">;

/**
 * The mark: "WI / CC" in custom block letters on Western purple, with a green base band
 * (the purple-plus-green pairing of Western's Ivey clubs). Same artwork as public/favicon.svg.
 */
export function Logo({ className = "size-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" fill="#4F2683" />
      <rect y="28.5" width="32" height="3.5" fill="#15803D" />
      <path d="M3.50 4.00 L6.50 4.00 L8.23 11.05 L10.75 7.15 L13.75 7.15 L16.27 11.05 L18.00 4.00 L21.00 4.00 L18.13 14.50 L14.41 14.50 L12.25 10.90 L10.09 14.50 L6.37 14.50Z" fill="#FFFFFF" />
      <rect x="24.00" y="4" width="3" height="10.5" fill="#FFFFFF" />
      <rect x="22.5" y="4" width="6" height="2.40" fill="#FFFFFF" />
      <rect x="22.5" y="12.10" width="6" height="2.40" fill="#FFFFFF" />
      <rect x="3.5" y="16" width="11" height="3" fill="#FFFFFF" />
      <rect x="3.5" y="16" width="3" height="10" fill="#FFFFFF" />
      <rect x="3.5" y="23" width="11" height="3" fill="#FFFFFF" />
      <rect x="11.5" y="16" width="3" height="3.60" fill="#FFFFFF" />
      <rect x="11.5" y="22.40" width="3" height="3.60" fill="#FFFFFF" />
      <rect x="17.5" y="16" width="11" height="3" fill="#FFFFFF" />
      <rect x="17.5" y="16" width="3" height="10" fill="#FFFFFF" />
      <rect x="17.5" y="23" width="11" height="3" fill="#FFFFFF" />
      <rect x="25.5" y="16" width="3" height="3.60" fill="#FFFFFF" />
      <rect x="25.5" y="22.40" width="3" height="3.60" fill="#FFFFFF" />
    </svg>
  );
}

/** The wordmark: "WICC" on one line, same lettering as the mark. For large placements. */
export function Wordmark({ className = "h-14" }: { className?: string }) {
  return (
    <svg viewBox="0 0 52.6 20" className={className} role="img" aria-label="WICC">
      <rect width="52.6" height="20" fill="#4F2683" />
      <rect y="17.5" width="52.6" height="2.5" fill="#15803D" />
      <path d="M3.00 4.00 L5.40 4.00 L7.32 13.24 L9.80 7.60 L12.20 7.60 L14.68 13.24 L16.60 4.00 L19.00 4.00 L16.17 16.00 L13.19 16.00 L11.00 10.60 L8.81 16.00 L5.83 16.00Z" fill="#FFFFFF" />
      <rect x="22.50" y="4" width="2.4" height="12" fill="#FFFFFF" />
      <rect x="21.2" y="4" width="5" height="1.92" fill="#FFFFFF" />
      <rect x="21.2" y="14.08" width="5" height="1.92" fill="#FFFFFF" />
      <rect x="28.4" y="4" width="9.5" height="2.4" fill="#FFFFFF" />
      <rect x="28.4" y="4" width="2.4" height="12" fill="#FFFFFF" />
      <rect x="28.4" y="13.6" width="9.5" height="2.4" fill="#FFFFFF" />
      <rect x="35.5" y="4" width="2.4" height="2.90" fill="#FFFFFF" />
      <rect x="35.5" y="13.10" width="2.4" height="2.90" fill="#FFFFFF" />
      <rect x="40.099999999999994" y="4" width="9.5" height="2.4" fill="#FFFFFF" />
      <rect x="40.099999999999994" y="4" width="2.4" height="12" fill="#FFFFFF" />
      <rect x="40.099999999999994" y="13.6" width="9.5" height="2.4" fill="#FFFFFF" />
      <rect x="47.199999999999996" y="4" width="2.4" height="2.90" fill="#FFFFFF" />
      <rect x="47.199999999999996" y="13.10" width="2.4" height="2.90" fill="#FFFFFF" />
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
) as Record<ConsolePage, (typeof NAV)[number]["items"][number]>;

const ROLE_LABEL: Record<Role, string> = { organizer: "Organizer", judge: "Judge", sponsor: "Sponsor", competitor: "Competitor" };

/** Who is signed in: judge/sponsor/competitor ids come from the URL, the organizer from localStorage. */
function useIdentity(page: ConsolePage, id: number | null) {
  const role = roleOf(page);
  const dir = useApi<Directory>("/portal/directory");
  const d = dir.data;
  let name: string | null = null;
  let sub = ROLE_LABEL[role];
  if (d) {
    if (role === "organizer") {
      const o = d.organizers.find((x) => x.account_id === signedInOrganizer());
      if (o) [name, sub] = [o.name, `Organizer · ${o.department}`];
    } else if (role === "judge") {
      const j = d.judges.find((x) => x.account_id === id);
      if (j) [name, sub] = [j.name, `Judge · ${j.affiliation}`];
    } else if (role === "sponsor") {
      const x = d.sponsors.find((s) => s.sponsor_id === id);
      if (x) [name, sub] = [x.company_name, `${x.tier_name} sponsor`];
    } else {
      const c = d.competitors.find((x) => x.account_id === id);
      if (c) [name, sub] = [c.name, `Competitor · ${c.team_name}`];
    }
  }
  return { role, name, sub };
}

/** The signed-in person, with a way back to the sign-in page. */
function SignedInAs({ page, id }: { page: ConsolePage; id: number | null }) {
  const { name, sub } = useIdentity(page, id);
  return (
    <div className="mx-3 mt-3 border border-line">
      <div className="flex items-center gap-2.5 px-3 py-2.5">
        <span className="flex size-8 shrink-0 items-center justify-center bg-action text-2xs font-semibold text-white">{name ? initials(name) : "··"}</span>
        <div className="min-w-0 leading-tight">
          <div className="truncate text-[13px] font-semibold text-ink">{name ?? "Loading…"}</div>
          <div className="truncate text-[11.5px] text-ink-faint">{sub}</div>
        </div>
      </div>
      <button
        type="button"
        onClick={signOut}
        className="flex w-full items-center gap-2 border-t border-line px-3 py-2 text-[12.5px] font-medium text-ink-muted transition-colors hover:bg-sunken hover:text-ink"
      >
        <LogOut className="size-3.5" /> Switch account
      </button>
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

function Sidebar({ page, id, open, onClose }: { page: ConsolePage; id: number | null; open: boolean; onClose: () => void }) {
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

        <SignedInAs page={page} id={id} />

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

export function Layout({ page, id, children }: { page: ConsolePage; id: number | null; children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const meta = LABELS[page];
  const { role, name } = useIdentity(page, id);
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
            <span className="flex size-8 shrink-0 items-center justify-center bg-action text-2xs font-semibold text-white" title={name ? `Signed in as ${name} (${ROLE_LABEL[role]})` : ROLE_LABEL[role]}>
              {name ? initials(name) : "··"}
            </span>
          </div>
        </header>
        <main className="mx-auto max-w-[1440px] px-4 py-7 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
