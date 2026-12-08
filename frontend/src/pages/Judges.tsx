import { useState } from "react";
import { useApi, type JudgeDetail, type JudgeRow } from "../api";
import { navigate } from "../router";
import { Badge, Card, DataTable, Drawer, ErrorBox, Loading, PageHeader, Stat, inputClass, num, time } from "../ui";
import { DeltaCell, ScoreCell, ScoreEntry } from "./shared";

export function Judges({ id }: { id: number | null }) {
  const [search, setSearch] = useState("");
  const list = useApi<JudgeRow[]>(`/judges${search.trim() ? `?q=${encodeURIComponent(search.trim())}` : ""}`);

  return (
    <>
      <PageHeader
        title="Judges"
        description="Judges are user accounts, either independent or sent by a sponsor. “vs panel” is the judge's harshness rating: their average gap from their co-panelists on the same presentations (their own score left out). Team results subtract it from each of the judge's raw scores."
      />
      <Card
        flush
        title={list.data ? `${num(list.data.length)} judges` : "Judges"}
        subtitle="Sorted by pending scores"
        actions={<input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Filter by name or sponsor" className={`${inputClass} w-60`} />}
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
            rowKey={(r) => r.account_id}
            onRowClick={(r) => navigate("judges", r.account_id)}
            maxHeight={680}
            columns={[
              { key: "name", label: "Judge", render: (r) => <span className="font-medium">{r.name}</span> },
              { key: "job_title", label: "Title", render: (r) => <span className="text-ink-muted">{r.job_title ?? "—"}</span> },
              {
                key: "affiliation",
                label: "Affiliation",
                render: (r) => (
                  <span className="inline-flex items-center gap-2">
                    {r.affiliation}
                    {r.tier_name && <Badge tone="neutral">{r.tier_name}</Badge>}
                  </span>
                ),
              },
              { key: "assigned", label: "Assigned", align: "right" },
              { key: "pending", label: "Pending", align: "right", render: (r) => (r.pending ? <Badge tone="pending">{r.pending}</Badge> : <span className="text-ink-faint">0</span>) },
              { key: "avg_given", label: "Avg given", align: "right", render: (r) => num(r.avg_given, 1) },
              { key: "vs_panel", label: "vs panel", align: "right", render: (r) => <DeltaCell value={r.vs_panel} /> },
            ]}
          />
        )}
      </Card>
      <JudgeDrawer id={id} onChanged={list.reload} />
    </>
  );
}

function JudgeDrawer({ id, onChanged }: { id: number | null; onChanged: () => void }) {
  const { data, error, reload } = useApi<JudgeDetail>(id ? `/judges/${id}` : null);
  const show = data && data.judge.account_id === id;
  const scored = show ? data.assignments.filter((a) => a.score !== null) : [];
  const avg = scored.length ? scored.reduce((s, a) => s + (a.score ?? 0), 0) / scored.length : null;

  return (
    <Drawer
      open={id !== null}
      onClose={() => navigate("judges")}
      title={show ? data.judge.name : "Judge"}
      subtitle={show ? `${data.judge.job_title ?? "Judge"} · ${data.judge.affiliation} · ${data.judge.email}` : undefined}
    >
      {error && <ErrorBox message={error} onRetry={reload} />}
      {!show && !error && <Loading />}
      {show && (
        <>
          <div className="grid grid-cols-3 gap-3">
            <Stat label="Assigned" value={data.assignments.length} />
            <Stat label="Pending" value={data.assignments.length - scored.length} />
            <Stat label="Avg given" value={num(avg, 1)} accent />
          </div>
          <a href={`#/judge-view/${data.judge.account_id}`} className="inline-block text-[13px] font-medium text-action no-underline hover:underline">
            Open {data.judge.name}'s judge view →
          </a>
          <Card title="Assignments" subtitle="Pending assignments can be scored here" flush>
            <DataTable
              rows={data.assignments}
              rowKey={(a) => a.assignment_id}
              columns={[
                {
                  key: "team_name",
                  label: "Team",
                  render: (a) => (
                    <a href={`#/presentations/${a.presentation_id}`} className="font-medium text-action no-underline hover:underline">
                      {a.team_name}
                    </a>
                  ),
                },
                { key: "round_name", label: "Round" },
                { key: "room", label: "Room", render: (a) => <span className="text-ink-muted">{a.room}</span> },
                {
                  key: "score",
                  label: "Score",
                  render: (a) =>
                    a.score === null ? (
                      <ScoreEntry
                        assignmentId={a.assignment_id}
                        onSaved={() => {
                          reload();
                          onChanged();
                        }}
                      />
                    ) : (
                      <ScoreCell score={a.score} />
                    ),
                },
                { key: "submitted_at", label: "Submitted", align: "right", render: (a) => time(a.submitted_at) },
              ]}
            />
          </Card>
        </>
      )}
    </Drawer>
  );
}
