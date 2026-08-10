"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Briefcase, Check, Pencil, Printer, Receipt, Send, X } from "lucide-react";
import { QUOTE_STATUSES, QUOTE_STATUS_TONE } from "@/lib/constants";
import { dueLabel, fmtDate, money } from "@/lib/format";
import {
  invoiceFromQuote,
  markSent,
  patchEntity,
  projectFromQuote,
} from "@/lib/actions";
import { Card, PageHeader, StatusBadge } from "@/components/ui";
import { useApp } from "@/components/context";
import { LineItemsEditor } from "@/components/line-items-editor";
import {
  DocumentPaper,
  type PaperBusiness,
  type PaperItem,
  type PaperParty,
} from "@/components/document-paper";

export function QuoteDetail({
  quote,
  totals,
  items,
  party,
  clientId,
  projectName,
  business,
}: {
  quote: Record<string, unknown> & {
    id: string;
    number: string;
    status: string;
    taxRate: number;
    discountType: string;
    discountValue: number;
    projectId: string | null;
  };
  totals: {
    subtotal: number;
    discount: number;
    tax: number;
    total: number;
    status: string;
    isExpired: boolean;
  };
  items: PaperItem[];
  party: PaperParty;
  clientId: string | null;
  projectName: string | null;
  business: PaperBusiness;
}) {
  const app = useApp();
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function run(fn: () => Promise<{ ok: boolean; id?: string; error?: string }>, to?: (id: string) => string) {
    setError(null);
    startTransition(async () => {
      const result = await fn();
      if (!result.ok) {
        setError(result.error ?? "Something went wrong");
        return;
      }
      if (to && result.id) router.push(to(result.id));
      else router.refresh();
    });
  }

  return (
    <div>
      <div className="no-print">
        <PageHeader
          back={{ href: "/quotes", label: "All quotes" }}
          title={quote.number}
          subtitle={
            <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <StatusBadge status={totals.status} map={QUOTE_STATUS_TONE} />
              {clientId ? (
                <Link href={`/clients/${clientId}`} className="hover:underline">
                  {party.company || party.name}
                </Link>
              ) : (
                <span>{party.company || party.name}</span>
              )}
              {quote.expiryDate ? (
                <span
                  className={
                    totals.isExpired ? "text-[var(--red)]" : "text-[var(--text-faint)]"
                  }
                >
                  Expires {dueLabel(quote.expiryDate as Date)}
                </span>
              ) : null}
            </span>
          }
          actions={
            <>
              <button className="btn btn-ghost" onClick={() => window.print()}>
                <Printer size={14} /> Print / PDF
              </button>
              {["Draft"].includes(quote.status) && (
                <button
                  className="btn btn-subtle"
                  disabled={pending}
                  onClick={() => run(() => markSent("quote", quote.id))}
                >
                  <Send size={14} /> Mark sent
                </button>
              )}
              {["Sent", "Viewed"].includes(quote.status) && (
                <>
                  <button
                    className="btn btn-ghost"
                    disabled={pending}
                    onClick={() =>
                      run(() =>
                        patchEntity("quote", quote.id, {
                          status: "Rejected",
                          respondedAt: new Date().toISOString(),
                        }),
                      )
                    }
                  >
                    <X size={14} /> Rejected
                  </button>
                  <button
                    className="btn btn-subtle"
                    disabled={pending}
                    onClick={() =>
                      run(() =>
                        patchEntity("quote", quote.id, {
                          status: "Accepted",
                          respondedAt: new Date().toISOString(),
                        }),
                      )
                    }
                  >
                    <Check size={14} /> Accepted
                  </button>
                </>
              )}
              <button
                className="btn btn-primary"
                onClick={() => app.openEntity("quote", { record: quote })}
              >
                <Pencil size={14} /> Edit
              </button>
            </>
          }
        />
      </div>

      {error && (
        <p className="no-print mb-4 rounded-lg bg-[var(--red-soft)] px-3 py-2 text-xs text-[var(--red)]">
          {error}
        </p>
      )}

      <div className="grid gap-5 lg:grid-cols-[1fr_300px]">
        <div className="min-w-0">
          {editing ? (
            <Card>
              <h3 className="mb-3 text-sm font-medium">Line items</h3>
              <LineItemsEditor
                kind="quote"
                documentId={quote.id}
                initialItems={items}
                discountType={quote.discountType}
                discountValue={quote.discountValue}
                taxRate={quote.taxRate}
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
                kind="Quote"
                number={quote.number}
                title={(quote.title as string | null) ?? null}
                business={business}
                party={party}
                watermark={
                  totals.status === "Accepted"
                    ? "Accepted"
                    : totals.status === "Rejected"
                      ? "Not proceeding"
                      : totals.isExpired
                        ? "Expired"
                        : quote.status === "Draft"
                          ? "Draft"
                          : null
                }
                meta={[
                  { label: "Date", value: fmtDate(quote.issueDate as Date) },
                  {
                    label: "Valid until",
                    value: quote.expiryDate ? fmtDate(quote.expiryDate as Date) : "—",
                  },
                  { label: "Pricing", value: String(quote.pricingType) },
                  ...(Number(quote.estimatedHours) > 0
                    ? [
                        {
                          label: "Estimated hours",
                          value: `${Number(quote.estimatedHours)}h`,
                        },
                      ]
                    : []),
                ]}
                items={items}
                totals={totals}
                taxRate={quote.taxRate}
                notes={(quote.description as string | null) || (quote.notes as string | null)}
                terms={quote.terms as string | null}
              />
            </>
          )}
        </div>

        <aside className="no-print space-y-4">
          <Card>
            <h3 className="section-title mb-2">Total</h3>
            <p className="tnum text-2xl font-semibold">{money(totals.total)}</p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              {money(totals.subtotal)} before tax
              {totals.discount > 0 ? ` · ${money(totals.discount)} discount` : ""}
            </p>
            <div className="mt-3">
              <label className="label">Status</label>
              <select
                className="input"
                value={quote.status}
                onChange={(e) =>
                  run(() => patchEntity("quote", quote.id, { status: e.target.value }))
                }
                disabled={pending}
              >
                {QUOTE_STATUSES.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>
          </Card>

          <Card>
            <h3 className="section-title mb-2">Turn this into work</h3>
            <div className="space-y-2">
              {quote.projectId ? (
                <Link
                  href={`/projects/${quote.projectId}`}
                  className="btn btn-subtle w-full"
                >
                  <Briefcase size={14} /> Open {projectName}
                </Link>
              ) : (
                <button
                  className="btn btn-subtle w-full"
                  disabled={pending}
                  onClick={() =>
                    run(
                      () => projectFromQuote(quote.id),
                      (id) => `/projects/${id}`,
                    )
                  }
                >
                  <Briefcase size={14} /> Create project from quote
                </button>
              )}
              <button
                className="btn btn-subtle w-full"
                disabled={pending || !clientId}
                onClick={() =>
                  run(
                    () => invoiceFromQuote(quote.id),
                    (id) => `/invoices/${id}`,
                  )
                }
              >
                <Receipt size={14} /> Create invoice from quote
              </button>
              {!clientId && (
                <p className="text-[0.68rem] text-[var(--text-faint)]">
                  This quote is attached to a lead. Converting the lead (or creating the
                  project) will create the client first.
                </p>
              )}
            </div>
          </Card>

          <Card>
            <h3 className="section-title mb-2">Timeline</h3>
            <Row label="Issued" value={fmtDate(quote.issueDate as Date)} />
            <Row
              label="Sent"
              value={quote.sentAt ? fmtDate(quote.sentAt as Date) : "Not sent"}
            />
            <Row
              label="Viewed"
              value={quote.viewedAt ? fmtDate(quote.viewedAt as Date) : "—"}
            />
            <Row
              label="Responded"
              value={quote.respondedAt ? fmtDate(quote.respondedAt as Date) : "—"}
            />
            <Row
              label="Expires"
              value={quote.expiryDate ? fmtDate(quote.expiryDate as Date) : "—"}
            />
          </Card>
        </aside>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between border-b border-[var(--border)] py-1.5 text-sm last:border-0">
      <span className="text-xs text-[var(--text-faint)]">{label}</span>
      <span>{value}</span>
    </div>
  );
}
