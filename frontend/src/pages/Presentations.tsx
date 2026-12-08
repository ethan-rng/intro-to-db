import { useState, type ReactNode } from "react";
import { Plus, Trash2 } from "lucide-react";
import { del, post, useApi, type PenaltyType, type PresentationDetail, type PresentationRow, type Round } from "../api";
import { navigate } from "../router";
import { Badge, Button, Card, DataTable, Drawer, ErrorBox, Loading, Meter, PageHeader, Segmented, Stat, inputClass, num, time } from "../ui";
import { ScoreCell, ScoreEntry } from "./shared";

export function Presentations({ id }: { id: number | null }) {
  const [round, setRound] = useState<number>(0);
  const [search, setSearch] = useState("");
  const rounds = useApi<Round[]>("/rounds");
  const params = new URLSearchParams();
  if (round) params.set("round", String(round));
  if (search.trim()) params.set("q", search.trim());
  const list = useApi<PresentationRow[]>(`/presentations?${params}`);

  return (
    <>
      <PageHeader
        title="Presentations"
        description="Each presentation is one team presenting in one round and room. Net = the harshness-adjusted judges' average minus penalties; the raw average is kept alongside. Open one to see its judge assignments, enter pending scores and manage penalties."
      />
      <Card
        flush
        title={list.data ? `${num(list.data.length)} presentations` : "Presentations"}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Segmented
              value={round}
              onChange={setRound}
              options={[{ value: 0, label: "All rounds" }, ...(rounds.data ?? []).map((r) => ({ value: r.round_id, label: r.round_name }))]}
            />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Filter by team" className={`${inputClass} w-48`} />
          </div>
        }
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
            rowKey={(r) => r.presentation_id}
            onRowClick={(r) => navigate("presentations", r.presentation_id)}
            maxHeight={640}
            columns={[
              { key: "presentation_id", label: "ID", width: "60px", render: (r) => <span className="font-mono text-xs text-ink-faint">{r.presentation_id}</span> },
              { key: "team_name", label: "Team", render: (r) => <span className="font-medium">{r.team_name}</span> },
              { key: "round_name", label: "Round", render: (r) => <Badge tone={r.round_number > 1 ? "brand" : "neutral"}>{r.round_name}</Badge> },
              { key: "room", label: "Room", render: (r) => <span className="text-ink-muted">{r.room}</span> },
              { key: "scored", label: "Scores", render: (r) => <Meter value={r.scored} max={r.judges} tone={r.scored === r.judges ? "green" : "accent"} /> },
              { key: "avg_score", label: "Raw avg", align: "right", render: (r) => <span className="text-ink-muted">{num(r.avg_score, 1)}</span> },
              { key: "adj_score", label: "Adjusted", align: "right", render: (r) => num(r.adj_score, 1) },
              { key: "penalty_pts", label: "Penalty", align: "right", render: (r) => (r.penalty_pts ? <span className="text-bad">−{r.penalty_pts}</span> : "—") },
              { key: "net_score", label: "Net", align: "right", render: (r) => <span className="font-semibold">{num(r.net_score, 1)}</span> },
            ]}
          />
        )}
      </Card>

      <PresentationDrawer id={id} onChanged={list.reload} />
    </>
  );
}

