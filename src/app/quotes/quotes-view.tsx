"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Download } from "lucide-react";
import { QUOTE_STATUSES, QUOTE_STATUS_TONE } from "@/lib/constants";
import { dueLabel, fmtDate, money, percent } from "@/lib/format";
import { Badge, Card, EmptyState, PageHeader, StatTile, StatusBadge } from "@/components/ui";
import { FilterBar } from "@/components/filter-bar";
import { NewButton } from "@/components/entity-form";

type Row = {
  id: string;
  number: string;
  title: string | null;
  clientName: string;
  projectName: string | null;
  pricingType: string;
  issueDate: Date;
  expiryDate: Date | null;
  status: string;
  total: number;
  estimatedHours: number;
  isExpired: boolean;
  expiringSoon: boolean;
};

export function QuotesView({
  rows,
  summary,
}: {
  rows: Row[];
  summary: {
    openValue: number;
    acceptedValue: number;
    winRate: number;
    expiringSoon: number;
    total: number;
  };
}) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [client, setClient] = useState("");

  const clientNames = useMemo(
    () => [...new Set(rows.map((r) => r.clientName))].sort(),
    [rows],
  );

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return rows.filter((row) => {
      if (status && row.status !== status) return false;
      if (client && row.clientName !== client) return false;
      if (!term) return true;
      return [row.number, row.title, row.clientName, row.projectName]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term));
    });
  }, [rows, search, status, client]);

  return (
    <div>
      <PageHeader
        title="Quotes"
        subtitle={`${money(summary.openValue)} out with clients · ${percent(summary.winRate)} win rate`}
        actions={
          <>
            <a className="btn btn-ghost" href="/api/export?type=quotes&format=csv">
              <Download size={14} /> CSV
            </a>
            <NewButton entity="quote" />
          </>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-2.5 lg:grid-cols-5">
        <StatTile label="Open quotes" value={money(summary.openValue)} tone="violet" />
        <StatTile label="Accepted value" value={money(summary.acceptedValue)} tone="green" />
        <StatTile
          label="Win rate"
          value={percent(summary.winRate)}
          tone={summary.winRate >= 50 ? "green" : "amber"}
        />
        <StatTile
          label="Expiring soon"
          value={String(summary.expiringSoon)}
          tone={summary.expiringSoon > 0 ? "amber" : "gray"}
        />
        <StatTile label="Total quotes" value={String(summary.total)} />
      </div>

      <FilterBar
        search={search}
        onSearch={setSearch}
        placeholder="Search quotes…"
        filters={[
          { label: "Status", value: status, options: QUOTE_STATUSES, onChange: setStatus },
          { label: "Client", value: client, options: clientNames, onChange: setClient },
        ]}
      />

      {filtered.length === 0 ? (
        <Card>
          <EmptyState
            title="No quotes match"
            hint="Quote a lead or client — accepted quotes turn into projects in one click."
            action={<NewButton entity="quote" />}
          />
        </Card>
      ) : (
        <Card padded={false}>
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>Quote</th>
                  <th>Client</th>
                  <th>Title</th>
                  <th>Pricing</th>
                  <th>Issued</th>
                  <th>Expires</th>
                  <th className="text-right">Hours</th>
                  <th className="text-right">Total</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <Link href={`/quotes/${row.id}`} className="link mono font-medium">
                        {row.number}
                      </Link>
                    </td>
                    <td className="text-[var(--text-muted)]">{row.clientName}</td>
                    <td className="max-w-[220px] truncate">{row.title ?? "—"}</td>
                    <td>
                      <Badge tone={row.pricingType === "Fixed" ? "blue" : "cyan"}>
                        {row.pricingType}
                      </Badge>
                    </td>
                    <td className="text-[var(--text-muted)]">
                      {fmtDate(row.issueDate, "MMM d, yy")}
                    </td>
                    <td
                      className={
                        row.isExpired
                          ? "text-[var(--red)]"
                          : row.expiringSoon
                            ? "text-[var(--amber)]"
                            : "text-[var(--text-muted)]"
                      }
                    >
                      {row.expiryDate ? dueLabel(row.expiryDate) : "—"}
                    </td>
                    <td className="tnum text-right text-[var(--text-muted)]">
                      {row.estimatedHours || "—"}
                    </td>
                    <td className="tnum text-right font-medium">{money(row.total)}</td>
                    <td>
                      <StatusBadge status={row.status} map={QUOTE_STATUS_TONE} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
