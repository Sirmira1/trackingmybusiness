"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Download } from "lucide-react";
import { INVOICE_STATUSES, INVOICE_STATUS_TONE } from "@/lib/constants";
import { dueLabel, fmtDate, money } from "@/lib/format";
import {
  Card,
  EmptyState,
  PageHeader,
  StatTile,
  StatusBadge,
} from "@/components/ui";
import { FilterBar, SortHeader } from "@/components/filter-bar";
import { NewButton } from "@/components/entity-form";

type Row = {
  id: string;
  number: string;
  title: string | null;
  clientName: string;
  projectName: string | null;
  issueDate: Date;
  dueDate: Date | null;
  status: string;
  total: number;
  paid: number;
  balance: number;
  isOverdue: boolean;
  daysOverdue: number;
};

type SortField = "number" | "issueDate" | "dueDate" | "total" | "balance";

export function InvoicesView({
  rows,
  summary,
}: {
  rows: Row[];
  summary: {
    outstanding: number;
    overdue: number;
    overdueCount: number;
    paidThisYear: number;
    draftCount: number;
    billedTotal: number;
  };
}) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [client, setClient] = useState("");
  const [sort, setSort] = useState<{ field: SortField; dir: "asc" | "desc" }>({
    field: "issueDate",
    dir: "desc",
  });

  const clientNames = useMemo(
    () => [...new Set(rows.map((r) => r.clientName))].sort(),
    [rows],
  );

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    const result = rows.filter((row) => {
      if (status && row.status !== status) return false;
      if (client && row.clientName !== client) return false;
      if (!term) return true;
      return [row.number, row.title, row.clientName, row.projectName]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term));
    });

    const dir = sort.dir === "asc" ? 1 : -1;
    return result.sort((a, b) => {
      switch (sort.field) {
        case "number":
          return a.number.localeCompare(b.number) * dir;
        case "issueDate":
          return (a.issueDate.getTime() - b.issueDate.getTime()) * dir;
        case "dueDate":
          return (
            ((a.dueDate?.getTime() ?? 0) - (b.dueDate?.getTime() ?? 0)) * dir
          );
        default:
          return (a[sort.field] - b[sort.field]) * dir;
      }
    });
  }, [rows, search, status, client, sort]);

  const toggleSort = (field: SortField) =>
    setSort((s) => ({
      field,
      dir: s.field === field && s.dir === "desc" ? "asc" : "desc",
    }));

  return (
    <div>
      <PageHeader
        title="Invoices"
        subtitle={`${money(summary.outstanding)} outstanding across ${rows.length} invoices`}
        actions={
          <>
            <a className="btn btn-ghost" href="/api/export?type=invoices&format=csv">
              <Download size={14} /> CSV
            </a>
            <NewButton entity="invoice" />
          </>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-2.5 lg:grid-cols-5">
        <StatTile
          label="Outstanding"
          value={money(summary.outstanding)}
          tone={summary.outstanding > 0 ? "amber" : "green"}
        />
        <StatTile
          label="Overdue"
          value={money(summary.overdue)}
          sub={`${summary.overdueCount} invoices`}
          tone={summary.overdue > 0 ? "red" : "gray"}
        />
        <StatTile
          label="Collected this year"
          value={money(summary.paidThisYear)}
          tone="green"
        />
        <StatTile label="Total billed" value={money(summary.billedTotal)} />
        <StatTile label="Drafts" value={String(summary.draftCount)} tone="gray" />
      </div>

      <FilterBar
        search={search}
        onSearch={setSearch}
        placeholder="Search invoice number, client, project…"
        filters={[
          { label: "Status", value: status, options: INVOICE_STATUSES, onChange: setStatus },
          { label: "Client", value: client, options: clientNames, onChange: setClient },
        ]}
      />

      {filtered.length === 0 ? (
        <Card>
          <EmptyState
            title="No invoices match"
            hint="Create an invoice, or generate one straight from a project's tracked time."
            action={<NewButton entity="invoice" />}
          />
        </Card>
      ) : (
        <Card padded={false}>
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <SortHeader label="Invoice" field="number" sort={sort} onSort={toggleSort} />
                  <th>Client</th>
                  <th>Project</th>
                  <SortHeader label="Issued" field="issueDate" sort={sort} onSort={toggleSort} />
                  <SortHeader label="Due" field="dueDate" sort={sort} onSort={toggleSort} />
                  <SortHeader
                    label="Total"
                    field="total"
                    sort={sort}
                    onSort={toggleSort}
                    align="right"
                  />
                  <th className="text-right">Paid</th>
                  <SortHeader
                    label="Balance"
                    field="balance"
                    sort={sort}
                    onSort={toggleSort}
                    align="right"
                  />
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <Link href={`/invoices/${row.id}`} className="link mono font-medium">
                        {row.number}
                      </Link>
                      {row.title && (
                        <span className="block max-w-[200px] truncate text-xs text-[var(--text-faint)]">
                          {row.title}
                        </span>
                      )}
                    </td>
                    <td className="text-[var(--text-muted)]">{row.clientName}</td>
                    <td className="max-w-[180px] truncate text-[var(--text-muted)]">
                      {row.projectName ?? "—"}
                    </td>
                    <td className="text-[var(--text-muted)]">
                      {fmtDate(row.issueDate, "MMM d, yy")}
                    </td>
                    <td
                      className={
                        row.isOverdue ? "text-[var(--red)]" : "text-[var(--text-muted)]"
                      }
                    >
                      {row.dueDate ? (
                        <>
                          {fmtDate(row.dueDate, "MMM d, yy")}
                          {row.isOverdue && (
                            <span className="block text-[0.68rem]">
                              {row.daysOverdue}d overdue
                            </span>
                          )}
                        </>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="tnum text-right font-medium">{money(row.total)}</td>
                    <td className="tnum text-right text-[var(--green)]">
                      {row.paid > 0 ? money(row.paid) : "—"}
                    </td>
                    <td className="tnum text-right">
                      {row.balance > 0.005 ? (
                        <span
                          className={
                            row.isOverdue ? "text-[var(--red)]" : "text-[var(--amber)]"
                          }
                        >
                          {money(row.balance)}
                        </span>
                      ) : (
                        <span className="text-[var(--text-faint)]">—</span>
                      )}
                    </td>
                    <td>
                      <StatusBadge status={row.status} map={INVOICE_STATUS_TONE} />
                      {row.dueDate && row.balance > 0.005 && !row.isOverdue && (
                        <span className="block text-[0.65rem] text-[var(--text-faint)]">
                          {dueLabel(row.dueDate)}
                        </span>
                      )}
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
