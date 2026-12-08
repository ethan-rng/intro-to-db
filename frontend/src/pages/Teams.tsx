import { useState } from "react";
import { Trophy } from "lucide-react";
import { useApi, type TeamDetail, type TeamRow } from "../api";
import { navigate } from "../router";
import { Badge, Card, DataTable, Drawer, ErrorBox, Loading, Meter, PageHeader, inputClass, money, num } from "../ui";

export function Teams({ id }: { id: number | null }) {
  const [search, setSearch] = useState("");
  const list = useApi<TeamRow[]>(`/teams${search.trim() ? `?q=${encodeURIComponent(search.trim())}` : ""}`);

  return (
    <>
      <PageHeader title="Teams" description="Teams and their competitors. A competitor is a user account that belongs to one team and one school." />
      <Card
        flush
        title={list.data ? `${num(list.data.length)} teams` : "Teams"}
        actions={<input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Filter by name" className={`${inputClass} w-56`} />}
      >
        {list.error ? (
          <div className="p-5">
            <ErrorBox message={list.error} onRetry={list.reload} />
          </div>
        ) : !list.data ? (
          <Loading />
        ) : (
          <DataTable
            rows={list.data}
            rowKey={(r) => r.team_id}
            onRowClick={(r) => navigate("teams", r.team_id)}
            maxHeight={680}
            columns={[
              { key: "team_name", label: "Team", render: (r) => <span className="font-medium">{r.team_name}</span> },
              { key: "members", label: "Members", align: "right" },
              { key: "schools", label: "School(s)", render: (r) => <span className="text-ink-muted">{r.schools ?? "—"}</span> },
              {
                key: "furthest_round",
                label: "Furthest round",
                render: (r) => (r.furthest_round ? <Badge tone={r.furthest_round > 1 ? "brand" : "neutral"}>{r.furthest_round > 1 ? "Finalist" : "Preliminary"}</Badge> : "—"),
              },
              { key: "avg_score", label: "Avg score", align: "right", render: (r) => num(r.avg_score, 1) },
              {
                key: "prizes",
                label: "Prizes",
                align: "right",
                render: (r) =>
                  r.prizes ? (
                    <span className="inline-flex items-center gap-1 font-semibold text-brand-dark">
                      <Trophy className="size-3.5" />
                      {r.prizes}
                    </span>
                  ) : (
                    "—"
                  ),
              },
            ]}
          />
        )}
      </Card>
      <TeamDrawer id={id} />
    </>
  );
}

function TeamDrawer({ id }: { id: number | null }) {
  const { data, error, reload } = useApi<TeamDetail>(id ? `/teams/${id}` : null);
  const show = data && data.team.team_id === id;
  return (
    <Drawer open={id !== null} onClose={() => navigate("teams")} title={show ? data.team.team_name : "Team"} subtitle={show ? `Team #${data.team.team_id} · ${data.members.length} competitors` : undefined}>
      {error && <ErrorBox message={error} onRetry={reload} />}
      {!show && !error && <Loading />}
      {show && (
        <>
          <Card title="Competitors" subtitle="competitor ⋈ user_account ⋈ school · click a competitor for their view" flush>
            <DataTable
              rows={data.members}
              rowKey={(m) => m.account_id}
              onRowClick={(m) => navigate("competitor-view", m.account_id)}
              columns={[
                { key: "name", label: "Name", render: (m) => <span className="font-medium">{m.name}</span> },
                { key: "email", label: "Email", render: (m) => <span className="text-ink-muted">{m.email}</span> },
                { key: "school", label: "School" },
                { key: "program", label: "Program", render: (m) => m.program ?? "—" },
                { key: "year_of_study", label: "Year", align: "right", render: (m) => m.year_of_study ?? "—" },
              ]}
            />
          </Card>
          <Card title="Presentations" flush>
            <DataTable
              rows={data.presentations}
              rowKey={(p) => p.presentation_id}
              onRowClick={(p) => navigate("presentations", p.presentation_id)}
              columns={[
                { key: "round_name", label: "Round", render: (p) => <Badge tone={p.round_number > 1 ? "brand" : "neutral"}>{p.round_name}</Badge> },
                { key: "room", label: "Room" },
                { key: "scored", label: "Scores", render: (p) => <Meter value={p.scored} max={p.judges} /> },
                { key: "avg_score", label: "Raw avg", align: "right", render: (p) => <span className="text-ink-muted">{num(p.avg_score, 1)}</span> },
                { key: "adj_score", label: "Adjusted", align: "right", render: (p) => num(p.adj_score, 1) },
                { key: "net_score", label: "Net", align: "right", render: (p) => <span className="font-semibold">{num(p.net_score, 1)}</span> },
              ]}
            />
          </Card>
          <Card title="Prizes won" flush>
            <DataTable
              rows={data.prizes}
              rowKey={(p) => p.prize_id}
              empty="No prizes yet"
              columns={[
                { key: "prize_name", label: "Prize", render: (p) => <span className="font-medium">{p.prize_name}</span> },
                { key: "company_name", label: "Sponsor" },
                { key: "placement", label: "Place", align: "right", render: (p) => p.placement ?? "—" },
                { key: "cash_value", label: "Cash", align: "right", render: (p) => money(p.cash_value) },
              ]}
            />
          </Card>
        </>
      )}
    </Drawer>
  );
}
