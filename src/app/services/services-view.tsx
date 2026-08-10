"use client";

import { useState } from "react";
import { PRICING_TYPES } from "@/lib/constants";
import { hours as fmtHours, money } from "@/lib/format";
import { Badge, Card, EmptyState, PageHeader, StatTile } from "@/components/ui";
import { FilterBar } from "@/components/filter-bar";
import { NewButton } from "@/components/entity-form";
import { useApp } from "@/components/context";

type Row = {
  id: string;
  name: string;
  description: string | null;
  pricingType: string;
  defaultRate: number;
  taxable: boolean;
  active: boolean;
  notes: string | null;
  projectCount: number;
  activeProjects: number;
  revenue: number;
  hours: number;
  effectiveRate: number;
};

const SUFFIX: Record<string, string> = {
  Hourly: "/hour",
  Monthly: "/month",
  Fixed: " fixed",
  Custom: "",
};

export function ServicesView({
  rows,
  defaultRate,
}: {
  rows: Row[];
  defaultRate: number;
}) {
  const app = useApp();
  const [search, setSearch] = useState("");
  const [pricing, setPricing] = useState("");

  const filtered = rows.filter((row) => {
    if (pricing && row.pricingType !== pricing) return false;
    const term = search.trim().toLowerCase();
    if (!term) return true;
    return [row.name, row.description, row.notes]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(term));
  });

  return (
    <div>
      <PageHeader
        title="Services &amp; pricing"
        subtitle="Your rate card — pick a service when quoting and the price fills itself in"
        actions={<NewButton entity="service" />}
      />

      <div className="mb-4 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <StatTile label="Services offered" value={String(rows.filter((r) => r.active).length)} />
        <StatTile
          label="Default hourly rate"
          value={`${money(defaultRate)}/h`}
          tone="cyan"
          href="/settings"
        />
        <StatTile
          label="Highest earning"
          value={
            rows.length
              ? [...rows].sort((a, b) => b.revenue - a.revenue)[0]?.name.slice(0, 22) ||
                "—"
              : "—"
          }
        />
        <StatTile
          label="Revenue tracked"
          value={money(rows.reduce((s, r) => s + r.revenue, 0))}
          tone="green"
        />
      </div>

      <FilterBar
        search={search}
        onSearch={setSearch}
        placeholder="Search services…"
        filters={[
          {
            label: "Pricing",
            value: pricing,
            options: PRICING_TYPES,
            onChange: setPricing,
          },
        ]}
      />

      {filtered.length === 0 ? (
        <Card>
          <EmptyState
            title="No services defined"
            hint="Define what you sell and at what price — quotes and projects will use these defaults."
            action={<NewButton entity="service" />}
          />
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((row) => (
            <button
              key={row.id}
              onClick={() => app.openEntity("service", { record: row })}
              className="card card-hover p-4 text-left"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-medium">{row.name}</p>
                  <div className="mt-1 flex items-center gap-1.5">
                    <Badge tone={row.pricingType === "Hourly" ? "cyan" : "violet"}>
                      {row.pricingType}
                    </Badge>
                    {!row.active && <Badge tone="gray">Inactive</Badge>}
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <p className="tnum text-lg font-semibold">
                    {money(row.defaultRate, { cents: false })}
                  </p>
                  <p className="text-[0.68rem] text-[var(--text-faint)]">
                    {SUFFIX[row.pricingType] ?? ""}
                  </p>
                </div>
              </div>

              {row.description && (
                <p className="mt-2 line-clamp-2 text-xs text-[var(--text-muted)]">
                  {row.description}
                </p>
              )}

              <div className="mt-3 grid grid-cols-3 gap-2 border-t border-[var(--border)] pt-3 text-center">
                <Mini label="Projects" value={String(row.projectCount)} />
                <Mini label="Hours" value={fmtHours(row.hours, 0)} />
                <Mini
                  label="Real rate"
                  value={
                    row.effectiveRate
                      ? `${money(row.effectiveRate, { cents: false })}/h`
                      : "—"
                  }
                  tone={
                    row.pricingType === "Hourly" &&
                    row.effectiveRate > 0 &&
                    row.effectiveRate < row.defaultRate * 0.85
                      ? "amber"
                      : undefined
                  }
                />
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Mini({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: "amber";
}) {
  return (
    <div>
      <p className="text-[0.62rem] uppercase tracking-wide text-[var(--text-faint)]">
        {label}
      </p>
      <p
        className="tnum text-sm font-medium"
        style={{ color: tone === "amber" ? "var(--amber)" : undefined }}
      >
        {value}
      </p>
    </div>
  );
}
