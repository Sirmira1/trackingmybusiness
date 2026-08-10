"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Download } from "lucide-react";
import { PAYMENT_METHODS } from "@/lib/constants";
import { fmtDate, money } from "@/lib/format";
import { Badge, Card, EmptyState, PageHeader, StatTile } from "@/components/ui";
import { FilterBar } from "@/components/filter-bar";
import { NewButton } from "@/components/entity-form";
import { useApp } from "@/components/context";

type Row = {
  id: string;
  amount: number;
  date: Date;
  method: string;
  reference: string | null;
  notes: string | null;
  clientId: string | null;
  clientName: string | null;
  invoiceId: string | null;
  invoiceNumber: string | null;
  projectId: string | null;
  projectName: string | null;
};

export function PaymentsView({
  rows,
  summary,
}: {
  rows: Row[];
  summary: {
    total: number;
    month: number;
    year: number;
    count: number;
    average: number;
  };
}) {
  const app = useApp();
  const [search, setSearch] = useState("");
  const [method, setMethod] = useState("");
  const [client, setClient] = useState("");

  const clientNames = useMemo(
    () => [...new Set(rows.map((r) => r.clientName).filter(Boolean))].sort() as string[],
    [rows],
  );

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return rows.filter((row) => {
      if (method && row.method !== method) return false;
      if (client && row.clientName !== client) return false;
      if (!term) return true;
      return [row.reference, row.notes, row.clientName, row.invoiceNumber, row.projectName]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term));
    });
  }, [rows, search, method, client]);

  const filteredTotal = filtered.reduce((s, r) => s + r.amount, 0);

  return (
    <div>
      <PageHeader
        title="Payments"
        subtitle={`${money(summary.year)} received this year`}
        actions={
          <>
            <a className="btn btn-ghost" href="/api/export?type=payments&format=csv">
              <Download size={14} /> CSV
            </a>
            <NewButton entity="payment" label="Record payment" />
          </>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-2.5 lg:grid-cols-5">
        <StatTile label="This month" value={money(summary.month)} tone="green" />
        <StatTile label="This year" value={money(summary.year)} tone="green" />
        <StatTile label="All time" value={money(summary.total)} />
        <StatTile label="Payments" value={String(summary.count)} />
        <StatTile label="Average payment" value={money(summary.average)} tone="cyan" />
      </div>

      <FilterBar
        search={search}
        onSearch={setSearch}
        placeholder="Search reference, client, invoice…"
        filters={[
          { label: "Method", value: method, options: PAYMENT_METHODS, onChange: setMethod },
          { label: "Client", value: client, options: clientNames, onChange: setClient },
        ]}
        right={
          <span className="text-sm text-[var(--text-muted)]">
            <span className="tnum font-medium text-[var(--text)]">
              {money(filteredTotal)}
            </span>{" "}
            shown
          </span>
        }
      />

      {filtered.length === 0 ? (
        <Card>
          <EmptyState
            title="No payments recorded"
            hint="Recording a payment automatically updates the invoice balance."
            action={<NewButton entity="payment" label="Record payment" />}
          />
        </Card>
      ) : (
        <Card padded={false}>
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Client</th>
                  <th>Invoice</th>
                  <th>Project</th>
                  <th>Method</th>
                  <th>Reference</th>
                  <th className="text-right">Amount</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {filtered.map((row) => (
                  <tr key={row.id}>
                    <td className="whitespace-nowrap">{fmtDate(row.date)}</td>
                    <td>
                      {row.clientId ? (
                        <Link href={`/clients/${row.clientId}`} className="link">
                          {row.clientName}
                        </Link>
                      ) : (
                        <span className="text-[var(--text-faint)]">Unassigned</span>
                      )}
                    </td>
                    <td>
                      {row.invoiceId ? (
                        <Link href={`/invoices/${row.invoiceId}`} className="link mono">
                          {row.invoiceNumber}
                        </Link>
                      ) : (
                        <span className="text-[var(--text-faint)]">—</span>
                      )}
                    </td>
                    <td className="max-w-[180px] truncate text-[var(--text-muted)]">
                      {row.projectName ?? "—"}
                    </td>
                    <td>
                      <Badge tone="cyan">{row.method}</Badge>
                    </td>
                    <td className="mono text-xs text-[var(--text-muted)]">
                      {row.reference ?? "—"}
                    </td>
                    <td className="tnum text-right font-medium text-[var(--green)]">
                      {money(row.amount)}
                    </td>
                    <td className="text-right">
                      <button
                        className="btn btn-ghost btn-sm"
                        onClick={() => app.openEntity("payment", { record: row })}
                      >
                        Edit
                      </button>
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
