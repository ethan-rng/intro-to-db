import { useApi, type Overview as OverviewData } from "../api";
import { navigate } from "../router";
import { Badge, BarChart, Card, DataTable, ErrorBox, Loading, Meter, PageHeader, Stat, money, num, time } from "../ui";

export function Overview() {
  const { data, error, reload } = useApi<OverviewData>("/overview");
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (!data) return <Loading />;
  const c = data.counts;
  const total = c.scored + c.pending;

  return (
    <>
      <PageHeader title="Overview" description="Live from MySQL: registrations, judging progress, standings and sponsorship for the Western International Case Competition 2026." />

      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        <Stat label="Competitors" value={num(c.competitors)} sub={`${num(c.schools)} schools`} />
        <Stat label="Teams" value={num(c.teams)} sub={`${num(c.presentations)} presentations`} />
        <Stat label="Judges" value={num(c.judges)} sub={`${num(c.organizers)} organizers`} />
        <Stat label="Scores in" value={`${Math.round((c.scored / Math.max(1, total)) * 100)}%`} sub={`${num(c.scored)} of ${num(total)} · ${num(c.pending)} pending`} />
        <Stat label="Sponsorship" value={money(c.raised)} sub={`${num(c.sponsors)} sponsors`} />
        <Stat label="Prize pool" value={money(c.prize_pool)} sub="cash prizes" accent />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-5">
        <Card title="Leaderboard" subtitle={`${data.leaderboard[0]?.round_name ?? "Latest"} round · average judge score minus penalties`} flush className="xl:col-span-3">
          <DataTable
            rows={data.leaderboard}
            rowKey={(r) => r.presentation_id}
            onRowClick={(r) => navigate("presentations", r.presentation_id)}
            columns={[
              { key: "rank", label: "#", width: "40px", render: (r) => <span className="text-ink-faint tabular">{data.leaderboard.indexOf(r) + 1}</span> },
              { key: "team_name", label: "Team", render: (r) => <span className="font-medium">{r.team_name}</span> },
              { key: "room", label: "Room", render: (r) => <span className="text-ink-muted">{r.room}</span> },
              { key: "scored", label: "Scores", render: (r) => <Meter value={r.scored} max={r.judges} /> },
              { key: "avg_score", label: "Raw avg", align: "right", render: (r) => <span className="text-ink-muted">{num(r.avg_score, 1)}</span> },
              { key: "adj_score", label: "Adjusted", align: "right", render: (r) => num(r.adj_score, 1) },
              { key: "penalty_pts", label: "Penalty", align: "right", render: (r) => (r.penalty_pts ? <span className="text-bad">−{r.penalty_pts}</span> : "—") },
              { key: "net_score", label: "Net", align: "right", render: (r) => <span className="font-semibold">{num(r.net_score, 1)}</span> },
            ]}
          />
        </Card>

        <Card title="Score distribution" subtitle={`${num(c.scored)} submitted judge scores`} className="xl:col-span-2">
          <BarChart data={data.distribution.map((d) => ({ label: d.bucket === 90 ? "90+" : `${d.bucket}s`, value: d.n }))} height={190} />
        </Card>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-5">
        <Card title="Rounds" subtitle="round · presentation · judge_assignment" flush className="xl:col-span-3">
          <DataTable
            rows={data.rounds}
            rowKey={(r) => r.round_id}
            onRowClick={() => navigate("presentations")}
            columns={[
              { key: "round_name", label: "Round", render: (r) => <span className="font-medium">{r.round_number}. {r.round_name}</span> },
              { key: "window", label: "Window (UTC)", render: (r) => <span className="text-ink-muted tabular">{time(r.start_time)}–{time(r.end_time)}</span> },
              { key: "presentations", label: "Presentations", align: "right" },
              { key: "scored", label: "Scores submitted", render: (r) => <Meter value={r.scored} max={r.assignments} tone="green" /> },
              { key: "avg_score", label: "Avg score", align: "right", render: (r) => num(r.avg_score, 1) },
            ]}
          />
        </Card>

        <Card title="Largest penalties" flush className="xl:col-span-2">
          <ul className="m-0 list-none p-0">
            {data.penalties.map((p) => (
              <li key={p.penalty_id} className="flex items-center justify-between gap-3 border-b border-line-soft px-5 py-2.5 last:border-b-0">
                <div className="min-w-0">
                  <div className="truncate text-[13px] font-medium text-ink">{p.team_name}</div>
                  <div className="truncate text-xs text-ink-muted">
                    {p.reason} · {p.round_name}
                  </div>
                </div>
                <Badge tone="red">−{p.points_deducted}</Badge>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
