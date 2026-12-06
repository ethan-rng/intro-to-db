import { useEffect, useState, type ReactNode } from "react";
import { AtSign, Check, Circle, Clock, GraduationCap, Mail, MapPin, MessageSquare, Minus, School, Trophy, UserRound, X } from "lucide-react";
import { useApi, type CompetitorPortal, type Directory, type RankedPresentation } from "../api";
import { navigate, rememberId } from "../router";
import { Badge, Card, DataTable, ErrorBox, Loading, PageHeader, inputClass, money, num, time } from "../ui";

/**
 * What one competitor sees. Everything is read-only and derived from the existing
 * tables (see GET /api/portal/competitors/:id); the data model is unchanged.
 */
export function CompetitorView({ id }: { id: number | null }) {
  useEffect(() => {
    if (id) rememberId("competitor-view", id);
  }, [id]);
  if (!id) return <PickCompetitor />;
  return <CompetitorHome id={id} />;
}

function ordinal(n: number) {
  const teen = n % 100 >= 11 && n % 100 <= 13;
  const suffix = teen ? "th" : ({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[n % 10] ?? "th";
  return `${n}${suffix}`;
}
const topPct = (p: RankedPresentation) => Math.max(1, Math.ceil((p.round_rank / p.round_teams) * 100));

type Tab = "results" | "feedback" | "team" | "prizes" | "schedule";

function CompetitorHome({ id }: { id: number }) {
  const { data, error, reload } = useApi<CompetitorPortal>(`/portal/competitors/${id}`);
  const [tab, setTab] = useState<Tab>("results");
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (!data || data.me.account_id !== id) return <Loading />;
  const d = data;
  const { me } = d;

  const tabs: { id: Tab; label: string; count?: number }[] = [
    { id: "results", label: "Results" },
    { id: "feedback", label: "Judge feedback", count: d.feedback.length },
    { id: "team", label: "Team & school" },
    { id: "prizes", label: "Prizes & sponsors", count: d.prizes.length || undefined },
    { id: "schedule", label: "Schedule & help" },
  ];

  return (
    <>
      <PageHeader title={`Hi, ${me.first_name}`} description={`Your Western International Case Competition 2026 dashboard for team ${me.team_name}. Scores update as judges submit them.`} />

      <div className="-mt-3 mb-6 flex flex-wrap gap-x-5 gap-y-1.5 text-[13px] text-ink-muted">
        <Chip icon={School}>
          {me.school}
          {me.city ? `, ${me.city}` : ""}
        </Chip>
        <Chip icon={GraduationCap}>{[me.program, me.year_of_study ? `Year ${me.year_of_study}` : null].filter(Boolean).join(" · ") || "Program not set"}</Chip>
        <Chip icon={AtSign}>{me.username}</Chip>
        <Chip icon={Mail}>{me.email}</Chip>
      </div>

      <Journey d={d} />

      <div className="mt-8 flex gap-1 overflow-x-auto border-b border-line [scrollbar-width:none]" role="tablist">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`-mb-px flex items-center gap-1.5 whitespace-nowrap border-b-2 px-3.5 py-2.5 text-[13.5px] font-medium transition-colors ${
              tab === t.id ? "border-action text-action" : "border-transparent text-ink-muted hover:text-ink"
            }`}
          >
            {t.label}
            {t.count !== undefined && <span className="bg-sunken px-1.5 text-2xs text-ink-muted tabular">{t.count}</span>}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {tab === "results" && <Results d={d} />}
        {tab === "feedback" && <Feedback d={d} />}
        {tab === "team" && <TeamTab d={d} />}
        {tab === "prizes" && <PrizesTab d={d} />}
        {tab === "schedule" && <ScheduleTab d={d} />}
      </div>
    </>
  );
}

function Chip({ icon: Icon, children }: { icon: typeof School; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <Icon className="size-3.5 text-ink-faint" />
      {children}
    </span>
  );
}

// ---------------------------------------------------------------------------
// Journey: registered → each round → prizes, in one strip
// ---------------------------------------------------------------------------

type StepState = "done" | "current" | "missed" | "upcoming";

function Journey({ d }: { d: CompetitorPortal }) {
  const byRound = new Map(d.presentations.map((p) => [p.round_id, p]));
  const steps: { title: string; state: StepState; main: string; sub: string }[] = [
    { title: "Registered", state: "done", main: d.me.team_name, sub: `${d.teammates.length} members` },
  ];
  // A team is out once it presented in a round and didn't appear in the next one.
  let out = false;
  for (const r of d.schedule) {
    const p = byRound.get(r.round_id);
    if (p) {
      out = !p.advanced && p.next_round_teams !== null;
      const scored = p.net_score !== null;
      steps.push({
        title: `${r.round_name} round`,
        state: scored && p.scored === p.judges ? "done" : "current",
        main: scored ? `${ordinal(p.round_rank)} of ${p.round_teams}` : "Awaiting scores",
        sub: scored ? `Net ${num(p.net_score, 1)} · top ${topPct(p)}%` : `${p.scored}/${p.judges} judges in`,
      });
    } else {
      steps.push({
        title: `${r.round_name} round`,
        state: out ? "missed" : "upcoming",
        main: out ? "Did not advance" : "Not scheduled",
        sub: `${r.presentations} teams presented`,
      });
      out = true;
    }
  }
  const cash = d.prizes.reduce((t, p) => t + (p.cash_value ?? 0), 0);
  steps.push({
    title: "Prizes",
    state: d.prizes.length ? "done" : "upcoming",
    main: d.prizes.length ? `${d.prizes.length} won` : "None yet",
    sub: d.prizes.length ? `${money(cash)} in cash` : `${d.openPrizes.length} still open`,
  });

  return (
    <ol className="m-0 grid list-none grid-cols-2 gap-px border border-line bg-line p-0 md:grid-flow-col md:auto-cols-fr md:grid-cols-none">
      {steps.map((s, i) => (
        <li key={i} className={`bg-surface px-4 py-3.5 ${s.state === "done" ? "shadow-[inset_0_3px_0_#22A354]" : ""}`}>
          <div className="flex items-center gap-2 text-2xs font-semibold uppercase tracking-[0.06em] text-ink-faint">
            <StepIcon state={s.state} />
            {s.title}
          </div>
          <div className={`mt-1.5 text-[17px] font-semibold ${s.state === "missed" ? "text-ink-faint" : "text-ink"}`}>{s.main}</div>
          <div className="mt-0.5 text-xs text-ink-muted">{s.sub}</div>
        </li>
      ))}
    </ol>
  );
}

function StepIcon({ state }: { state: StepState }) {
  const base = "flex size-4 items-center justify-center rounded-full";
  if (state === "done")
    return (
      <span className={`${base} bg-ok text-white`}>
        <Check className="size-2.5" strokeWidth={3} />
      </span>
    );
  if (state === "current")
    return (
      <span className={`${base} border-2 border-ok`}>
        <span className="size-1.5 rounded-full bg-ok" />
      </span>
    );
  if (state === "missed")
    return (
      <span className={`${base} bg-line-strong text-white`}>
        <X className="size-2.5" strokeWidth={3} />
      </span>
    );
  return <Circle className="size-4 text-line-strong" />;
}

// ---------------------------------------------------------------------------
// Results tab
// ---------------------------------------------------------------------------

function Results({ d }: { d: CompetitorPortal }) {
  if (d.presentations.length === 0) return <Empty>Your team hasn't been scheduled to present yet.</Empty>;
  return (
    <div className="flex flex-col gap-6">
      {[...d.presentations].reverse().map((p) => (
        <RoundCard key={p.presentation_id} p={p} d={d} />
      ))}
    </div>
  );
}

function RoundCard({ p, d }: { p: RankedPresentation; d: CompetitorPortal }) {
  const scores = d.feedback.filter((f) => f.presentation_id === p.presentation_id).map((f) => f.score);
  const panel = d.panel.filter((x) => x.presentation_id === p.presentation_id);
  const staff = people(d.staff.filter((x) => x.presentation_id === p.presentation_id));
  const near = d.neighbours.filter((n) => n.round_id === p.round_id);
  const dist = d.distribution.filter((x) => x.round_id === p.round_id);
  const scored = p.net_score !== null;

  let outcome: ReactNode = null;
  if (p.next_round_teams !== null)
    outcome = p.advanced ? (
      <Badge tone="green">Advanced · 1 of {p.next_round_teams} teams</Badge>
    ) : (
      <Badge>Did not advance · {p.next_round_teams} of {p.round_teams} went on</Badge>
    );
  else if (scored) outcome = <Badge tone="brand">Final placing: {ordinal(p.round_rank)}</Badge>;

  return (
    <section className="border border-line bg-surface">
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-line-soft px-5 py-4">
        <div>
          <h2 className="m-0 text-[17px] font-semibold text-ink">{p.round_name} round</h2>
          <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-muted">
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3.5" /> {p.room}
            </span>
            <span className="inline-flex items-center gap-1 tabular">
              <Clock className="size-3.5" /> {time(p.start_time)}–{time(p.end_time)} UTC
            </span>
          </div>
        </div>
        {outcome}
      </header>

      <div className="grid grid-cols-1 divide-y divide-line-soft lg:grid-cols-[1fr_1fr] lg:divide-x lg:divide-y-0">
        {/* Left: placing and how the score was worked out */}
        <div className="px-5 py-5">
          <div className="flex items-end gap-6">
            <div>
              <div className="text-2xs font-semibold uppercase tracking-[0.06em] text-ink-faint">Placing</div>
              <div className="mt-1 text-[34px] font-semibold leading-none text-ink tabular">{scored ? ordinal(p.round_rank) : "—"}</div>
              <div className="mt-1.5 text-xs text-ink-muted">{scored ? `of ${p.round_teams} teams · top ${topPct(p)}%` : "Waiting for judges"}</div>
            </div>
            <div>
              <div className="text-2xs font-semibold uppercase tracking-[0.06em] text-ink-faint">Net score</div>
              <div className="mt-1 text-[34px] font-semibold leading-none text-brand-dark tabular">{num(p.net_score, 1)}</div>
              <div className="mt-1.5 text-xs text-ink-muted">out of 100</div>
            </div>
          </div>

          <div className="mt-5 text-2xs font-semibold uppercase tracking-[0.06em] text-ink-faint">How it's calculated</div>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-[13px] text-ink">
            {scores.length ? (
              scores.map((s, i) => (
                <span key={i} className="border border-line bg-sunken px-2 py-0.5 font-semibold tabular">
                  {s}
                </span>
              ))
            ) : (
              <span className="text-ink-faint">No scores yet</span>
            )}
            {p.scored < p.judges && <span className="text-xs text-ink-muted">+ {p.judges - p.scored} pending</span>}
            <span className="text-ink-faint">→</span>
            <span>
              average <b className="tabular">{num(p.avg_score, 1)}</b>
            </span>
            <Minus className="size-3.5 text-ink-faint" />
            <span className={p.penalty_pts ? "text-bad" : ""}>
              penalties <b className="tabular">{p.penalty_pts}</b>
            </span>
            <span className="text-ink-faint">=</span>
            <span>
              net <b className="tabular">{num(p.net_score, 1)}</b>
            </span>
          </div>
          {d.penalties
            .filter((x) => x.presentation_id === p.presentation_id)
            .map((x) => (
              <div key={x.penalty_id} className="mt-1.5 text-xs text-bad">
                −{x.points_deducted}: {x.reason}
              </div>
            ))}

          <div className="mt-5 text-2xs font-semibold uppercase tracking-[0.06em] text-ink-faint">Compared with the round</div>
          <ScoreScale you={p.net_score} avg={p.round_avg} top={p.round_top} />
        </div>

        {/* Right: who's around you, and the shape of the round */}
        <div className="px-5 py-5">
          <div className="text-2xs font-semibold uppercase tracking-[0.06em] text-ink-faint">Nearby in the standings</div>
          <table className="mt-2 w-full border-collapse text-[13px]">
            <tbody>
              {near.map((n) => {
                const mine = n.team_id === p.team_id;
                return (
                  <tr key={n.team_id} className={mine ? "bg-brand-soft font-semibold text-brand-dark" : "border-b border-line-soft text-ink"}>
                    <td className="w-12 py-1.5 pl-2 tabular text-ink-faint">{n.net_score === null ? "—" : ordinal(n.round_rank)}</td>
                    <td className="py-1.5">
                      {n.team_name}
                      {mine && " (you)"}
                    </td>
                    <td className="py-1.5 pr-2 text-right tabular">{num(n.net_score, 1)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          <div className="mt-5 text-2xs font-semibold uppercase tracking-[0.06em] text-ink-faint">Score distribution · {p.round_name}</div>
          <Histogram rows={dist} you={p.net_score} />
        </div>
      </div>

      <div className="grid grid-cols-1 divide-y divide-line-soft border-t border-line-soft md:grid-cols-2 md:divide-x md:divide-y-0">
        <div className="px-5 py-4">
          <div className="text-2xs font-semibold uppercase tracking-[0.06em] text-ink-faint">Your judging panel</div>
          <ul className="m-0 mt-2 list-none space-y-1.5 p-0">
            {panel.map((j) => (
              <li key={j.assignment_id} className="flex items-center justify-between gap-3 text-[13px]">
                <span className="inline-flex items-center gap-2">
                  <UserRound className="size-3.5 text-ink-faint" />
                  {j.job_title ?? "Judge"} <span className="text-ink-muted">· {j.affiliation}</span>
                </span>
                {j.submitted ? <Badge tone="green">Scored</Badge> : <Badge tone="pending">Pending</Badge>}
              </li>
            ))}
          </ul>
          <p className="m-0 mt-2 text-2xs text-ink-faint">Names are hidden and scores aren't linked to individual judges.</p>
        </div>
        <div className="px-5 py-4">
          <div className="text-2xs font-semibold uppercase tracking-[0.06em] text-ink-faint">Organizers in {p.room} during this round</div>
          {staff.length === 0 ? (
            <p className="m-0 mt-2 text-[13px] text-ink-faint">No one rostered in this room.</p>
          ) : (
            <ul className="m-0 mt-2 list-none space-y-1.5 p-0">
              {staff.slice(0, 6).map((s) => (
                <li key={s.email} className="flex flex-wrap items-center justify-between gap-x-3 text-[13px]">
                  <span>
                    <span className="font-medium">{s.name}</span> <span className="text-ink-muted">· {s.roles}</span>
                  </span>
                  <span className="text-xs text-ink-faint tabular">
                    {time(s.start_time)}–{time(s.end_time)}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {staff.length > 6 && (
            <p className="m-0 mt-2 text-2xs text-ink-faint">
              and {staff.length - 6} more · full list under Schedule &amp; help
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

/** A 0–100 track with markers for your score, the round average and the round's top score. */
function ScoreScale({ you, avg, top }: { you: number | null; avg: number | null; top: number | null }) {
  const pos = (v: number) => `${Math.max(0, Math.min(100, v))}%`;
  return (
    <div className="mt-2">
      <div className="relative h-8">
        <div className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 bg-line-soft" />
        {you !== null && <div className="absolute top-1/2 h-1.5 -translate-y-1/2 bg-brand" style={{ width: pos(you) }} />}
        {avg !== null && <Marker at={pos(avg)} className="bg-ink-muted" />}
        {top !== null && <Marker at={pos(top)} className="bg-ink" />}
        {you !== null && <Marker at={pos(you)} className="h-5 w-1 bg-brand-dark" />}
      </div>
      <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-muted">
        <Legend className="bg-brand-dark">You {num(you, 1)}</Legend>
        <Legend className="bg-ink-muted">Round average {num(avg, 1)}</Legend>
        <Legend className="bg-ink">Top score {num(top, 1)}</Legend>
      </div>
    </div>
  );
}
function Marker({ at, className }: { at: string; className: string }) {
  return <span className={`absolute top-1/2 h-3.5 w-0.5 -translate-x-1/2 -translate-y-1/2 ${className}`} style={{ left: at }} />;
}
function Legend({ className, children }: { className: string; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 tabular">
      <span className={`inline-block h-2.5 w-1 ${className}`} />
      {children}
    </span>
  );
}

/** Net-score histogram (buckets of 5) with the competitor's bucket highlighted. */
function Histogram({ rows, you }: { rows: { bucket: number; n: number }[]; you: number | null }) {
  if (!rows.length) return <p className="m-0 mt-2 text-[13px] text-ink-faint">No scores yet</p>;
  const lo = Math.min(...rows.map((r) => r.bucket));
  const hi = Math.max(...rows.map((r) => r.bucket));
  const counts = new Map(rows.map((r) => [r.bucket, r.n]));
  const buckets: number[] = [];
  for (let b = lo; b <= hi; b += 5) buckets.push(b);
  const max = Math.max(...rows.map((r) => r.n));
  const mine = you === null ? null : Math.floor(you / 5) * 5;
  return (
    <div className="mt-2">
      <div className="flex h-24 items-end gap-1 border-b border-line">
        {buckets.map((b) => {
          const n = counts.get(b) ?? 0;
          return (
            <div key={b} className="group relative flex h-full flex-1 flex-col justify-end" title={`${b}–${b + 4.9}: ${n} teams`}>
              <div className={`min-h-[2px] ${b === mine ? "bg-brand-dark" : "bg-line-strong"}`} style={{ height: `${(n / max) * 100}%` }} />
            </div>
          );
        })}
      </div>
      <div className="mt-1 flex justify-between text-2xs text-ink-faint tabular">
        <span>{lo}</span>
        {mine !== null && <span className="font-semibold text-brand-dark">your team: {mine}–{mine + 4.9}</span>}
        <span>{hi + 5}</span>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Other tabs
// ---------------------------------------------------------------------------

function Feedback({ d }: { d: CompetitorPortal }) {
  if (d.feedback.length === 0) return <Empty>No judge has submitted feedback yet.</Empty>;
  const rounds = [...new Set(d.feedback.map((f) => f.round_name))];
  return (
    <div className="flex flex-col gap-6">
      {rounds.map((round) => {
        const items = d.feedback.filter((f) => f.round_name === round);
        const avg = items.reduce((t, f) => t + f.score, 0) / items.length;
        return (
          <Card key={round} title={`${round} round`} subtitle={`${items.length} judge${items.length === 1 ? "" : "s"} · average ${num(avg, 1)}`} flush>
            <ul className="m-0 list-none divide-y divide-line-soft p-0">
              {items.map((f) => (
                <li key={f.assignment_id} className="flex items-start gap-4 px-5 py-3.5">
                  <span className="flex h-10 w-12 shrink-0 items-center justify-center border border-brand/30 bg-brand-soft text-[17px] font-semibold text-brand-dark tabular">{f.score}</span>
                  <div className="min-w-0 flex-1">
                    <div className={`flex items-start gap-1.5 text-[14px] ${f.comment ? "text-ink" : "text-ink-faint"}`}>
                      <MessageSquare className="mt-0.5 size-3.5 shrink-0 text-ink-faint" />
                      {f.comment ?? "No written comment"}
                    </div>
                    <div className="mt-1 text-xs text-ink-faint">Submitted {time(f.submitted_at)} UTC</div>
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        );
      })}
      {d.penalties.length > 0 && (
        <Card title="Penalties" subtitle="Deducted from the average to give your net score" flush>
          <DataTable
            rows={d.penalties}
            rowKey={(x) => x.penalty_id}
            columns={[
              { key: "round_name", label: "Round" },
              { key: "reason", label: "Reason" },
              { key: "points_deducted", label: "Points", align: "right", render: (x) => <span className="text-bad">−{x.points_deducted}</span> },
            ]}
          />
        </Card>
      )}
    </div>
  );
}

function TeamTab({ d }: { d: CompetitorPortal }) {
  const roundName = (n: number | null) => d.schedule.find((r) => r.round_number === n)?.round_name ?? "—";
  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
      <Card title={d.me.team_name} subtitle="Your teammates" flush>
        <DataTable
          rows={d.teammates}
          rowKey={(m) => m.account_id}
          columns={[
            {
              key: "name",
              label: "Name",
              render: (m) => (
                <span className="font-medium">
                  {m.name} {m.account_id === d.me.account_id && <span className="font-normal text-ink-faint">(you)</span>}
                </span>
              ),
            },
            { key: "email", label: "Email", render: (m) => <span className="text-ink-muted">{m.email}</span> },
            { key: "school", label: "School" },
            { key: "program", label: "Program", render: (m) => `${m.program ?? "—"}${m.year_of_study ? ` · Y${m.year_of_study}` : ""}` },
          ]}
        />
      </Card>
      <Card title={d.me.school} subtitle={`${d.school.length} teams with students from your school`} flush>
        <DataTable
          rows={d.school}
          rowKey={(t) => t.team_id}
          maxHeight={420}
          columns={[
            {
              key: "team_name",
              label: "Team",
              render: (t) => (
                <span className={t.team_id === d.me.team_id ? "font-semibold text-brand-dark" : "font-medium"}>
                  {t.team_name}
                  {t.team_id === d.me.team_id && " (you)"}
                </span>
              ),
            },
            { key: "from_school", label: "Students", align: "right" },
            { key: "furthest_round", label: "Furthest round", render: (t) => <Badge tone={(t.furthest_round ?? 0) > 1 ? "brand" : "neutral"}>{roundName(t.furthest_round)}</Badge> },
            { key: "prizes", label: "Prizes", align: "right", render: (t) => t.prizes || "—" },
          ]}
        />
      </Card>
    </div>
  );
}

function PrizesTab({ d }: { d: CompetitorPortal }) {
  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
      <div className="flex flex-col gap-6">
        <Card title="Prizes you won" subtitle={d.prizes.length ? `${money(d.prizes.reduce((t, p) => t + (p.cash_value ?? 0), 0))} in total` : undefined} flush>
          <DataTable
            rows={d.prizes}
            rowKey={(p) => p.prize_id}
            empty="No prizes yet"
            columns={[
              {
                key: "prize_name",
                label: "Prize",
                render: (p) => (
                  <span className="inline-flex items-center gap-1.5 font-semibold text-brand-dark">
                    <Trophy className="size-3.5" /> {p.prize_name}
                  </span>
                ),
              },
              { key: "company_name", label: "Sponsor", render: (p) => <span className="text-ink-muted">{p.company_name}</span> },
              { key: "placement", label: "Place", align: "right", render: (p) => (p.placement ? ordinal(p.placement) : "—") },
              { key: "cash_value", label: "Cash", align: "right", render: (p) => money(p.cash_value) },
            ]}
          />
        </Card>
        <Card title="Prizes still open" subtitle="Not yet awarded to any team" flush>
          <DataTable
            rows={d.openPrizes}
            rowKey={(p) => p.prize_id}
            empty="Every prize has been awarded"
            columns={[
              { key: "prize_name", label: "Prize", render: (p) => <span className="font-medium">{p.prize_name}</span> },
              { key: "company_name", label: "Sponsor", render: (p) => <span className="text-ink-muted">{p.company_name}</span> },
              { key: "cash_value", label: "Cash", align: "right", render: (p) => money(p.cash_value) },
            ]}
          />
        </Card>
      </div>
      <Card title="Sponsor booths" subtitle="Sponsors whose tier includes a booth · “Judged you” means one of their judges was on your panel" flush>
        <DataTable
          rows={d.booths}
          rowKey={(s) => s.sponsor_id}
          maxHeight={620}
          columns={[
            { key: "company_name", label: "Sponsor", render: (s) => <span className="font-medium">{s.company_name}</span> },
            { key: "tier_name", label: "Tier", render: (s) => <Badge tone={s.tier_name === "Platinum" || s.tier_name === "Gold" ? "brand" : "neutral"}>{s.tier_name}</Badge> },
            { key: "met_team", label: "", align: "right", render: (s) => (s.met_team ? <Badge tone="green">Judged you</Badge> : null) },
          ]}
        />
      </Card>
    </div>
  );
}

function ScheduleTab({ d }: { d: CompetitorPortal }) {
  const contacts = people(d.staff);
  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
      <Card title="Event schedule" subtitle="All times UTC" flush className="xl:col-span-2">
        <DataTable
          rows={d.schedule}
          rowKey={(r) => r.round_id}
          columns={[
            { key: "round_name", label: "Round", render: (r) => <span className="font-medium">{r.round_number}. {r.round_name}</span> },
            { key: "window", label: "Time", render: (r) => <span className="tabular">{time(r.start_time)}–{time(r.end_time)}</span> },
            { key: "presentations", label: "Teams", align: "right" },
            {
              key: "your_room",
              label: "Your room",
              render: (r) => (r.your_room ? <span className="font-semibold text-brand-dark">{r.your_room}</span> : <span className="text-ink-faint">Not presenting</span>),
            },
          ]}
        />
      </Card>
      <Card title="Who to ask" subtitle="Organizers on shift in your rooms while you present" flush className="xl:col-span-3">
        <DataTable
          rows={contacts}
          rowKey={(s) => s.email}
          empty="No organizers rostered in your rooms"
          columns={[
            { key: "name", label: "Organizer", render: (s) => <span className="font-medium">{s.name}</span> },
            {
              key: "roles",
              label: "Role",
              render: (s) => (
                <div>
                  {s.roles}
                  <div className="text-xs text-ink-faint">{s.department_name}</div>
                </div>
              ),
            },
            { key: "on", label: "On shift", render: (s) => <span className="whitespace-nowrap tabular">{time(s.start_time)}–{time(s.end_time)}</span> },
            { key: "email", label: "Email", render: (s) => <span className="text-ink-muted">{s.email}</span> },
          ]}
        />
      </Card>
    </div>
  );
}

/** One row per organizer: their roles joined, and the span from first shift start to last shift end. */
function people(rows: CompetitorPortal["staff"]) {
  const by = new Map<string, { name: string; email: string; department_name: string; roles: string; start_time: string; end_time: string }>();
  for (const s of rows) {
    const role = s.shift_role ?? s.department_name;
    const cur = by.get(s.email);
    if (!cur) by.set(s.email, { name: s.name, email: s.email, department_name: s.department_name, roles: role, start_time: s.start_time, end_time: s.end_time });
    else {
      if (!cur.roles.split(", ").includes(role)) cur.roles += `, ${role}`;
      if (s.start_time < cur.start_time) cur.start_time = s.start_time;
      if (s.end_time > cur.end_time) cur.end_time = s.end_time;
    }
  }
  return [...by.values()].sort((a, b) => a.start_time.localeCompare(b.start_time));
}

function Empty({ children }: { children: ReactNode }) {
  return <div className="border border-line bg-surface px-5 py-6 text-sm text-ink-muted">{children}</div>;
}

function PickCompetitor() {
  const { data, error, reload } = useApi<Directory>("/portal/directory");
  const [q, setQ] = useState("");
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (!data) return <Loading />;
  const needle = q.trim().toLowerCase();
  const rows = data.competitors.filter((c) => `${c.name} ${c.team_name}`.toLowerCase().includes(needle));
  return (
    <>
      <PageHeader title="Competitor view" description="Pick a competitor to see the console as they would: their team's results, judge feedback, prizes and schedule." />
      <Card flush title={`${num(rows.length)} competitors`} actions={<input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter by name or team" className={`${inputClass} w-60`} />}>
        <DataTable
          rows={rows.slice(0, 300)}
          rowKey={(c) => c.account_id}
          onRowClick={(c) => navigate("competitor-view", c.account_id)}
          maxHeight={640}
          columns={[
            { key: "name", label: "Competitor", render: (c) => <span className="font-medium">{c.name}</span> },
            { key: "team_name", label: "Team", render: (c) => <span className="text-ink-muted">{c.team_name}</span> },
          ]}
        />
      </Card>
    </>
  );
}
