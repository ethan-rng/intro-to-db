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
 * The mark: a Western-purple tile with a white podium and star on a green base band
 * (the purple-emblem-plus-green pairing Western's Ivey clubs use). Same artwork as public/favicon.svg.
 */
export function Logo({ className = "size-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" fill="#4F2683" />
      <rect y="26" width="32" height="6" fill="#15803D" />
      <path d="M5 26V18.5H11.5V12.5H20.5V20.5H27V26Z" fill="#fff" />
      <path d="M16 3.2 17.2 6.3 20.3 7.5 17.2 8.7 16 11.8 14.8 8.7 11.7 7.5 14.8 6.3Z" fill="#fff" />
    </svg>
  );
}

/** The seal: the event name around a purple ring, podium and star in the centre. For large placements only. */
export function Seal({ className = "size-24" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} role="img" aria-label="Western International Case Competition seal">
      <circle cx="60" cy="60" r="59" fill="#4F2683"/>
      <circle cx="60" cy="60" r="54.5" fill="none" stroke="#fff" strokeWidth="1.2"/>
      <circle cx="60" cy="60" r="34" fill="#fff"/>
      <circle cx="60" cy="60" r="31" fill="none" stroke="#15803D" strokeWidth="1.2"/>
      <g fontFamily="Helvetica, Arial, sans-serif" fontSize="7.3" fontWeight="700" fill="#fff"><text x="17.61" y="45.52" transform="rotate(-71.14 17.61 45.52)" textAnchor="middle" dominantBaseline="central">W</text><text x="20.32" y="39.20" transform="rotate(-62.34 20.32 39.20)" textAnchor="middle" dominantBaseline="central">E</text><text x="23.38" y="34.20" transform="rotate(-54.83 23.38 34.20)" textAnchor="middle" dominantBaseline="central">S</text><text x="26.92" y="29.79" transform="rotate(-47.59 26.92 29.79)" textAnchor="middle" dominantBaseline="central">T</text><text x="31.00" y="25.86" transform="rotate(-40.35 31.00 25.86)" textAnchor="middle" dominantBaseline="central">E</text><text x="35.87" y="22.25" transform="rotate(-32.58 35.87 22.25)" textAnchor="middle" dominantBaseline="central">R</text><text x="41.38" y="19.25" transform="rotate(-24.56 41.38 19.25)" textAnchor="middle" dominantBaseline="central">N</text><text x="48.60" y="16.67" transform="rotate(-14.74 48.60 16.67)" textAnchor="middle" dominantBaseline="central">I</text><text x="53.15" y="15.73" transform="rotate(-8.79 53.15 15.73)" textAnchor="middle" dominantBaseline="central">N</text><text x="58.99" y="15.21" transform="rotate(-1.29 58.99 15.21)" textAnchor="middle" dominantBaseline="central">T</text><text x="64.65" y="15.44" transform="rotate(5.95 64.65 15.44)" textAnchor="middle" dominantBaseline="central">E</text><text x="70.62" y="16.48" transform="rotate(13.71 70.62 16.48)" textAnchor="middle" dominantBaseline="central">R</text><text x="76.59" y="18.38" transform="rotate(21.73 76.59 18.38)" textAnchor="middle" dominantBaseline="central">N</text><text x="82.23" y="21.11" transform="rotate(29.75 82.23 21.11)" textAnchor="middle" dominantBaseline="central">A</text><text x="87.12" y="24.34" transform="rotate(37.26 87.12 24.34)" textAnchor="middle" dominantBaseline="central">T</text><text x="90.37" y="27.07" transform="rotate(42.68 90.37 27.07)" textAnchor="middle" dominantBaseline="central">I</text><text x="93.76" y="30.55" transform="rotate(48.89 93.76 30.55)" textAnchor="middle" dominantBaseline="central">O</text><text x="97.65" y="35.71" transform="rotate(57.17 97.65 35.71)" textAnchor="middle" dominantBaseline="central">N</text><text x="100.67" y="41.20" transform="rotate(65.19 100.67 41.20)" textAnchor="middle" dominantBaseline="central">A</text><text x="102.77" y="46.67" transform="rotate(72.69 102.77 46.67)" textAnchor="middle" dominantBaseline="central">L</text><text x="21.16" y="82.33" transform="rotate(60.10 21.16 82.33)" textAnchor="middle" dominantBaseline="central">C</text><text x="25.12" y="88.12" transform="rotate(51.12 25.12 88.12)" textAnchor="middle" dominantBaseline="central">A</text><text x="29.79" y="93.08" transform="rotate(42.40 29.79 93.08)" textAnchor="middle" dominantBaseline="central">S</text><text x="34.99" y="97.17" transform="rotate(33.93 34.99 97.17)" textAnchor="middle" dominantBaseline="central">E</text><text x="44.40" y="102.00" transform="rotate(20.38 44.40 102.00)" textAnchor="middle" dominantBaseline="central">C</text><text x="51.35" y="103.96" transform="rotate(11.14 51.35 103.96)" textAnchor="middle" dominantBaseline="central">O</text><text x="58.92" y="104.79" transform="rotate(1.38 58.92 104.79)" textAnchor="middle" dominantBaseline="central">M</text><text x="66.13" y="104.38" transform="rotate(-7.86 66.13 104.38)" textAnchor="middle" dominantBaseline="central">P</text><text x="72.59" y="102.99" transform="rotate(-16.33 72.59 102.99)" textAnchor="middle" dominantBaseline="central">E</text><text x="78.60" y="100.76" transform="rotate(-24.53 78.60 100.76)" textAnchor="middle" dominantBaseline="central">T</text><text x="83.02" y="98.43" transform="rotate(-30.92 83.02 98.43)" textAnchor="middle" dominantBaseline="central">I</text><text x="87.15" y="95.63" transform="rotate(-37.31 87.15 95.63)" textAnchor="middle" dominantBaseline="central">T</text><text x="90.95" y="92.39" transform="rotate(-43.69 90.95 92.39)" textAnchor="middle" dominantBaseline="central">I</text><text x="94.75" y="88.28" transform="rotate(-50.86 94.75 88.28)" textAnchor="middle" dominantBaseline="central">O</text><text x="98.84" y="82.33" transform="rotate(-60.10 98.84 82.33)" textAnchor="middle" dominantBaseline="central">N</text></g>
      <path d="M15.2 57.6 16.6 60 15.2 62.4 13.8 60Z M104.8 57.6 106.2 60 104.8 62.4 103.4 60Z" fill="#86EFAC"/>
      <path d="M40 76V66H49V58H71V68H80V76Z" fill="#4F2683"/>
      <rect x="40" y="76" width="40" height="3.2" fill="#15803D"/>
      <path d="M60 39 61.8 44.2 67 46 61.8 47.8 60 53 58.2 47.8 53 46 58.2 44.2Z" fill="#15803D"/>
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
