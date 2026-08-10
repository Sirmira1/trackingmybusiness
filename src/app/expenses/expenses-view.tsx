"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Download, Paperclip } from "lucide-react";
import { EXPENSE_CATEGORIES, PAYMENT_METHODS } from "@/lib/constants";
import { fmtDate, money } from "@/lib/format";
import { Badge, Card, EmptyState, PageHeader, StatTile } from "@/components/ui";
import { FilterBar } from "@/components/filter-bar";
import { NewButton } from "@/components/entity-form";
import { useApp } from "@/components/context";
import { CategoryDonut, ExpenseBars } from "@/components/charts";

type Row = {
  id: string;
  date: Date;
  description: string;
  category: string;
  amount: number;
  tax: number;
  method: string;
  business: boolean;
  billable: boolean;
  recurring: boolean;
  notes: string | null;
  receiptUrl: string | null;
  clientId: string | null;
  clientName: string | null;
  projectId: string | null;
  projectName: string | null;
};

export function ExpensesView({
  rows,
  summary,
  trend,
  categories,
}: {
  rows: Row[];
  summary: {
    month: number;
    year: number;
    allTime: number;
    taxPaidYear: number;
    rebillable: number;
  };
  trend: { month: string; expenses: number }[];
  categories: { name: string; value: number }[];
}) {
  const app = useApp();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [method, setMethod] = useState("");
  const [scope, setScope] = useState("");

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return rows.filter((row) => {
      if (category && row.category !== category) return false;
      if (method && row.method !== method) return false;
      if (scope === "Business only" && !row.business) return false;
      if (scope === "Personal only" && row.business) return false;
      if (scope === "Rebillable" && !row.billable) return false;
      if (scope === "Recurring" && !row.recurring) return false;
      if (scope === "With receipt" && !row.receiptUrl) return false;
      if (!term) return true;
      return [row.description, row.category, row.notes, row.clientName, row.projectName]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term));
    });
  }, [rows, search, category, method, scope]);

  const filteredTotal = filtered.reduce((s, r) => s + r.amount + r.tax, 0);

  return (
    <div>
      <PageHeader
        title="Expenses"
        subtitle={`${money(summary.year)} this year · ${money(summary.month)} this month`}
        actions={
          <>
            <a className="btn btn-ghost" href="/api/export?type=expenses&format=csv">
              <Download size={14} /> CSV
            </a>
            <NewButton entity="expense" label="Add expense" />
          </>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-2.5 lg:grid-cols-5">
        <StatTile label="This month" value={money(summary.month)} tone="amber" />
        <StatTile label="This year" value={money(summary.year)} tone="amber" />
        <StatTile label="All time" value={money(summary.allTime)} />
        <StatTile
          label="Tax paid (year)"
          value={money(summary.taxPaidYear)}
          sub="Input tax credits"
          tone="cyan"
        />
        <StatTile
          label="Rebillable"
          value={money(summary.rebillable)}
          sub="Charge back to clients"
          tone="violet"
        />
      </div>

      <div className="mb-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <h3 className="mb-2 text-sm font-medium">Monthly expenses</h3>
          <ExpenseBars data={trend} height={190} />
        </Card>
        <Card>
          <h3 className="mb-2 text-sm font-medium">By category (this year)</h3>
          {categories.length ? (
            <CategoryDonut data={categories} height={190} />
          ) : (
            <EmptyState title="No expenses recorded this year" />
          )}
        </Card>
      </div>

      <FilterBar
        search={search}
        onSearch={setSearch}
        placeholder="Search expenses…"
        filters={[
          {
            label: "Category",
            value: category,
            options: EXPENSE_CATEGORIES,
            onChange: setCategory,
          },
          { label: "Method", value: method, options: PAYMENT_METHODS, onChange: setMethod },
          {
            label: "Scope",
            value: scope,
            options: [
              "Business only",
              "Personal only",
              "Rebillable",
              "Recurring",
              "With receipt",
            ],
            onChange: setScope,
            allLabel: "All expenses",
          },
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
            title="No expenses match"
            hint="Track software, hosting, hardware and contractors so your profit numbers are real."
            action={<NewButton entity="expense" label="Add expense" />}
          />
        </Card>
      ) : (
        <Card padded={false}>
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Description</th>
                  <th>Category</th>
                  <th>Client / project</th>
                  <th>Method</th>
                  <th className="text-right">Amount</th>
                  <th className="text-right">Tax</th>
                  <th className="text-right">Total</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {filtered.map((row) => (
                  <tr
                    key={row.id}
                    className="cursor-pointer"
                    onClick={() => app.openEntity("expense", { record: row })}
                  >
                    <td className="whitespace-nowrap">{fmtDate(row.date, "MMM d, yy")}</td>
                    <td>
                      <span className="flex items-center gap-1.5">
                        {row.description}
                        {row.receiptUrl && (
                          <a
                            href={row.receiptUrl}
                            target="_blank"
                            rel="noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="text-[var(--text-faint)] hover:text-[var(--accent-text)]"
                            title="Receipt"
                          >
                            <Paperclip size={12} />
                          </a>
                        )}
                        {!row.business && <Badge tone="gray">Personal</Badge>}
                        {row.billable && <Badge tone="violet">Rebill</Badge>}
                      </span>
                    </td>
                    <td>
                      <Badge tone="cyan">{row.category}</Badge>
                    </td>
                    <td className="max-w-[200px] truncate text-[var(--text-muted)]">
                      {row.projectId ? (
                        <Link
                          href={`/projects/${row.projectId}`}
                          className="link"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {row.projectName}
                        </Link>
                      ) : (
                        (row.clientName ?? "—")
                      )}
                    </td>
                    <td className="text-[var(--text-muted)]">{row.method}</td>
                    <td className="tnum text-right">{money(row.amount)}</td>
                    <td className="tnum text-right text-[var(--text-muted)]">
                      {row.tax ? money(row.tax) : "—"}
                    </td>
                    <td className="tnum text-right font-medium">
                      {money(row.amount + row.tax)}
                    </td>
                    <td className="text-right">
                      <span className="text-xs text-[var(--text-faint)]">Edit</span>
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
