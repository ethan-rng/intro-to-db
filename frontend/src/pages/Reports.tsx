import { useState } from "react";
import { Code2 } from "lucide-react";
import { useApi, type Report } from "../api";
import { SqlBlock } from "../sql";
import { Button, Card, DataTable, ErrorBox, Loading, PageHeader } from "../ui";

export function Reports() {
  const { data, error, reload } = useApi<Report[]>("/reports");
  return (
    <>
      <PageHeader
        title="Reports"
        description="The managerial questions from the project README. Each runs its SQL file (backend/queries/*.sql) live against MySQL."
        actions={<Button onClick={reload}>Re-run all</Button>}
      />
      {error && <ErrorBox message={error} onRetry={reload} />}
      {!data && !error && <Loading label="Running queries…" />}
      <div className="space-y-6">
        {data?.map((r) => (
          <ReportCard key={r.id} report={r} />
        ))}
      </div>
    </>
  );
}

export function ReportCard({ report }: { report: Report }) {
  const [showSql, setShowSql] = useState(false);
  const cols = Object.keys(report.rows[0] ?? {});
  return (
    <Card
      title={report.title}
      subtitle={`${report.rows.length} rows · queries/${report.id}.sql`}
      actions={
        <Button variant="ghost" onClick={() => setShowSql((s) => !s)}>
          <Code2 className="size-3.5" /> {showSql ? "Hide SQL" : "Show SQL"}
        </Button>
      }
      flush
    >
      {showSql && <SqlBlock sql={report.sql} className="border-b border-line-soft" />}
      <DataTable
        rows={report.rows}
        rowKey={(_, i) => i}
        columns={cols.map((c) => ({
          key: c,
          label: c.replace(/_/g, " "),
          align: typeof report.rows[0][c] === "number" ? ("right" as const) : ("left" as const),
          render: (row: Record<string, unknown>) => {
            const v = row[c];
            return typeof v === "number" ? v.toLocaleString("en-CA") : String(v ?? "—");
          },
        }))}
      />
    </Card>
  );
}