function PresentationDrawer({ id, onChanged }: { id: number | null; onChanged: () => void }) {
  const { data, error, reload } = useApi<PresentationDetail>(id ? `/presentations/${id}` : null);
  const types = useApi<PenaltyType[]>(id ? "/penalty-types" : null);
  const [preset, setPreset] = useState<number | "new">("new");
  const [reason, setReason] = useState("");
  const [points, setPoints] = useState("5");
  const [busy, setBusy] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);
  const refresh = () => {
    reload();
    onChanged();
  };
  const choose = (k: number | "new") => {
    setPreset(k);
    setAddError(null);
    if (k === "new") {
      setReason("");
      setPoints("5");
    } else {
      const t = types.data![k];
      setReason(t.reason);
      setPoints(String(t.points_deducted));
    }
  };
  const p = data?.presentation;
  const show = data && p && p.presentation_id === id;

  return (
    <Drawer
      open={id !== null}
      onClose={() => navigate("presentations")}
      title={show ? p.team_name : "Presentation"}
      subtitle={show ? `Presentation #${p.presentation_id} · ${p.round_name} · ${p.room}` : undefined}
    >
      {error && <ErrorBox message={error} onRetry={reload} />}
      {!show && !error && <Loading />}
      {show && (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat label="Adjusted avg" value={num(p.adj_score, 1)} sub={`raw ${num(p.avg_score, 1)}`} />
            <Stat label="Scores in" value={`${p.scored}/${p.judges}`} />
            <Stat label="Penalties" value={p.penalty_pts ? `−${p.penalty_pts}` : "0"} />
            <Stat label="Net score" value={num(p.net_score, 1)} accent />
          </div>

          <Card title="Judge assignments" subtitle="judge_assignment rows for this presentation" flush>
            <DataTable
              rows={data.assignments}
              rowKey={(a) => a.assignment_id}
              columns={[
                {
                  key: "judge",
                  label: "Judge",
                  render: (a) => (
                    <a href={`#/judges/${a.judge_id}`} className="font-medium text-action no-underline hover:underline">
                      {a.judge}
                    </a>
                  ),
                },
                { key: "affiliation", label: "Affiliation", render: (a) => <span className="text-ink-muted">{a.affiliation}</span> },
                {
                  key: "score",
                  label: "Score",
                  render: (a) => (a.score === null ? <ScoreEntry assignmentId={a.assignment_id} onSaved={refresh} /> : <ScoreCell score={a.score} />),
                },
                { key: "comment", label: "Comment", render: (a) => <span className="text-ink-muted">{a.comment ?? "—"}</span> },
                { key: "submitted_at", label: "Submitted", align: "right", render: (a) => time(a.submitted_at) },
              ]}
            />
          </Card>

          <Card title="Penalties" subtitle="Deducted from the average to give the net score" flush>
            <DataTable
              rows={data.penalties}
              rowKey={(x) => x.penalty_id}
              empty="No penalties"
              columns={[
                { key: "reason", label: "Reason" },
                { key: "points_deducted", label: "Points", align: "right", render: (x) => <span className="text-bad">−{x.points_deducted}</span> },
                {
                  key: "actions",
                  label: "",
                  align: "right",
                  width: "60px",
                  render: (x) => (
                    <button
                      type="button"
                      aria-label="Remove penalty"
                      onClick={async () => {
                        await del(`/penalties/${x.penalty_id}`);
                        refresh();
                      }}
                      className="inline-flex size-7 items-center justify-center text-ink-faint hover:bg-bad-soft hover:text-bad"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  ),
                },
              ]}
            />
            <form
              className="space-y-3 border-t border-line-soft px-4 py-3"
              onSubmit={async (e) => {
                e.preventDefault();
                if (!reason.trim()) return;
                setBusy(true);
                setAddError(null);
                try {
                  await post(`/presentations/${p.presentation_id}/penalties`, { reason: reason.trim(), points: Number(points) });
                  choose("new");
                  refresh();
                  types.reload();
                } catch (err) {
                  setAddError((err as Error).message);
                } finally {
                  setBusy(false);
                }
              }}
            >
              <div>
                <div className="mb-1.5 text-2xs font-semibold uppercase tracking-wide text-ink-faint">Add a penalty</div>
                <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Penalty type">
                  {(types.data ?? []).map((t, k) => (
                    <PenaltyChip key={`${t.reason}|${t.points_deducted}`} selected={preset === k} onClick={() => choose(k)}>
                      {t.reason} <span className={preset === k ? "text-white/80" : "text-bad"}>−{t.points_deducted}</span>
                    </PenaltyChip>
                  ))}
                  <PenaltyChip selected={preset === "new"} onClick={() => choose("new")}>
                    <Plus className="size-3" /> New penalty
                  </PenaltyChip>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {preset === "new" ? (
                  <>
                    <input
                      placeholder="Reason, e.g. Exceeded time limit"
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      className={`${inputClass} min-w-0 flex-1`}
                    />
                    <input aria-label="Points" inputMode="numeric" value={points} onChange={(e) => setPoints(e.target.value)} className={`${inputClass} w-16`} />
                  </>
                ) : (
                  <span className="min-w-0 flex-1 text-[13px] text-ink-muted">
                    {reason} · <span className="text-bad">−{points}</span>
                  </span>
                )}
                <Button type="submit" disabled={busy || !reason.trim() || !/^[1-9]\d*$/.test(points)}>
                  <Plus className="size-3.5" /> {busy ? "Adding…" : "Add penalty"}
                </Button>
              </div>
              {addError && <div className="text-[13px] text-bad">{addError}</div>}
            </form>
          </Card>

          <a href={`#/teams/${p.team_id}`} className="inline-block text-[13px] font-medium text-action no-underline hover:underline">
            View team {p.team_name} →
          </a>
        </>
      )}
    </Drawer>
  );
}

function PenaltyChip({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onClick}
      className={`inline-flex items-center gap-1 border px-2 py-1 text-[12px] font-medium transition-colors ${
        selected ? "border-action bg-action text-white" : "border-line-strong bg-surface text-ink hover:bg-sunken"
      }`}
    >
      {children}
    </button>
  );
}
