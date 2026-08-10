"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Columns3, List, UserPlus } from "lucide-react";
import { LEAD_STATUSES, LEAD_STATUS_TONE } from "@/lib/constants";
import { dueLabel, fmtDate, money, percent } from "@/lib/format";
import { convertLead, moveCard } from "@/lib/actions";
import {
  Badge,
  Card,
  EmptyState,
  PageHeader,
  Progress,
  StatTile,
  StatusBadge,
} from "@/components/ui";
import { FilterBar, Segmented } from "@/components/filter-bar";
import { KanbanBoard } from "@/components/kanban";
import { NewButton } from "@/components/entity-form";
import { useApp } from "@/components/context";
import { ConfirmDialog } from "@/components/modal";

type Lead = {
  id: string;
  name: string;
  company: string | null;
  email: string | null;
  phone: string | null;
  source: string | null;
  need: string | null;
  estimatedValue: number;
  probability: number;
  expectedCloseDate: Date | null;
  status: string;
  notes: string | null;
  nextFollowUp: Date | null;
  lostReason: string | null;
  order: number;
  convertedClientId: string | null;
  createdAt: Date;
};

export function LeadsView({
  leads,
  summary,
}: {
  leads: Lead[];
  summary: {
    total: number;
    open: number;
    pipelineValue: number;
    weightedValue: number;
    wonValue: number;
    conversion: number;
    wonCount: number;
    lostCount: number;
  };
}) {
  const app = useApp();
  const router = useRouter();
  const [view, setView] = useState<"board" | "list">("board");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [converting, setConverting] = useState<Lead | null>(null);
  const [pending, startTransition] = useTransition();

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return leads.filter((lead) => {
      if (status && lead.status !== status) return false;
      if (!term) return true;
      return [lead.name, lead.company, lead.need, lead.source, lead.notes]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term));
    });
  }, [leads, search, status]);

  const columns = LEAD_STATUSES.map((s) => {
    const value = filtered
      .filter((l) => l.status === s)
      .reduce((sum, l) => sum + l.estimatedValue, 0);
    return {
      id: s,
      label: s,
      tone: LEAD_STATUS_TONE[s],
      meta: value > 0 ? money(value, { cents: false }) : undefined,
    };
  });

  function handleMove(id: string, nextStatus: string, order: number) {
    startTransition(async () => {
      await moveCard("lead", id, nextStatus, order);
      router.refresh();
    });
  }

  function convert(lead: Lead, createProject: boolean) {
    startTransition(async () => {
      const result = await convertLead(lead.id, { createProject });
      setConverting(null);
      router.refresh();
      if (result.ok && result.id) router.push(`/clients/${result.id}`);
    });
  }

  return (
    <div>
      <PageHeader
        title="Leads"
        subtitle={`${summary.open} open · ${money(summary.pipelineValue)} in the pipeline`}
        actions={
          <>
            <a className="btn btn-ghost" href="/api/export?type=leads&format=csv">
              Export
            </a>
            <NewButton entity="lead" />
          </>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-2.5 lg:grid-cols-5">
        <StatTile
          label="Pipeline value"
          value={money(summary.pipelineValue, { cents: false })}
          sub="Open leads"
          tone="violet"
        />
        <StatTile
          label="Weighted"
          value={money(summary.weightedValue, { cents: false })}
          sub="By probability"
          tone="cyan"
        />
        <StatTile
          label="Conversion rate"
          value={percent(summary.conversion)}
          sub={`${summary.wonCount} won / ${summary.lostCount} lost`}
          tone={summary.conversion >= 50 ? "green" : "amber"}
        />
        <StatTile
          label="Won value"
          value={money(summary.wonValue, { cents: false })}
          tone="green"
        />
        <StatTile label="Total leads" value={String(summary.total)} />
      </div>

      <FilterBar
        search={search}
        onSearch={setSearch}
        placeholder="Search leads…"
        filters={
          view === "list"
            ? [
                {
                  label: "Status",
                  value: status,
                  options: LEAD_STATUSES,
                  onChange: setStatus,
                },
              ]
            : []
        }
        right={
          <Segmented
            value={view}
            onChange={setView}
            options={[
              { value: "board", label: <Columns3 size={13} /> },
              { value: "list", label: <List size={13} /> },
            ]}
          />
        }
      />

      {leads.length === 0 ? (
        <Card>
          <EmptyState
            title="No leads yet"
            hint="Track everyone who might hire you — before they become a client."
            action={<NewButton entity="lead" />}
          />
        </Card>
      ) : view === "board" ? (
        <KanbanBoard
          id="leads-board"
          columns={columns}
          items={filtered}
          columnWidth={252}
          onMove={handleMove}
          onAdd={(columnStatus) => app.openEntity("lead", { defaults: { status: columnStatus } })}
          renderCard={(lead) => (
            <div
              className="card cursor-grab p-3 active:cursor-grabbing"
              onClick={() => app.openEntity("lead", { record: lead })}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">
                    {lead.company || lead.name}
                  </p>
                  {lead.company && (
                    <p className="truncate text-xs text-[var(--text-faint)]">{lead.name}</p>
                  )}
                </div>
                <span className="tnum shrink-0 text-sm font-semibold text-[var(--text)]">
                  {money(lead.estimatedValue, { cents: false })}
                </span>
              </div>

              {lead.need && (
                <p className="mt-1.5 line-clamp-2 text-xs text-[var(--text-muted)]">
                  {lead.need}
                </p>
              )}

              <div className="mt-2.5">
                <Progress
                  value={lead.probability}
                  tone={lead.probability >= 60 ? "green" : lead.probability >= 30 ? "amber" : "gray"}
                  height={4}
                />
                <div className="mt-1.5 flex items-center justify-between text-[0.68rem] text-[var(--text-faint)]">
                  <span>{lead.probability}% likely</span>
                  {lead.expectedCloseDate && (
                    <span>{fmtDate(lead.expectedCloseDate, "MMM d")}</span>
                  )}
                </div>
              </div>

              {lead.nextFollowUp && !["Won", "Lost"].includes(lead.status) && (
                <div className="mt-2">
                  <Badge
                    tone={lead.nextFollowUp.getTime() < Date.now() ? "red" : "cyan"}
                  >
                    Follow up {dueLabel(lead.nextFollowUp)}
                  </Badge>
                </div>
              )}

              {lead.status === "Won" && !lead.convertedClientId && (
                <button
                  className="btn btn-primary btn-sm mt-2.5 w-full"
                  onClick={(e) => {
                    e.stopPropagation();
                    setConverting(lead);
                  }}
                >
                  <UserPlus size={13} /> Convert to client
                </button>
              )}
              {lead.convertedClientId && (
                <p className="mt-2 text-[0.68rem] text-[var(--green)]">✓ Converted to client</p>
              )}
            </div>
          )}
        />
      ) : (
        <Card padded={false}>
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>Lead</th>
                  <th>Status</th>
                  <th>Need</th>
                  <th>Source</th>
                  <th className="text-right">Value</th>
                  <th className="text-right">Probability</th>
                  <th>Expected close</th>
                  <th>Follow-up</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {filtered.map((lead) => (
                  <tr key={lead.id}>
                    <td>
                      <button
                        className="text-left"
                        onClick={() => app.openEntity("lead", { record: lead })}
                      >
                        <span className="block font-medium">{lead.company || lead.name}</span>
                        <span className="block text-xs text-[var(--text-faint)]">
                          {lead.company ? lead.name : (lead.email ?? "")}
                        </span>
                      </button>
                    </td>
                    <td>
                      <StatusBadge status={lead.status} map={LEAD_STATUS_TONE} />
                    </td>
                    <td className="max-w-[220px] truncate text-[var(--text-muted)]">
                      {lead.need ?? "—"}
                    </td>
                    <td className="text-[var(--text-muted)]">{lead.source ?? "—"}</td>
                    <td className="tnum text-right font-medium">
                      {money(lead.estimatedValue, { cents: false })}
                    </td>
                    <td className="tnum text-right">{lead.probability}%</td>
                    <td className="text-[var(--text-muted)]">
                      {lead.expectedCloseDate ? fmtDate(lead.expectedCloseDate) : "—"}
                    </td>
                    <td>
                      {lead.nextFollowUp ? (
                        <Badge
                          tone={lead.nextFollowUp.getTime() < Date.now() ? "red" : "cyan"}
                        >
                          {dueLabel(lead.nextFollowUp)}
                        </Badge>
                      ) : (
                        <span className="text-[var(--text-faint)]">—</span>
                      )}
                    </td>
                    <td className="text-right">
                      {lead.status === "Won" && !lead.convertedClientId ? (
                        <button
                          className="btn btn-subtle btn-sm"
                          onClick={() => setConverting(lead)}
                        >
                          Convert
                        </button>
                      ) : (
                        <button
                          className="btn btn-ghost btn-sm"
                          onClick={() => app.openEntity("lead", { record: lead })}
                        >
                          Edit
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <ConfirmDialog
        open={!!converting}
        onClose={() => setConverting(null)}
        onConfirm={() => converting && convert(converting, true)}
        title={`Convert ${converting?.company || converting?.name} to a client?`}
        body="This creates a client record, moves the lead's history across, and starts a project from what they asked for."
        confirmLabel="Convert + create project"
        pending={pending}
      />
    </div>
  );
}
