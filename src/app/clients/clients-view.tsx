"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Download, LayoutGrid, List, Mail, Phone } from "lucide-react";
import { CLIENT_STATUSES, CLIENT_STATUS_TONE } from "@/lib/constants";
import { fmtDate, money, hours as fmtHours, splitTags, dueLabel } from "@/lib/format";
import {
  Avatar,
  Badge,
  Card,
  EmptyState,
  PageHeader,
  StatTile,
  StatusBadge,
} from "@/components/ui";
import { FilterBar, Segmented, SortHeader } from "@/components/filter-bar";
import { NewButton } from "@/components/entity-form";
import { useApp } from "@/components/context";

export type ClientRow = {
  id: string;
  name: string;
  company: string | null;
  email: string | null;
  phone: string | null;
  website: string | null;
  address: string | null;
  notes: string | null;
  status: string;
  preferredContact: string;
  tags: string;
  nextFollowUp: Date | null;
  createdAt: Date;
  lifetimeValue: number;
  outstanding: number;
  billed: number;
  hours: number;
  projectCount: number;
  activeProjects: number;
  lastInteraction: Date | null;
};

type SortField = "name" | "lifetimeValue" | "outstanding" | "projectCount" | "lastInteraction";

export function ClientsView({ rows }: { rows: ClientRow[] }) {
  const app = useApp();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [tag, setTag] = useState("");
  const [view, setView] = useState<"table" | "cards">("table");
  const [sort, setSort] = useState<{ field: SortField; dir: "asc" | "desc" }>({
    field: "lifetimeValue",
    dir: "desc",
  });

  const allTags = useMemo(
    () => [...new Set(rows.flatMap((r) => splitTags(r.tags)))].sort(),
    [rows],
  );

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    const result = rows.filter((row) => {
      if (status && row.status !== status) return false;
      if (tag && !splitTags(row.tags).includes(tag)) return false;
      if (!term) return true;
      return [row.name, row.company, row.email, row.phone, row.tags, row.notes]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term));
    });

    const dir = sort.dir === "asc" ? 1 : -1;
    return result.sort((a, b) => {
      const field = sort.field;
      if (field === "name") return a.name.localeCompare(b.name) * dir;
      if (field === "lastInteraction") {
        return (
          ((a.lastInteraction?.getTime() ?? 0) - (b.lastInteraction?.getTime() ?? 0)) * dir
        );
      }
      return ((a[field] as number) - (b[field] as number)) * dir;
    });
  }, [rows, search, status, tag, sort]);

  const toggleSort = (field: SortField) =>
    setSort((s) => ({
      field,
      dir: s.field === field && s.dir === "desc" ? "asc" : "desc",
    }));

  const totals = useMemo(
    () => ({
      value: filtered.reduce((s, r) => s + r.lifetimeValue, 0),
      outstanding: filtered.reduce((s, r) => s + r.outstanding, 0),
      active: filtered.filter((r) => r.status === "Active").length,
      leads: filtered.filter((r) => ["Lead", "Potential Client"].includes(r.status)).length,
    }),
    [filtered],
  );

  return (
    <div>
      <PageHeader
        title="Clients"
        subtitle={`${rows.length} clients · ${money(totals.value)} lifetime revenue`}
        actions={
          <>
            <a className="btn btn-ghost" href="/api/export?type=clients&format=csv">
              <Download size={14} /> CSV
            </a>
            <NewButton entity="client" />
          </>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <StatTile label="Lifetime revenue" value={money(totals.value)} tone="green" />
        <StatTile
          label="Outstanding"
          value={money(totals.outstanding)}
          tone={totals.outstanding > 0 ? "amber" : "gray"}
        />
        <StatTile label="Active clients" value={String(totals.active)} tone="blue" />
        <StatTile label="Leads / potential" value={String(totals.leads)} tone="violet" />
      </div>

      <FilterBar
        search={search}
        onSearch={setSearch}
        placeholder="Search name, company, email, tags…"
        filters={[
          {
            label: "Status",
            value: status,
            options: CLIENT_STATUSES,
            onChange: setStatus,
          },
          ...(allTags.length
            ? [{ label: "Tags", value: tag, options: allTags, onChange: setTag }]
            : []),
        ]}
        right={
          <Segmented
            value={view}
            onChange={setView}
            options={[
              { value: "table", label: <List size={13} /> },
              { value: "cards", label: <LayoutGrid size={13} /> },
            ]}
          />
        }
      />

      {filtered.length === 0 ? (
        <Card>
          <EmptyState
            title="No clients match"
            hint="Try clearing the filters, or add your first client."
            action={<NewButton entity="client" />}
          />
        </Card>
      ) : view === "cards" ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((row) => (
            <Link key={row.id} href={`/clients/${row.id}`} className="card card-hover p-4">
              <div className="flex items-start gap-3">
                <Avatar name={row.company || row.name} size={38} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{row.company || row.name}</p>
                  <p className="truncate text-xs text-[var(--text-muted)]">{row.name}</p>
                </div>
                <StatusBadge status={row.status} map={CLIENT_STATUS_TONE} />
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2 border-t border-[var(--border)] pt-3">
                <div>
                  <p className="text-[0.65rem] uppercase text-[var(--text-faint)]">Revenue</p>
                  <p className="tnum text-sm font-semibold text-[var(--green)]">
                    {money(row.lifetimeValue, { cents: false })}
                  </p>
                </div>
                <div>
                  <p className="text-[0.65rem] uppercase text-[var(--text-faint)]">Owing</p>
                  <p
                    className={`tnum text-sm font-semibold ${
                      row.outstanding > 0 ? "text-[var(--amber)]" : "text-[var(--text-faint)]"
                    }`}
                  >
                    {money(row.outstanding, { cents: false })}
                  </p>
                </div>
                <div>
                  <p className="text-[0.65rem] uppercase text-[var(--text-faint)]">Projects</p>
                  <p className="tnum text-sm font-semibold">
                    {row.projectCount}
                    {row.activeProjects > 0 && (
                      <span className="text-xs font-normal text-[var(--text-faint)]">
                        {" "}
                        ({row.activeProjects} active)
                      </span>
                    )}
                  </p>
                </div>
              </div>

              {splitTags(row.tags).length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1">
                  {splitTags(row.tags).slice(0, 4).map((t) => (
                    <span key={t} className="chip">
                      {t}
                    </span>
                  ))}
                </div>
              )}
            </Link>
          ))}
        </div>
      ) : (
        <Card padded={false}>
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <SortHeader label="Client" field="name" sort={sort} onSort={toggleSort} />
                  <th>Status</th>
                  <th>Contact</th>
                  <SortHeader
                    label="Projects"
                    field="projectCount"
                    sort={sort}
                    onSort={toggleSort}
                    align="right"
                  />
                  <th className="text-right">Hours</th>
                  <SortHeader
                    label="Revenue"
                    field="lifetimeValue"
                    sort={sort}
                    onSort={toggleSort}
                    align="right"
                  />
                  <SortHeader
                    label="Owing"
                    field="outstanding"
                    sort={sort}
                    onSort={toggleSort}
                    align="right"
                  />
                  <SortHeader
                    label="Last contact"
                    field="lastInteraction"
                    sort={sort}
                    onSort={toggleSort}
                  />
                  <th>Follow-up</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {filtered.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <Link href={`/clients/${row.id}`} className="flex items-center gap-2.5">
                        <Avatar name={row.company || row.name} size={28} />
                        <span className="min-w-0">
                          <span className="block max-w-[200px] truncate font-medium">
                            {row.company || row.name}
                          </span>
                          <span className="block truncate text-xs text-[var(--text-faint)]">
                            {row.company ? row.name : row.email}
                          </span>
                        </span>
                      </Link>
                    </td>
                    <td>
                      <StatusBadge status={row.status} map={CLIENT_STATUS_TONE} />
                    </td>
                    <td>
                      <div className="flex items-center gap-2">
                        {row.email && (
                          <a
                            href={`mailto:${row.email}`}
                            title={row.email}
                            className="text-[var(--text-faint)] hover:text-[var(--accent-text)]"
                          >
                            <Mail size={14} />
                          </a>
                        )}
                        {row.phone && (
                          <a
                            href={`tel:${row.phone}`}
                            title={row.phone}
                            className="text-[var(--text-faint)] hover:text-[var(--accent-text)]"
                          >
                            <Phone size={14} />
                          </a>
                        )}
                        <span className="text-xs text-[var(--text-faint)]">
                          {row.preferredContact}
                        </span>
                      </div>
                    </td>
                    <td className="tnum text-right">
                      {row.projectCount}
                      {row.activeProjects > 0 && (
                        <span className="text-[var(--green)]"> ·{row.activeProjects}</span>
                      )}
                    </td>
                    <td className="tnum text-right text-[var(--text-muted)]">
                      {fmtHours(row.hours, 0)}
                    </td>
                    <td className="tnum text-right font-medium">
                      {money(row.lifetimeValue, { cents: false })}
                    </td>
                    <td className="tnum text-right">
                      {row.outstanding > 0 ? (
                        <span className="text-[var(--amber)]">
                          {money(row.outstanding, { cents: false })}
                        </span>
                      ) : (
                        <span className="text-[var(--text-faint)]">—</span>
                      )}
                    </td>
                    <td className="text-xs text-[var(--text-muted)]">
                      {row.lastInteraction ? fmtDate(row.lastInteraction, "MMM d, yy") : "—"}
                    </td>
                    <td className="text-xs">
                      {row.nextFollowUp ? (
                        <Badge
                          tone={
                            row.nextFollowUp.getTime() < Date.now() ? "red" : "cyan"
                          }
                        >
                          {dueLabel(row.nextFollowUp)}
                        </Badge>
                      ) : (
                        <span className="text-[var(--text-faint)]">—</span>
                      )}
                    </td>
                    <td className="text-right">
                      <button
                        className="btn btn-ghost btn-sm"
                        onClick={() => app.openEntity("client", { record: row })}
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
