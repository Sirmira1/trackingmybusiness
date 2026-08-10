"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Receipt, RotateCw } from "lucide-react";
import { FREQUENCIES } from "@/lib/constants";
import { dueLabel, fmtDate, money } from "@/lib/format";
import { invoiceRecurring, rollRecurring } from "@/lib/actions";
import { Badge, Card, EmptyState, PageHeader, StatTile } from "@/components/ui";
import { FilterBar } from "@/components/filter-bar";
import { NewButton } from "@/components/entity-form";
import { useApp } from "@/components/context";

type Row = {
  id: string;
  name: string;
  amount: number;
  frequency: string;
  startDate: Date;
  endDate: Date | null;
  nextBillingDate: Date | null;
  active: boolean;
  notes: string | null;
  clientId: string;
  clientName: string;
  projectId: string | null;
  projectName: string | null;
  monthlyValue: number;
};

export function RecurringView({
  rows,
  summary,
}: {
  rows: Row[];
  summary: {
    monthly: number;
    yearly: number;
    activeCount: number;
    dueSoon: number;
    dueSoonValue: number;
  };
}) {
  const app = useApp();
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [frequency, setFrequency] = useState("");
  const [pending, startTransition] = useTransition();

  const filtered = rows.filter((row) => {
    if (frequency && row.frequency !== frequency) return false;
    const term = search.trim().toLowerCase();
    if (!term) return true;
    return [row.name, row.clientName, row.projectName, row.notes]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(term));
  });

  return (
    <div>
      <PageHeader
        title="Recurring work"
        subtitle={`${money(summary.monthly)} of recurring revenue every month`}
        actions={<NewButton entity="recurringService" label="New recurring item" />}
      />

      <div className="mb-4 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <StatTile
          label="Monthly recurring"
          value={money(summary.monthly)}
          sub="Normalised across frequencies"
          tone="green"
        />
        <StatTile label="Annualised" value={money(summary.yearly)} tone="cyan" />
        <StatTile label="Active items" value={String(summary.activeCount)} tone="violet" />
        <StatTile
          label="Billing in 30 days"
          value={money(summary.dueSoonValue)}
          sub={`${summary.dueSoon} items`}
          tone="amber"
        />
      </div>

      <FilterBar
        search={search}
        onSearch={setSearch}
        placeholder="Search recurring work…"
        filters={[
          {
            label: "Frequency",
            value: frequency,
            options: FREQUENCIES,
            onChange: setFrequency,
          },
        ]}
      />

      {filtered.length === 0 ? (
        <Card>
          <EmptyState
            title="No recurring work"
            hint="Maintenance, hosting and support retainers give you predictable monthly income — track them here."
            action={<NewButton entity="recurringService" label="New recurring item" />}
          />
        </Card>
      ) : (
        <Card padded={false}>
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Client</th>
                  <th>Project</th>
                  <th>Frequency</th>
                  <th className="text-right">Amount</th>
                  <th className="text-right">Per month</th>
                  <th>Next billing</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {filtered.map((row) => (
                  <tr key={row.id} className={row.active ? "" : "opacity-60"}>
                    <td>
                      <button
                        className="text-left font-medium"
                        onClick={() =>
                          app.openEntity("recurringService", { record: row })
                        }
                      >
                        {row.name}
                      </button>
                      {!row.active && (
                        <span className="ml-1.5">
                          <Badge tone="gray">Paused</Badge>
                        </span>
                      )}
                    </td>
                    <td>
                      <Link href={`/clients/${row.clientId}`} className="link">
                        {row.clientName}
                      </Link>
                    </td>
                    <td className="max-w-[180px] truncate text-[var(--text-muted)]">
                      {row.projectName ?? "—"}
                    </td>
                    <td>
                      <Badge tone="cyan">{row.frequency}</Badge>
                    </td>
                    <td className="tnum text-right font-medium">{money(row.amount)}</td>
                    <td className="tnum text-right text-[var(--text-muted)]">
                      {money(row.monthlyValue)}
                    </td>
                    <td>
                      {row.nextBillingDate ? (
                        <span
                          className={
                            row.nextBillingDate.getTime() < Date.now()
                              ? "text-[var(--amber)]"
                              : "text-[var(--text-muted)]"
                          }
                        >
                          {fmtDate(row.nextBillingDate, "MMM d, yy")}
                          <span className="block text-[0.68rem] text-[var(--text-faint)]">
                            {dueLabel(row.nextBillingDate)}
                          </span>
                        </span>
                      ) : (
                        <span className="text-[var(--text-faint)]">—</span>
                      )}
                    </td>
                    <td>
                      <div className="flex items-center justify-end gap-1">
                        <button
                          className="btn btn-ghost btn-sm"
                          title="Skip to the next billing date"
                          disabled={pending}
                          onClick={() =>
                            startTransition(async () => {
                              await rollRecurring(row.id);
                              router.refresh();
                            })
                          }
                        >
                          <RotateCw size={13} />
                        </button>
                        <button
                          className="btn btn-subtle btn-sm"
                          disabled={pending}
                          onClick={() =>
                            startTransition(async () => {
                              const result = await invoiceRecurring(row.id);
                              if (result.ok && result.id) {
                                router.push(`/invoices/${result.id}`);
                              }
                            })
                          }
                        >
                          <Receipt size={13} /> Invoice
                        </button>
                      </div>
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
