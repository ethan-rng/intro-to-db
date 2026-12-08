import { useState } from "react";
import { Check } from "lucide-react";
import { post } from "../api";
import { Badge, Button, inputClass } from "../ui";

/** Inline form that writes a score to judge_assignment (score, comment, submitted_at). */
export function ScoreEntry({ assignmentId, onSaved }: { assignmentId: number; onSaved: () => void }) {
  const [score, setScore] = useState("");
  const [comment, setComment] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const valid = /^\d+$/.test(score) && Number(score) >= 0 && Number(score) <= 100;

  return (
    <form
      className="flex min-w-[260px] flex-wrap items-center gap-1.5"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!valid) return setError("0–100");
        setSaving(true);
        setError(null);
        try {
          await post(`/assignments/${assignmentId}/score`, { score: Number(score), comment: comment || null });
          onSaved();
        } catch (err) {
          setError((err as Error).message);
        } finally {
          setSaving(false);
        }
      }}
    >
      <input aria-label="Score" inputMode="numeric" placeholder="0–100" value={score} onChange={(e) => setScore(e.target.value)} className={`${inputClass} w-16`} />
      <input aria-label="Comment" placeholder="Comment (optional)" value={comment} onChange={(e) => setComment(e.target.value)} className={`${inputClass} min-w-[110px] flex-1`} />
      <Button type="submit" variant="primary" disabled={saving || !score}>
        <Check className="size-3.5" /> {saving ? "Saving…" : "Submit"}
      </Button>
      {error && <span className="text-xs text-bad">{error}</span>}
    </form>
  );
}

export function ScoreCell({ score }: { score: number | null }) {
  if (score === null) return <Badge tone="pending">Pending</Badge>;
  return <span className="font-semibold tabular">{score}</span>;
}

export function DeltaCell({ value }: { value: number | null }) {
  if (value === null) return <span className="text-ink-faint">—</span>;
  const tone = Math.abs(value) >= 4 ? (value > 0 ? "text-warn" : "text-action") : "text-ink-muted";
  return <span className={`font-medium tabular ${tone}`}>{value > 0 ? `+${value}` : value}</span>;
}
