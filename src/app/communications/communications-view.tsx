"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Clock } from "lucide-react";
import { COMMUNICATION_TYPES } from "@/lib/constants";
import { dueLabel, fmtDate, relative } from "@/lib/format";
import { patchEntity } from "@/lib/actions";
import { Badge, Card, EmptyState, PageHeader, StatTile } from "@/components/ui";
import { FilterBar } from "@/components/filter-bar";
import { NewButton } from "@/components/entity-form";
import { useApp } from "@/components/context";

type Row = {
  id: string;
  date: Date;
  type: string;
  direction: string;
  summary: string;
  notes: string | null;
  followUpDate: Date | null;
  followUpDone: boolean;
  clientId: string | null;
  clientName: string | null;
  leadName: string | null;
  projectId: string | null;
  projectName: string | null;
};

const TYPE_TONE: Record<string, "blue" | "cyan" | "violet" | "pink" | "gray"> = {
  Email: "blue",
  Call: "cyan",
  Meeting: "violet",
  Message: "pink",
  Other: "gray",
};

export function CommunicationsView({
  rows,
  quiet,
}: {
  rows: Row[];
  quiet: { id: string; name: string; lastContact: Date | null }[];
}) {
  const app = useApp();
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const [scope, setScope] = useState("");
  const [pending, startTransition] = useTransition();

  const openFollowUps = rows.filter((r) => r.followUpDate && !r.followUpDone);
  const overdueFollowUps = openFollowUps.filter(
    (r) => r.followUpDate!.getTime() < Date.now(),
  );

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return rows.filter((row) => {
      if (type && row.type !== type) return false;
      if (scope === "Needs follow-up" && (!row.followUpDate || row.followUpDone))
        return false;
      if (scope === "Incoming" && row.direction !== "Incoming") return false;
      if (scope === "Outgoing" && row.direction !== "Outgoing") return false;
      if (!term) return true;
      return [row.summary, row.notes, row.clientName, row.leadName, row.projectName]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term));
    });
  }, [rows, search, type, scope]);

  return (
    <div>
      <PageHeader
        title="Communications"
        subtitle="Every call, email and meeting — plus who you owe a reply"
        actions={<NewButton entity="communication" label="Log interaction" />}
      />

      <div className="mb-4 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <StatTile label="Interactions logged" value={String(rows.length)} />
        <StatTile
          label="Open follow-ups"
          value={String(openFollowUps.length)}
          tone={openFollowUps.length ? "amber" : "gray"}
        />
        <StatTile
          label="Overdue follow-ups"
          value={String(overdueFollowUps.length)}
          tone={overdueFollowUps.length ? "red" : "green"}
        />
        <StatTile
          label="Clients gone quiet"
          value={String(quiet.length)}
          sub="No contact in 45 days"
          tone={quiet.length ? "amber" : "green"}
        />
      </div>

      {quiet.length > 0 && (
        <Card className="mb-4">
          <h3 className="section-title mb-2">Worth reaching out to</h3>
          <div className="flex flex-wrap gap-2">
            {quiet.map((client) => (
              <Link
                key={client.id}
                href={`/clients/${client.id}`}
                className="chip hover:border-[var(--accent)] hover:text-[var(--accent-text)]"
              >
                {client.name}
                <span className="text-[var(--text-faint)]">
                  {client.lastContact ? relative(client.lastContact) : "never contacted"}
                </span>
              </Link>
            ))}
          </div>
        </Card>
      )}

      <FilterBar
        search={search}
        onSearch={setSearch}
        placeholder="Search summaries and notes…"
        filters={[
          { label: "Type", value: type, options: COMMUNICATION_TYPES, onChange: setType },
          {
            label: "Scope",
            value: scope,
            options: ["Needs follow-up", "Incoming", "Outgoing"],
            onChange: setScope,
            allLabel: "Everything",
          },
        ]}
      />

      {filtered.length === 0 ? (
        <Card>
          <EmptyState
            title="Nothing logged yet"
            hint="Log a call or email after it happens — future you will be glad the history is there."
            action={<NewButton entity="communication" label="Log interaction" />}
          />
        </Card>
      ) : (
        <div className="space-y-2">
          {filtered.map((row) => (
            <Card key={row.id} className="card-hover">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <button
                  className="min-w-0 flex-1 text-left"
                  onClick={() => app.openEntity("communication", { record: row })}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={TYPE_TONE[row.type] ?? "gray"}>{row.type}</Badge>
                    <span className="text-xs text-[var(--text-faint)]">
                      {row.direction} · {fmtDate(row.date)}
                    </span>
                    {row.clientId ? (
                      <Link
                        href={`/clients/${row.clientId}`}
                        className="text-xs font-medium text-[var(--accent-text)] hover:underline"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {row.clientName}
                      </Link>
                    ) : row.leadName ? (
                      <span className="text-xs text-[var(--text-muted)]">
                        Lead · {row.leadName}
                      </span>
                    ) : null}
                    {row.projectName && (
                      <span className="text-xs text-[var(--text-faint)]">
                        {row.projectName}
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-sm">{row.summary}</p>
                  {row.notes && (
                    <p className="mt-1 whitespace-pre-line text-xs text-[var(--text-muted)]">
                      {row.notes}
                    </p>
                  )}
                </button>

                {row.followUpDate && (
                  <div className="flex shrink-0 items-center gap-2">
                    <Badge
                      tone={
                        row.followUpDone
                          ? "green"
                          : row.followUpDate.getTime() < Date.now()
                            ? "red"
                            : "amber"
                      }
                    >
                      <Clock size={11} />
                      {row.followUpDone
                        ? "Followed up"
                        : `Follow up ${dueLabel(row.followUpDate)}`}
                    </Badge>
                    {!row.followUpDone && (
                      <button
                        className="btn btn-ghost btn-sm"
                        disabled={pending}
                        onClick={() =>
                          startTransition(async () => {
                            await patchEntity("communication", row.id, {
                              followUpDone: true,
                            });
                            router.refresh();
                          })
                        }
                      >
                        <Check size={13} /> Done
                      </button>
                    )}
                  </div>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
