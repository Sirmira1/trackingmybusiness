"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Pencil, Plus, Printer, Send } from "lucide-react";
import { INVOICE_STATUSES, INVOICE_STATUS_TONE } from "@/lib/constants";
import { dueLabel, fmtDate, money } from "@/lib/format";
import type { InvoiceTotals } from "@/lib/calc";
import { markSent, patchEntity, payInvoiceInFull } from "@/lib/actions";
import { Card, PageHeader, StatusBadge } from "@/components/ui";
import { useApp } from "@/components/context";
import { LineItemsEditor } from "@/components/line-items-editor";
import {
  DocumentPaper,
  type PaperBusiness,
  type PaperItem,
} from "@/components/document-paper";

export function InvoiceDetail({
  invoice,
  totals,
  items,
  payments,
  client,
  projectName,
  business,
}: {
  invoice: Record<string, unknown> & {
    id: string;
    number: string;
    status: string;
    projectId: string | null;
    clientId: string;
    taxRate: number;
    discountType: string;
    discountValue: number;
  };
  totals: InvoiceTotals;
  items: PaperItem[];
  payments: (Record<string, unknown> & { id: string })[];
  client: {
    id: string;
    name: string;
    company: string | null;
    email: string | null;
    phone: string | null;
    address: string | null;
  };
  projectName: string | null;
  business: PaperBusiness;
}) {
  const app = useApp();
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [pending, startTransition] = useTransition();

  function setStatus(status: string) {
    startTransition(async () => {
      await patchEntity("invoice", invoice.id, { status });
      router.refresh();
    });
  }

  return (
    <div>
      <div className="no-print">
        <PageHeader
          back={{ href: "/invoices", label: "All invoices" }}
          title={invoice.number}
          subtitle={
            <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <StatusBadge status={totals.status} map={INVOICE_STATUS_TONE} />
              <Link href={`/clients/${client.id}`} className="hover:underline">
                {client.company || client.name}
              </Link>
              {invoice.projectId ? (
                <Link
                  href={`/projects/${invoice.projectId}`}
                  className="text-[var(--text-faint)] hover:underline"
                >
                  {projectName}
                </Link>
              ) : null}
              {invoice.dueDate && totals.balance > 0.005 ? (
                <span
                  className={
                    totals.isOverdue ? "text-[var(--red)]" : "text-[var(--text-faint)]"
                  }
                >
                  Due {dueLabel(invoice.dueDate as Date)}
                </span>
              ) : null}
            </span>
          }
          actions={
            <>
              <button className="btn btn-ghost" onClick={() => window.print()}>
                <Printer size={14} /> Print / PDF
              </button>
              {invoice.status === "Draft" && (
                <button
                  className="btn btn-subtle"
                  disabled={pending}
                  onClick={() =>
                    startTransition(async () => {
                      await markSent("invoice", invoice.id);
                      router.refresh();
                    })
                  }
                >
                  <Send size={14} /> Mark sent
                </button>
              )}
              {totals.balance > 0.005 && invoice.status !== "Draft" && (
                <button
                  className="btn btn-subtle"
                  disabled={pending}
                  onClick={() =>
                    startTransition(async () => {
                      await payInvoiceInFull(invoice.id);
                      router.refresh();
                    })
                  }
                >
                  <Check size={14} /> Mark paid
                </button>
              )}
              <button
                className="btn btn-primary"
                onClick={() => app.openEntity("invoice", { record: invoice })}
              >
                <Pencil size={14} /> Edit
              </button>
            </>
          }
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_300px]">
        <div className="min-w-0">
          {editing ? (
            <Card>
              <h3 className="mb-3 text-sm font-medium">Line items</h3>
              <LineItemsEditor
                kind="invoice"
                documentId={invoice.id}
                initialItems={items}
                discountType={invoice.discountType}
                discountValue={invoice.discountValue}
                taxRate={invoice.taxRate}
                onDone={() => setEditing(false)}
                onCancel={() => setEditing(false)}
              />
            </Card>
          ) : (
            <>
              <div className="no-print mb-2 flex justify-end">
                <button className="btn btn-ghost btn-sm" onClick={() => setEditing(true)}>
                  <Pencil size={13} /> Edit line items
                </button>
              </div>
              <DocumentPaper
                kind="Invoice"
                number={invoice.number}
                title={invoice.title as string | null}
                business={business}
                party={client}
                watermark={
                  totals.status === "Paid"
                    ? "Paid"
                    : totals.isOverdue
                      ? "Overdue"
                      : invoice.status === "Draft"
                        ? "Draft"
                        : null
                }
                meta={[
                  { label: "Issue date", value: fmtDate(invoice.issueDate as Date) },
                  {
                    label: "Due date",
                    value: invoice.dueDate ? fmtDate(invoice.dueDate as Date) : "—",
                  },
                  ...(projectName ? [{ label: "Project", value: projectName }] : []),
                  { label: "Amount due", value: money(totals.balance) },
                ]}
                items={items}
                totals={totals}
                taxRate={invoice.taxRate}
                notes={invoice.notes as string | null}
                footer={invoice.paymentInstructions as string | null}
              />
            </>
          )}
        </div>

        {/* ------------------------------- sidebar ------------------------------- */}
        <aside className="no-print space-y-4">
          <Card>
            <h3 className="section-title mb-2">Summary</h3>
            <SummaryRow label="Total" value={money(totals.total)} />
            <SummaryRow label="Paid" value={money(totals.paid)} tone="green" />
            <SummaryRow
              label="Balance"
              value={money(totals.balance)}
              tone={totals.balance > 0.005 ? (totals.isOverdue ? "red" : "amber") : "green"}
              strong
            />
            <div className="mt-3">
              <label className="label">Status</label>
              <select
                className="input"
                value={invoice.status}
                onChange={(e) => setStatus(e.target.value)}
                disabled={pending}
              >
                {INVOICE_STATUSES.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
              {totals.status !== invoice.status && (
                <p className="mt-1.5 text-[0.68rem] text-[var(--text-faint)]">
                  Showing as <strong>{totals.status}</strong> based on payments and the
                  due date.
                </p>
              )}
            </div>
          </Card>

          <Card>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="section-title">Payments</h3>
              <button
                className="btn btn-ghost btn-sm"
                onClick={() =>
                  app.openEntity("payment", {
                    defaults: {
                      invoiceId: invoice.id,
                      clientId: client.id,
                      projectId: invoice.projectId ?? "",
                      amount: totals.balance > 0 ? totals.balance : undefined,
                    },
                  })
                }
              >
                <Plus size={13} /> Add
              </button>
            </div>
            {payments.length === 0 ? (
              <p className="py-2 text-sm text-[var(--text-faint)]">
                No payments recorded.
              </p>
            ) : (
              payments.map((payment) => (
                <button
                  key={payment.id}
                  onClick={() => app.openEntity("payment", { record: payment })}
                  className="flex w-full items-center justify-between border-b border-[var(--border)] py-2 text-left text-sm last:border-0"
                >
                  <span>
                    <span className="block">{fmtDate(payment.date as Date)}</span>
                    <span className="block text-xs text-[var(--text-faint)]">
                      {String(payment.method)}
                    </span>
                  </span>
                  <span className="tnum font-medium text-[var(--green)]">
                    {money(Number(payment.amount))}
                  </span>
                </button>
              ))
            )}
          </Card>

          <Card>
            <h3 className="section-title mb-2">Details</h3>
            <SummaryRow label="Issued" value={fmtDate(invoice.issueDate as Date)} />
            <SummaryRow
              label="Due"
              value={invoice.dueDate ? fmtDate(invoice.dueDate as Date) : "—"}
            />
            <SummaryRow
              label="Sent"
              value={invoice.sentAt ? fmtDate(invoice.sentAt as Date) : "Not sent"}
            />
            <SummaryRow label="Tax rate" value={`${invoice.taxRate}%`} />
            <SummaryRow label="Line items" value={String(items.length)} />
          </Card>
        </aside>
      </div>
    </div>
  );
}

function SummaryRow({
  label,
  value,
  tone,
  strong,
}: {
  label: string;
  value: string;
  tone?: "green" | "amber" | "red";
  strong?: boolean;
}) {
  const colors = { green: "var(--green)", amber: "var(--amber)", red: "var(--red)" };
  return (
    <div className="flex items-baseline justify-between border-b border-[var(--border)] py-1.5 text-sm last:border-0">
      <span className="text-xs text-[var(--text-faint)]">{label}</span>
      <span
        className={`tnum ${strong ? "text-base font-semibold" : ""}`}
        style={{ color: tone ? colors[tone] : undefined }}
      >
        {value}
      </span>
    </div>
  );
}
