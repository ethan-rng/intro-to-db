import { useEffect, useState } from "react";
import { CheckCircle2, Clock, MapPin, Pencil, Users } from "lucide-react";
import { post, useApi, type Directory, type JudgePortal } from "../api";
import { navigate, rememberId } from "../router";
import { Badge, Button, Card, DataTable, ErrorBox, Loading, PageHeader, Stat, inputClass, num, time } from "../ui";
import { DeltaCell, ScoreEntry } from "./shared";

type Assignment = JudgePortal["assignments"][number];

/** What one judge sees: their queue of presentations to score, then what they've already submitted. */
export function JudgeView({ id }: { id: number | null }) {
  useEffect(() => {
    if (id) rememberId("judge-view", id);
  }, [id]);
  if (!id) return <PickJudge />;
  return <JudgeHome id={id} />;
}

function JudgeHome({ id }: { id: number }) {
  const { data, error, reload } = useApi<JudgePortal>(`/portal/judges/${id}`);
  const [editing, setEditing] = useState<number | null>(null);
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (!data || data.judge.account_id !== id) return <Loading />;

  const { judge, assignments } = data;
  const pending = assignments.filter((a) => a.score === null);
  const done = assignments.filter((a) => a.score !== null);
  const avg = done.length ? done.reduce((s, a) => s + (a.score ?? 0), 0) / done.length : null;
  const compared = done.filter((a) => a.panel_avg !== null);
  const vsPanel = compared.length ? Math.round((compared.reduce((s, a) => s + (a.score! - a.panel_avg!), 0) / compared.length) * 10) / 10 : null;

  return (
    <>
      <PageHeader
        title={`Welcome, ${judge.first_name}`}
        description={`${judge.job_title ?? "Judge"} · ${judge.affiliation === "Independent" ? "Independent judge" : `Judging for ${judge.affiliation}`}${judge.tier_name ? ` (${judge.tier_name} sponsor)` : ""}. Scores are 0–100 and are saved straight to judge_assignment.`}
      />

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Stat label="To score" value={pending.length} sub={pending.length ? "waiting on you" : "all caught up"} accent={pending.length > 0} />
        <Stat label="Submitted" value={`${done.length}/${assignments.length}`} sub={`${Math.round((done.length / Math.max(1, assignments.length)) * 100)}% complete`} />
        <Stat label="Your average" value={num(avg, 1)} sub="across submitted scores" />
        <Stat label="vs other judges" value={vsPanel === null ? "—" : vsPanel > 0 ? `+${vsPanel}` : vsPanel} sub="avg gap on the same presentations" />
      </div>

      <h2 className="mb-3 mt-8 text-[15px] font-semibold text-ink">To score</h2>
      {pending.length === 0 ? (
        <div className="flex items-center gap-3 border border-line bg-surface px-5 py-6 text-sm text-ink-muted">
          <CheckCircle2 className="size-5 text-ok" /> You're all caught up. New assignments will appear here.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {pending.map((a) => (
            <QueueCard key={a.assignment_id} a={a} onSaved={reload} />
          ))}
        </div>
      )}

      <Card title="Submitted" subtitle="Other judges' average is shown only after you submit, so it can't sway your score" flush className="mt-8">
        <DataTable
          rows={done}
          rowKey={(a) => a.assignment_id}
          empty="Nothing submitted yet"
          columns={[
            { key: "team_name", label: "Team", render: (a) => <span className="font-medium">{a.team_name}</span> },
            { key: "round_name", label: "Round", render: (a) => <Badge tone={a.round_number > 1 ? "brand" : "neutral"}>{a.round_name}</Badge> },
            { key: "room", label: "Room", render: (a) => <span className="text-ink-muted">{a.room}</span> },
            {
              key: "score",
              label: "Your score",
              render: (a) =>
                editing === a.assignment_id ? (
                  <ScoreEntry
                    assignmentId={a.assignment_id}
                    onSaved={() => {
                      setEditing(null);
                      reload();
                    }}
                  />
                ) : (
                  <span className="inline-flex items-center gap-2">
                    <span className="font-semibold tabular">{a.score}</span>
                    <button type="button" aria-label="Edit score" onClick={() => setEditing(a.assignment_id)} className="inline-flex size-6 items-center justify-center text-ink-faint hover:bg-action-soft hover:text-action">
                      <Pencil className="size-3" />
                    </button>
                  </span>
                ),
            },
            { key: "panel_avg", label: "Others' avg", align: "right", render: (a) => num(a.panel_avg, 1) },
            { key: "delta", label: "Gap", align: "right", render: (a) => <DeltaCell value={a.panel_avg === null ? null : Math.round((a.score! - a.panel_avg) * 10) / 10} /> },
            { key: "comment", label: "Comment", render: (a) => <span className="text-ink-muted">{a.comment ?? "—"}</span> },
            { key: "submitted_at", label: "Submitted", align: "right", render: (a) => time(a.submitted_at) },
          ]}
        />
      </Card>
    </>
  );
}

