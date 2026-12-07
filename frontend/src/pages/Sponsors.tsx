import { useApi, type SponsorsData } from "../api";
import { navigate } from "../router";
import { Badge, Card, DataTable, ErrorBox, Loading, PageHeader, date, money, num } from "../ui";

export function Sponsors() {
  const { data, error, reload } = useApi<SponsorsData>("/sponsors");
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (!data) return <Loading />;
  const maxRaised = Math.max(1, ...data.tiers.map((t) => t.raised));

  return (
    <>
      <PageHeader title="Sponsors & Prizes" description="Sponsorship tiers, the sponsors in each, the judges they send, and the prizes they fund. Every sponsor is a user account: the company's contact person signs in." />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {data.tiers.map((t) => (
          <div key={t.tier_id} className="border border-line bg-surface p-4">
            <div className="flex items-center justify-between">
              <span className="text-[15px] font-semibold text-ink">{t.tier_name}</span>
              {t.booth_included ? <Badge tone="accent">Booth</Badge> : <Badge>No booth</Badge>}
            </div>
            <div className="mt-1 text-xs text-ink-muted">
              From {money(t.min_amount)} · {t.judge_seats} judge seat{t.judge_seats === 1 ? "" : "s"}
            </div>
            <div className="mt-3 text-[22px] font-semibold text-ink tabular">{money(t.raised)}</div>
            <div className="mt-2 h-1.5 bg-line-soft">
              <div className="h-full bg-brand" style={{ width: `${(t.raised / maxRaised) * 100}%` }} />
            </div>
            <div className="mt-1.5 text-xs text-ink-faint">{t.sponsors} sponsors</div>
          </div>
        ))}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 2xl:grid-cols-5">
        <Card title="Sponsors" subtitle="Judges supplied compared with the seats their tier promises · click a sponsor for their view" flush className="2xl:col-span-3">
          <DataTable
            rows={data.sponsors}
            rowKey={(s) => s.sponsor_id}
            maxHeight={560}
            onRowClick={(s) => navigate("sponsor-view", s.sponsor_id)}
            columns={[
              { key: "company_name", label: "Company", render: (s) => <span className="font-medium">{s.company_name}</span> },
              { key: "contact_name", label: "Account", render: (s) => <span className="text-ink-muted">{s.contact_name}</span> },
              { key: "tier_name", label: "Tier", render: (s) => <Badge tone={s.tier_name === "Platinum" || s.tier_name === "Gold" ? "brand" : "neutral"}>{s.tier_name}</Badge> },
              { key: "amount", label: "Amount", align: "right", render: (s) => money(s.amount) },
              { key: "signed_date", label: "Signed", render: (s) => <span className="text-ink-muted">{date(s.signed_date)}</span> },
              {
                key: "judges",
                label: "Judges / seats",
                align: "right",
                render: (s) => <span className={s.judge_seats > 0 && s.judges < s.judge_seats ? "font-semibold text-bad" : ""}>{s.judges} / {s.judge_seats}</span>,
              },
              { key: "prize_cash", label: "Prize cash", align: "right", render: (s) => (s.prizes ? money(s.prize_cash) : "—") },
            ]}
          />
        </Card>

        <Card title="Prizes" subtitle={`${num(data.prizes.length)} prizes · ${money(data.prizes.reduce((s, p) => s + (p.cash_value ?? 0), 0))} total`} flush className="2xl:col-span-2">
          <DataTable
            rows={data.prizes}
            rowKey={(p) => p.prize_id}
            maxHeight={560}
            onRowClick={(p) => p.team_id && navigate("teams", p.team_id)}
            columns={[
              { key: "prize_name", label: "Prize", render: (p) => <span className="font-medium">{p.prize_name}</span> },
              { key: "company_name", label: "Sponsor", render: (p) => <span className="text-ink-muted">{p.company_name}</span> },
              { key: "team_name", label: "Winner", render: (p) => (p.team_name ? <span className="text-action">{p.team_name}</span> : <Badge tone="pending">Unawarded</Badge>) },
              { key: "cash_value", label: "Cash", align: "right", render: (p) => money(p.cash_value) },
            ]}
          />
        </Card>
      </div>
    </>
  );
}
