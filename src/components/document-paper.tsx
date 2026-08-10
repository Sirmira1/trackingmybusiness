"use client";

import { fmtDate, money } from "@/lib/format";

export type PaperBusiness = {
  businessName: string;
  ownerName: string;
  email: string;
  phone: string;
  website: string;
  address: string;
  businessNumber: string;
  logoUrl: string | null;
  taxName: string;
};

export type PaperParty = {
  name: string;
  company?: string | null;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
};

export type PaperItem = {
  description: string;
  quantity: number;
  rate: number;
  unit: string;
  taxable: boolean;
};

export type PaperTotals = {
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  paid?: number;
  balance?: number;
};

/**
 * The printable document. Deliberately plain and paper-like: the same markup
 * is what "Print / Save as PDF" produces, so what you review is what the client
 * receives.
 */
export function DocumentPaper({
  kind,
  number,
  title,
  business,
  party,
  meta,
  items,
  totals,
  taxRate,
  notes,
  terms,
  footer,
  watermark,
}: {
  kind: "Quote" | "Invoice";
  number: string;
  title?: string | null;
  business: PaperBusiness;
  party: PaperParty;
  meta: { label: string; value: string }[];
  items: PaperItem[];
  totals: PaperTotals;
  taxRate: number;
  notes?: string | null;
  terms?: string | null;
  footer?: string | null;
  watermark?: string | null;
}) {
  return (
    <div className="print-area card bg-[var(--surface)] p-6 sm:p-8">
      {/* ------------------------------- header ------------------------------- */}
      <div className="flex flex-wrap items-start justify-between gap-6">
        <div>
          {business.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={business.logoUrl}
              alt={business.businessName}
              className="mb-2 max-h-12"
            />
          ) : null}
          <p className="text-lg font-semibold text-[var(--text)]">
            {business.businessName || business.ownerName || "Your business"}
          </p>
          <div className="mt-1 whitespace-pre-line text-xs leading-relaxed text-[var(--text-muted)]">
            {business.address}
          </div>
          <div className="mt-1 text-xs text-[var(--text-muted)]">
            {[business.email, business.phone, business.website]
              .filter(Boolean)
              .join(" · ")}
          </div>
          {business.businessNumber && (
            <div className="mt-1 text-xs text-[var(--text-faint)]">
              {business.businessNumber}
            </div>
          )}
        </div>

        <div className="text-right">
          <p className="text-2xl font-bold uppercase tracking-tight text-[var(--text)]">
            {kind}
          </p>
          <p className="mono mt-0.5 text-sm text-[var(--text-muted)]">{number}</p>
          {watermark && (
            <p className="mt-2 inline-block rounded border border-[var(--border-strong)] px-2 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              {watermark}
            </p>
          )}
        </div>
      </div>

      <div className="my-6 h-px bg-[var(--border)]" />

      {/* -------------------------------- parties ------------------------------- */}
      <div className="flex flex-wrap justify-between gap-6">
        <div>
          <p className="text-[0.65rem] font-semibold uppercase tracking-wider text-[var(--text-faint)]">
            {kind === "Invoice" ? "Bill to" : "Prepared for"}
          </p>
          <p className="mt-1 font-medium text-[var(--text)]">
            {party.company || party.name}
          </p>
          {party.company && (
            <p className="text-sm text-[var(--text-muted)]">{party.name}</p>
          )}
          {party.address && (
            <p className="mt-1 whitespace-pre-line text-xs text-[var(--text-muted)]">
              {party.address}
            </p>
          )}
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            {[party.email, party.phone].filter(Boolean).join(" · ")}
          </p>
        </div>

        <div className="min-w-[190px]">
          {meta.map((row) => (
            <div
              key={row.label}
              className="flex items-baseline justify-between gap-6 py-0.5 text-sm"
            >
              <span className="text-[var(--text-faint)]">{row.label}</span>
              <span className="text-[var(--text)]">{row.value}</span>
            </div>
          ))}
        </div>
      </div>

      {title && (
        <p className="mt-6 text-base font-medium text-[var(--text)]">{title}</p>
      )}

      {/* --------------------------------- items -------------------------------- */}
      <div className="mt-4 table-wrap">
        <table className="data">
          <thead>
            <tr>
              <th>Description</th>
              <th className="text-right">Qty</th>
              <th>Unit</th>
              <th className="text-right">Rate</th>
              <th className="text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 && (
              <tr>
                <td colSpan={5} className="text-center text-[var(--text-faint)]">
                  No line items yet.
                </td>
              </tr>
            )}
            {items.map((item, index) => (
              <tr key={index}>
                <td>
                  {item.description}
                  {!item.taxable && (
                    <span className="ml-1 text-[0.65rem] text-[var(--text-faint)]">
                      (no tax)
                    </span>
                  )}
                </td>
                <td className="tnum text-right">{item.quantity}</td>
                <td className="text-[var(--text-muted)]">{item.unit}</td>
                <td className="tnum text-right">{money(item.rate)}</td>
                <td className="tnum text-right font-medium">
                  {money(item.quantity * item.rate)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* -------------------------------- totals -------------------------------- */}
      <div className="mt-4 flex justify-end">
        <div className="w-full max-w-xs space-y-1.5 text-sm">
          <TotalRow label="Subtotal" value={money(totals.subtotal)} />
          {totals.discount > 0 && (
            <TotalRow label="Discount" value={`− ${money(totals.discount)}`} />
          )}
          {taxRate > 0 && (
            <TotalRow
              label={`${business.taxName} (${taxRate}%)`}
              value={money(totals.tax)}
            />
          )}
          <div className="flex items-baseline justify-between border-t border-[var(--border)] pt-2 text-base font-semibold">
            <span>Total</span>
            <span className="tnum">{money(totals.total)}</span>
          </div>
          {totals.paid !== undefined && totals.paid > 0 && (
            <>
              <TotalRow label="Paid" value={`− ${money(totals.paid)}`} />
              <div className="flex items-baseline justify-between border-t border-[var(--border)] pt-2 text-base font-semibold">
                <span>Balance due</span>
                <span className="tnum">{money(totals.balance ?? 0)}</span>
              </div>
            </>
          )}
        </div>
      </div>

      {/* -------------------------------- footers ------------------------------- */}
      {(notes || terms || footer) && (
        <div className="mt-8 space-y-4 border-t border-[var(--border)] pt-5 text-xs leading-relaxed text-[var(--text-muted)]">
          {notes && (
            <div>
              <p className="mb-1 font-semibold text-[var(--text)]">Notes</p>
              <p className="whitespace-pre-line">{notes}</p>
            </div>
          )}
          {terms && (
            <div>
              <p className="mb-1 font-semibold text-[var(--text)]">Terms</p>
              <p className="whitespace-pre-line">{terms}</p>
            </div>
          )}
          {footer && (
            <div>
              <p className="mb-1 font-semibold text-[var(--text)]">Payment</p>
              <p className="whitespace-pre-line">{footer}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function TotalRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between">
      <span className="text-[var(--text-muted)]">{label}</span>
      <span className="tnum">{value}</span>
    </div>
  );
}

export function paperDate(value: Date | string | null | undefined) {
  return value ? fmtDate(value) : "—";
}