function QueueCard({ a, onSaved }: { a: Assignment; onSaved: () => void }) {
  const [score, setScore] = useState("");
  const [comment, setComment] = useState("");
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const valid = /^\d+$/.test(score) && Number(score) <= 100;

  return (
    <form
      className="flex flex-col border border-line bg-surface"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!valid) return setErr("Enter a whole number from 0 to 100");
        setSaving(true);
        setErr(null);
        try {
          await post(`/assignments/${a.assignment_id}/score`, { score: Number(score), comment: comment.trim() || null });
          onSaved();
        } catch (x) {
          setErr((x as Error).message);
          setSaving(false);
        }
      }}
    >
      <div className="flex items-start justify-between gap-3 border-b border-line-soft px-5 py-4">
        <div className="min-w-0">
          <div className="text-[17px] font-semibold text-ink">{a.team_name}</div>
          <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-muted">
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3.5" /> {a.room}
            </span>
            <span className="inline-flex items-center gap-1 tabular">
              <Clock className="size-3.5" /> {time(a.start_time)}–{time(a.end_time)} UTC
            </span>
            <span className="inline-flex items-center gap-1">
              <Users className="size-3.5" /> {a.members} members
            </span>
          </div>
          {a.schools && <div className="mt-1 truncate text-xs text-ink-faint">{a.schools}</div>}
        </div>
        <Badge tone={a.round_number > 1 ? "brand" : "neutral"}>{a.round_name}</Badge>
      </div>
      <div className="flex flex-1 flex-col gap-2 px-5 py-4">
        <div className="flex items-center gap-2">
          <label className="text-2xs font-semibold uppercase tracking-[0.06em] text-ink-faint" htmlFor={`s${a.assignment_id}`}>
            Score
          </label>
          <input
            id={`s${a.assignment_id}`}
            inputMode="numeric"
            placeholder="0–100"
            value={score}
            onChange={(e) => setScore(e.target.value)}
            className={`${inputClass} h-9 w-24 text-[15px] font-semibold tabular`}
          />
          <span className="text-xs text-ink-faint">one of {a.panel_size} judges</span>
        </div>
        <textarea
          aria-label="Comment"
          placeholder="Feedback for the team (optional)"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          rows={2}
          className={`${inputClass} h-auto resize-none py-2`}
        />
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs text-bad">{err}</span>
          <Button type="submit" variant="primary" disabled={saving || !score}>
            {saving ? "Saving…" : "Submit score"}
          </Button>
        </div>
      </div>
    </form>
  );
}

function PickJudge() {
  const { data, error, reload } = useApi<Directory>("/portal/directory");
  const [q, setQ] = useState("");
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (!data) return <Loading />;
  const rows = data.judges.filter((j) => `${j.name} ${j.affiliation}`.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <>
      <PageHeader title="Judge view" description="Pick a judge to see the console as they would: their own queue of presentations and the scores they've submitted." />
      <Card flush title={`${num(rows.length)} judges`} actions={<input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter by name or sponsor" className={`${inputClass} w-60`} />}>
        <DataTable
          rows={rows}
          rowKey={(j) => j.account_id}
          onRowClick={(j) => navigate("judge-view", j.account_id)}
          maxHeight={640}
          columns={[
            { key: "name", label: "Judge", render: (j) => <span className="font-medium">{j.name}</span> },
            { key: "affiliation", label: "Affiliation", render: (j) => <span className="text-ink-muted">{j.affiliation}</span> },
            { key: "pending", label: "To score", align: "right", render: (j) => (j.pending ? <Badge tone="pending">{j.pending}</Badge> : <span className="text-ink-faint">0</span>) },
          ]}
        />
      </Card>
    </>
  );
}
