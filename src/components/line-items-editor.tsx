"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { GripVertical, Plus, Trash2 } from "lucide-react";
import { UNITS } from "@/lib/constants";
import { documentTotals } from "@/lib/calc";
import { money } from "@/lib/format";
import { saveDocumentItems, saveEntity, type ItemInput } from "@/lib/actions";
import { useApp } from "./context";

export type EditableItem = ItemInput & { key: string };

let counter = 0;
const newKey = () => `item-${counter++}-${Date.now()}`;

export function LineItemsEditor({
  kind,
  documentId,
  initialItems,
  discountType,
  discountValue,
  taxRate,
  onDone,
  onCancel,
}: {
  kind: "quote" | "invoice";
  documentId: string;
  initialItems: ItemInput[];
  discountType: string;
  discountValue: number;
  taxRate: number;
  onDone?: () => void;
  onCancel?: () => void;
}) {
  const app = useApp();
  const router = useRouter();
  const [items, setItems] = useState<EditableItem[]>(
    initialItems.length
      ? initialItems.map((item) => ({ ...item, key: newKey() }))
      : [
          {
            key: newKey(),
            description: "",
            quantity: 1,
            rate: app.settings.defaultHourlyRate,
            unit: "hours",
            taxable: true,
          },
        ],
  );
  const [discount, setDiscount] = useState({ type: discountType, value: discountValue });
  const [tax, setTax] = useState(taxRate);
  const [pending, startTransition] = useTransition();

  const totals = documentTotals(items, {
    discountType: discount.type,
    discountValue: discount.value,
    taxRate: tax,
  });

  function update(key: string, patch: Partial<EditableItem>) {
    setItems((current) =>
      current.map((item) => (item.key === key ? { ...item, ...patch } : item)),
    );
  }

  function addRow(preset?: Partial<EditableItem>) {
    setItems((current) => [
      ...current,
      {
        key: newKey(),
        description: "",
        quantity: 1,
        rate: app.settings.defaultHourlyRate,
        unit: "hours",
        taxable: true,
        ...preset,
      },
    ]);
  }

  function addFromService(serviceId: string) {
    const service = app.options.service.find((s) => s.value === serviceId);
    if (!service) return;
    const rate = Number(service.meta ?? 0);
    const name = service.label.split(" · ")[0];
    const isHourly = service.label.endsWith("Hourly");
    addRow({
      description: name,
      rate,
      quantity: 1,
      unit: isHourly ? "hours" : "fixed",
    });
  }

  function save() {
    startTransition(async () => {
      await saveEntity(kind, documentId, {
        discountType: discount.type,
        discountValue: discount.value,
        taxRate: tax,
      });
      await saveDocumentItems(
        kind,
        documentId,
        items
          .filter((item) => item.description.trim() || item.rate)
          .map(({ key, ...item }) => {
            void key;
            return item;
          }),
      );
      router.refresh();
      onDone?.();
    });
  }

  return (
    <div>
      <div className="table-wrap">
        <table className="data">
          <thead>
            <tr>
              <th className="w-6" />
              <th>Description</th>
              <th className="w-24 text-right">Qty</th>
              <th className="w-28">Unit</th>
              <th className="w-32 text-right">Rate</th>
              <th className="w-16 text-center">Tax</th>
              <th className="w-28 text-right">Amount</th>
              <th className="w-8" />
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.key}>
                <td className="text-[var(--text-faint)]">
                  <GripVertical size={13} />
                </td>
                <td>
                  <input
                    className="input"
                    placeholder="Discovery, design, development…"
                    value={item.description}
                    onChange={(e) => update(item.key, { description: e.target.value })}
                  />
                </td>
                <td>
                  <input
                    type="number"
                    step="0.25"
                    className="input tnum text-right"
                    value={item.quantity}
                    onChange={(e) =>
                      update(item.key, { quantity: Number(e.target.value) || 0 })
                    }
                  />
                </td>
                <td>
                  <select
                    className="input"
                    value={item.unit ?? "hours"}
                    onChange={(e) => update(item.key, { unit: e.target.value })}
                  >
                    {UNITS.map((unit) => (
                      <option key={unit} value={unit}>
                        {unit}
                      </option>
                    ))}
                  </select>
                </td>
                <td>
                  <input
                    type="number"
                    step="0.01"
                    className="input tnum text-right"
                    value={item.rate}
                    onChange={(e) => update(item.key, { rate: Number(e.target.value) || 0 })}
                  />
                </td>
                <td className="text-center">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-[var(--accent)]"
                    checked={item.taxable !== false}
                    onChange={(e) => update(item.key, { taxable: e.target.checked })}
                  />
                </td>
                <td className="tnum text-right font-medium">
                  {money(item.quantity * item.rate)}
                </td>
                <td>
                  <button
                    className="text-[var(--text-faint)] hover:text-[var(--red)]"
                    onClick={() =>
                      setItems((current) => current.filter((i) => i.key !== item.key))
                    }
                    aria-label="Remove line"
                  >
                    <Trash2 size={14} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button className="btn btn-ghost btn-sm" onClick={() => addRow()}>
          <Plus size={13} /> Add line
        </button>
        {app.options.service.length > 0 && (
          <select
            className="input w-auto"
            value=""
            onChange={(e) => e.target.value && addFromService(e.target.value)}
          >
            <option value="">Add from services…</option>
            {app.options.service.map((service) => (
              <option key={service.value} value={service.value}>
                {service.label}
              </option>
            ))}
          </select>
        )}
      </div>

      <div className="mt-4 grid gap-4 border-t border-[var(--border)] pt-4 sm:grid-cols-2">
        <div className="space-y-3">
          <div>
            <label className="label">Discount</label>
            <div className="flex gap-2">
              <select
                className="input w-32"
                value={discount.type}
                onChange={(e) => setDiscount((d) => ({ ...d, type: e.target.value }))}
              >
                <option value="none">None</option>
                <option value="percent">Percent</option>
                <option value="fixed">Fixed</option>
              </select>
              <input
                type="number"
                step="0.01"
                className="input tnum"
                disabled={discount.type === "none"}
                value={discount.value}
                onChange={(e) =>
                  setDiscount((d) => ({ ...d, value: Number(e.target.value) || 0 }))
                }
              />
            </div>
          </div>
          <div>
            <label className="label">
              Tax rate ({app.settings.taxName})
            </label>
            <input
              type="number"
              step="0.01"
              className="input tnum"
              value={tax}
              onChange={(e) => setTax(Number(e.target.value) || 0)}
            />
          </div>
        </div>

        <div className="space-y-1.5 text-sm">
          <Row label="Subtotal" value={money(totals.subtotal)} />
          {totals.discount > 0 && (
            <Row label="Discount" value={`− ${money(totals.discount)}`} />
          )}
          <Row
            label={`${app.settings.taxName} (${tax}%)`}
            value={money(totals.tax)}
          />
          <div className="flex items-baseline justify-between border-t border-[var(--border)] pt-2 text-base font-semibold">
            <span>Total</span>
            <span className="tnum">{money(totals.total)}</span>
          </div>
        </div>
      </div>

      <div className="mt-4 flex justify-end gap-2">
        {onCancel && (
          <button className="btn btn-ghost" onClick={onCancel} disabled={pending}>
            Cancel
          </button>
        )}
        <button className="btn btn-primary" onClick={save} disabled={pending}>
          {pending ? "Saving…" : "Save line items"}
        </button>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between">
      <span className="text-[var(--text-muted)]">{label}</span>
      <span className="tnum">{value}</span>
    </div>
  );
}
