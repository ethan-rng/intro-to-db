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
 * The mark: "WICC" in IBM Plex Serif between two fine rules, on deep Western purple, like a
 * nameplate (the restrained, typographic style of Western's established clubs). Letters are
 * outlines, not live text, so it matches public/favicon.svg exactly.
 */
export function Logo({ className = "size-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" fill="#331A5E" />
      <rect x="5" y="9.55" width="22" height="0.75" fill="#fff" fillOpacity=".75" />
      <rect x="5" y="21.70" width="22" height="0.75" fill="#fff" fillOpacity=".75" />
      <path d="M6.58 18.71L5.39 13.80L5.00 13.80L5.00 13.29L7.28 13.29L7.28 13.80L6.66 13.80L7.55 17.61L7.58 17.61L8.66 13.29L9.70 13.29L10.83 17.61L10.86 17.61L11.70 13.80L11.08 13.80L11.08 13.29L12.74 13.29L12.74 13.80L12.36 13.80L11.16 18.71L9.95 18.71L8.89 14.80L8.86 14.80L7.79 18.71L6.58 18.71ZM13.56 18.71L13.56 18.20L14.10 18.20L14.10 13.80L13.56 13.80L13.56 13.29L15.90 13.29L15.90 13.80L15.36 13.80L15.36 18.20L15.90 18.20L15.90 18.71L13.56 18.71ZM19.43 18.80L19.43 18.80Q18.84 18.80 18.40 18.59Q17.95 18.37 17.64 18.00Q17.33 17.62 17.17 17.11Q17.01 16.60 17.01 16.01L17.01 16.01Q17.01 15.32 17.20 14.80Q17.39 14.27 17.71 13.92Q18.03 13.56 18.45 13.38Q18.88 13.20 19.33 13.20L19.33 13.20Q19.58 13.20 19.77 13.25Q19.96 13.30 20.10 13.38Q20.24 13.45 20.33 13.55Q20.43 13.65 20.47 13.74L20.47 13.74L20.52 13.74L20.52 13.29L21.42 13.29L21.42 15.01L20.52 15.01L20.52 14.67Q20.52 14.27 20.26 14.03Q20.00 13.79 19.50 13.79L19.50 13.79Q18.98 13.79 18.69 14.11Q18.39 14.44 18.39 15.14L18.39 15.14L18.39 16.71Q18.39 17.08 18.49 17.33Q18.58 17.59 18.75 17.76Q18.91 17.93 19.14 18.01Q19.37 18.09 19.64 18.09L19.64 18.09Q20.14 18.09 20.49 17.83Q20.83 17.57 21.01 17.13L21.01 17.13L21.45 17.38Q21.35 17.68 21.16 17.94Q20.98 18.20 20.72 18.39Q20.46 18.58 20.13 18.69Q19.81 18.80 19.43 18.80ZM24.97 18.80L24.97 18.80Q24.39 18.80 23.95 18.59Q23.50 18.37 23.19 18.00Q22.88 17.62 22.72 17.11Q22.56 16.60 22.56 16.01L22.56 16.01Q22.56 15.32 22.75 14.80Q22.94 14.27 23.26 13.92Q23.58 13.56 24.00 13.38Q24.42 13.20 24.88 13.20L24.88 13.20Q25.13 13.20 25.32 13.25Q25.51 13.30 25.65 13.38Q25.79 13.45 25.88 13.55Q25.98 13.65 26.02 13.74L26.02 13.74L26.07 13.74L26.07 13.29L26.97 13.29L26.97 15.01L26.07 15.01L26.07 14.67Q26.07 14.27 25.81 14.03Q25.55 13.79 25.05 13.79L25.05 13.79Q24.53 13.79 24.24 14.11Q23.94 14.44 23.94 15.14L23.94 15.14L23.94 16.71Q23.94 17.08 24.04 17.33Q24.13 17.59 24.30 17.76Q24.46 17.93 24.69 18.01Q24.92 18.09 25.19 18.09L25.19 18.09Q25.69 18.09 26.03 17.83Q26.38 17.57 26.56 17.13L26.56 17.13L27.00 17.38Q26.90 17.68 26.71 17.94Q26.53 18.20 26.27 18.39Q26.01 18.58 25.68 18.69Q25.35 18.80 24.97 18.80Z" fill="#fff" />
    </svg>
  );
}

/** The event name in small-caps serif, set beside the mark. */
export function BrandName() {
  return (
    <span className="block whitespace-nowrap font-serif text-[10.5px] font-semibold uppercase leading-[1.35] tracking-[0.08em] text-ink">
      <span className="block">Western International</span>
      <span className="block">Case Competition</span>
    </span>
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
  {
    group: "Analytics",
    items: [
      { page: "reports", label: "Reports", icon: BarChart3, table: "managerial queries" },
      { page: "database", label: "Database", icon: Database, table: "ERD · schema.sql · seed.sql" },
    ],
  },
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
      if (x) [name, sub] = [x.contact_name, `${x.company_name} · ${x.tier_name} sponsor`];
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
          <BrandName />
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
              onClick={() =>
                p.role === "judge" ? go("judges", p.account_id)
                : p.role === "competitor" && p.team_id ? go("teams", p.team_id)
                : p.role === "sponsor" ? go("sponsors")
                : go("organizers")
              }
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
