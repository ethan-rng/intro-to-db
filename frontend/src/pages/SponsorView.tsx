import { useEffect, useState } from "react";
import { Trophy } from "lucide-react";
import { useApi, type Directory, type SponsorPortal } from "../api";
import { navigate, rememberId } from "../router";
import { Badge, Card, DataTable, ErrorBox, Loading, PageHeader, Stat, date, inputClass, money, num } from "../ui";

/** What one sponsor sees: their tier and benefits, the judges they sent, the prizes they fund and the teams they met. */
export function SponsorView({ id }: { id: number | null }) {
  useEffect(() => {
    if (id) rememberId("sponsor-view", id);
  }, [id]);
  if (!id) return <PickSponsor />;
  return <SponsorHome id={id} />;
}

function SponsorHome({ id }: { id: number }) {
  const { data, error, reload } = useApi<SponsorPortal>(`/portal/sponsors/${id}`);
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (!data || data.sponsor.sponsor_id !== id) return <Loading />;

  const { sponsor: s, nextTier, judges, prizes, teams } = data;
  const prizeCash = prizes.reduce((t, p) => t + (p.cash_value ?? 0), 0);
  const awarded = prizes.filter((p) => p.team_id).length;
  const scores = judges.reduce((t, j) => t + j.scored, 0);
  const seatsShort = s.judge_seats > 0 && judges.length < s.judge_seats;
  const toNext = nextTier ? Math.max(0, nextTier.min_amount - s.amount) : 0;
  const progress = nextTier ? Math.min(1, (s.amount - s.min_amount) / Math.max(1, nextTier.min_amount - s.min_amount)) : 1;

  return (
    <>
      <PageHeader
        title={s.company_name}
        description={`${s.tier_name} sponsor of the Western International Case Competition 2026${s.signed_date ? `, signed ${date(s.signed_date)}` : ""}. Everything below comes from your sponsor, judge and prize rows.`}
      />

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Stat label="Contribution" value={money(s.amount)} sub={`#${s.amount_rank} of ${s.sponsor_count} sponsors`} accent />
        <Stat label="Tier" value={s.tier_name} sub={s.booth_included ? "Booth included" : "No booth"} />
        <Stat
          label="Judge seats"
          value={`${judges.length}/${s.judge_seats}`}
          sub={seatsShort ? <span className="text-bad">{s.judge_seats - judges.length} seat(s) unfilled</span> : `${num(scores)} scores submitted`}
        />
        <Stat label="Prizes funded" value={money(prizeCash)} sub={`${prizes.length} prize${prizes.length === 1 ? "" : "s"} · ${awarded} awarded`} />
      </div>

      <section className="mt-6 border border-line bg-surface px-5 py-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="m-0 text-[15px] font-semibold text-ink">Tier progress</h2>
          <span className="text-xs text-ink-muted">
            {nextTier
              ? toNext > 0
                ? `${money(toNext)} more reaches ${nextTier.tier_name}: ${nextTier.judge_seats} judge seats${nextTier.booth_included ? " and a booth" : ""}`
                : `Eligible for ${nextTier.tier_name}`
              : "You're in the top tier"}
          </span>
        </div>
        <div className="mt-3 h-2 bg-line-soft">
          <div className="h-full bg-brand" style={{ width: `${progress * 100}%` }} />
        </div>
        <div className="mt-1.5 flex justify-between text-2xs text-ink-faint tabular">
          <span>
            {s.tier_name} · {money(s.min_amount)}
          </span>
          {nextTier && (
            <span>
              {nextTier.tier_name} · {money(nextTier.min_amount)}
            </span>
          )}
        </div>
      </section>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Card title="Your judges" subtitle="judge rows linked to your sponsor_id" flush>
          <DataTable
            rows={judges}
            rowKey={(j) => j.account_id}
            empty="You haven't sent any judges"
            columns={[
              { key: "name", label: "Judge", render: (j) => <span className="font-medium">{j.name}</span> },
              { key: "job_title", label: "Title", render: (j) => <span className="text-ink-muted">{j.job_title ?? "—"}</span> },
              { key: "scored", label: "Scored", align: "right", render: (j) => `${j.scored}/${j.assigned}` },
              { key: "avg_given", label: "Avg given", align: "right", render: (j) => num(j.avg_given, 1) },
            ]}
          />
        </Card>

        <Card title="Your prizes" subtitle={`${money(prizeCash)} in cash prizes`} flush>
          <DataTable
            rows={prizes}
            rowKey={(p) => p.prize_id}
            empty="You aren't funding any prizes"
            columns={[
              { key: "prize_name", label: "Prize", render: (p) => <span className="font-medium">{p.prize_name}</span> },
              { key: "placement", label: "Place", align: "right", render: (p) => p.placement ?? "—" },
              { key: "cash_value", label: "Cash", align: "right", render: (p) => money(p.cash_value) },
              {
                key: "team_name",
                label: "Winner",
                render: (p) =>
                  p.team_name ? (
                    <div>
                      <span className="inline-flex items-center gap-1 font-medium text-brand-dark">
                        <Trophy className="size-3.5" /> {p.team_name}
                      </span>
                      {p.schools && <div className="text-xs text-ink-faint">{p.schools}</div>}
                    </div>
                  ) : (
                    <Badge tone="pending">Unawarded</Badge>
                  ),
              },
            ]}
          />
        </Card>
      </div>

      <Card title="Teams your judges rated highest" subtitle="Average of the scores your judges gave · useful for recruiting follow-ups" flush className="mt-6">
        <DataTable
          rows={teams}
          rowKey={(t) => t.team_id}
          empty="Your judges haven't scored any teams yet"
          columns={[
            { key: "rank", label: "#", width: "40px", render: (t) => <span className="text-ink-faint tabular">{teams.indexOf(t) + 1}</span> },
            { key: "team_name", label: "Team", render: (t) => <span className="font-medium">{t.team_name}</span> },
            { key: "schools", label: "School(s)", render: (t) => <span className="text-ink-muted">{t.schools ?? "—"}</span> },
            { key: "members", label: "Members", align: "right" },
            { key: "scores", label: "Your scores", align: "right" },
            { key: "avg_score", label: "Avg", align: "right", render: (t) => <span className="font-semibold">{num(t.avg_score, 1)}</span> },
          ]}
        />
      </Card>
    </>
  );
}

function PickSponsor() {
  const { data, error, reload } = useApi<Directory>("/portal/directory");
  const [q, setQ] = useState("");
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (!data) return <Loading />;
  const rows = data.sponsors.filter((s) => s.company_name.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <>
      <PageHeader title="Sponsor view" description="Pick a sponsor to see the console as they would: their tier, judges, prizes and the teams their judges met." />
      <Card flush title={`${num(rows.length)} sponsors`} actions={<input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter by company" className={`${inputClass} w-56`} />}>
        <DataTable
          rows={rows}
          rowKey={(s) => s.sponsor_id}
          onRowClick={(s) => navigate("sponsor-view", s.sponsor_id)}
          maxHeight={640}
          columns={[
            { key: "company_name", label: "Company", render: (s) => <span className="font-medium">{s.company_name}</span> },
            { key: "tier_name", label: "Tier", render: (s) => <Badge tone={s.tier_name === "Platinum" || s.tier_name === "Gold" ? "brand" : "neutral"}>{s.tier_name}</Badge> },
          ]}
        />
      </Card>
    </>
  );
}
