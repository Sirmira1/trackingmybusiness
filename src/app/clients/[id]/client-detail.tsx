"use client";

import Link from "next/link";
import {
  Building2,
  Globe,
  Mail,
  MapPin,
  Phone,
  Plus,
  Receipt,
} from "lucide-react";
import {
  CLIENT_STATUS_TONE,
  INVOICE_STATUS_TONE,
  PRIORITY_TONE,
  PROJECT_STATUS_TONE,
  QUOTE_STATUS_TONE,
} from "@/lib/constants";
import {
  duration,
  dueLabel,
  fmtDate,
  hours as fmtHours,
  money,
  splitTags,
} from "@/lib/format";
import type { ClientStats, ProjectStats } from "@/lib/calc";
import {
  Avatar,
  Badge,
  Card,
  EmptyState,
  PageHeader,
  Progress,
  StatTile,
  StatusBadge,
} from "@/components/ui";
import { Tabs } from "@/components/tabs";
import { useApp } from "@/components/context";

type Row = Record<string, unknown>;

export function ClientDetail({
  client,
  stats,
  projects,
  invoices,
  quotes,
  payments,
  expenses,
  timeEntries,
  communications,
  documents,
  recurring,
}: {
  client: Row & { id: string; name: string; status: string };
  stats: ClientStats;
  projects: { project: Row & { id: string; name: string; status: string }; stats: ProjectStats }[];
  invoices: (Row & { id: string; number: string })[];
  quotes: (Row & { id: string; number: string })[];
  payments: (Row & { id: string })[];
  expenses: (Row & { id: string })[];
  timeEntries: (Row & { id: string })[];
  communications: (Row & { id: string })[];
  documents: (Row & { id: string })[];
  recurring: (Row & { id: string })[];
}) {
  const app = useApp();
  const displayName = (client.company as string) || client.name;
  const tags = splitTags(client.tags as string);

  const totalMinutes = timeEntries.reduce((s, t) => s + Number(t.minutes ?? 0), 0);

  return (
    <div>
      <PageHeader
        back={{ href: "/clients", label: "All clients" }}
        title={
          <span className="flex items-center gap-3">
            <Avatar name={displayName} size={36} />
            {displayName}
          </span>
        }
        subtitle={
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <StatusBadge status={client.status} map={CLIENT_STATUS_TONE} />
            {client.company ? <span>{client.name}</span> : null}
            <span className="text-[var(--text-faint)]">
              Client since {fmtDate(client.createdAt as Date)}
            </span>
          </span>
        }
        actions={
          <>
            <button
              className="btn btn-ghost"
              onClick={() =>
                app.openEntity("communication", { defaults: { clientId: client.id } })
              }
            >
              <Plus size={14} /> Log interaction
            </button>
            <button
              className="btn btn-subtle"
              onClick={() => app.openEntity("project", { defaults: { clientId: client.id } })}
            >
              <Plus size={14} /> Project
            </button>
            <button
              className="btn btn-primary"
              onClick={() => app.openEntity("client", { record: client })}
            >
              Edit client
            </button>
          </>
        }
      />

      <div className="mb-5 grid grid-cols-2 gap-2.5 lg:grid-cols-5">
        <StatTile label="Lifetime value" value={money(stats.lifetimeValue)} tone="green" />
        <StatTile
          label="Outstanding"
          value={money(stats.outstanding)}
          tone={stats.outstanding > 0 ? "amber" : "gray"}
        />
        <StatTile label="Total billed" value={money(stats.billed)} />
        <StatTile
          label="Projects"
          value={String(stats.projectCount)}
          sub={`${stats.activeProjects} active`}
          tone="violet"
        />
        <StatTile label="Hours worked" value={fmtHours(stats.hours, 1)} tone="cyan" />
      </div>

      <div className="grid gap-5 lg:grid-cols-[300px_1fr]">
        {/* ------------------------------ contact card ------------------------------ */}
        <aside className="space-y-4">
          <Card>
            <h3 className="section-title mb-3">Contact</h3>
            <div className="space-y-2.5 text-sm">
              {client.email ? (
                <a
                  href={`mailto:${client.email}`}
                  className="flex items-center gap-2.5 text-[var(--text)] hover:text-[var(--accent-text)]"
                >
                  <Mail size={14} className="shrink-0 text-[var(--text-faint)]" />
                  <span className="truncate">{String(client.email)}</span>
                </a>
              ) : null}
              {client.phone ? (
                <a
                  href={`tel:${client.phone}`}
                  className="flex items-center gap-2.5 text-[var(--text)] hover:text-[var(--accent-text)]"
                >
                  <Phone size={14} className="shrink-0 text-[var(--text-faint)]" />
                  {String(client.phone)}
                </a>
              ) : null}
              {client.website ? (
                <a
                  href={String(client.website)}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-2.5 text-[var(--text)] hover:text-[var(--accent-text)]"
                >
                  <Globe size={14} className="shrink-0 text-[var(--text-faint)]" />
                  <span className="truncate">
                    {String(client.website).replace(/^https?:\/\//, "")}
                  </span>
                </a>
              ) : null}
              {client.company ? (
                <div className="flex items-center gap-2.5">
                  <Building2 size={14} className="shrink-0 text-[var(--text-faint)]" />
                  {String(client.company)}
                </div>
              ) : null}
              {client.address ? (
                <div className="flex items-start gap-2.5">
                  <MapPin size={14} className="mt-0.5 shrink-0 text-[var(--text-faint)]" />
                  <span className="whitespace-pre-line text-[var(--text-muted)]">
                    {String(client.address)}
                  </span>
                </div>
              ) : null}
              <div className="flex items-center justify-between border-t border-[var(--border)] pt-2.5 text-xs text-[var(--text-muted)]">
                <span>Prefers</span>
                <span className="text-[var(--text)]">
                  {String(client.preferredContact)}
                </span>
              </div>
              {client.nextFollowUp ? (
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[var(--text-muted)]">Next follow-up</span>
                  <Badge
                    tone={
                      new Date(client.nextFollowUp as Date).getTime() < Date.now()
                        ? "red"
                        : "cyan"
                    }
                  >
                    {fmtDate(client.nextFollowUp as Date)}
                  </Badge>
                </div>
              ) : null}
              {stats.lastInteraction ? (
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[var(--text-muted)]">Last interaction</span>
                  <span>{fmtDate(stats.lastInteraction)}</span>
                </div>
              ) : null}
            </div>

            {tags.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1 border-t border-[var(--border)] pt-3">
                {tags.map((tag) => (
                  <span key={tag} className="chip">
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </Card>

          {client.notes ? (
            <Card>
              <h3 className="section-title mb-2">Notes</h3>
              <p className="whitespace-pre-line text-sm text-[var(--text-muted)]">
                {String(client.notes)}
              </p>
            </Card>
          ) : null}

          {recurring.length > 0 && (
            <Card>
              <h3 className="section-title mb-2">Recurring</h3>
              {recurring.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between border-b border-[var(--border)] py-2 text-sm last:border-0"
                >
                  <span className="min-w-0 truncate">{String(item.name)}</span>
                  <span className="tnum shrink-0 text-[var(--text-muted)]">
                    {money(Number(item.amount))}/{String(item.frequency).toLowerCase()}
                  </span>
                </div>
              ))}
            </Card>
          )}
        </aside>

        {/* --------------------------------- tabs --------------------------------- */}
        <div className="min-w-0">
          <Tabs
            tabs={[
              {
                id: "projects",
                label: "Projects",
                count: projects.length,
                content: projects.length ? (
                  <div className="space-y-2.5">
                    {projects.map(({ project, stats: s }) => (
                      <Link
                        key={project.id}
                        href={`/projects/${project.id}`}
                        className="card card-hover block p-3.5"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate font-medium">{project.name}</p>
                            <div className="mt-1 flex flex-wrap items-center gap-1.5">
                              <StatusBadge
                                status={project.status}
                                map={PROJECT_STATUS_TONE}
                              />
                              <Badge tone={PRIORITY_TONE[String(project.priority)]}>
                                {String(project.priority)}
                              </Badge>
                              {project.targetDate ? (
                                <span className="text-xs text-[var(--text-faint)]">
                                  {dueLabel(project.targetDate as Date)}
                                </span>
                              ) : null}
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="tnum text-sm font-semibold">
                              {money(s.contractValue)}
                            </p>
                            <p className="text-xs text-[var(--text-faint)]">
                              {money(s.collected)} paid
                            </p>
                          </div>
                        </div>
                        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                          <MiniStat label="Progress" value={`${s.progress}%`} />
                          <MiniStat
                            label="Hours"
                            value={`${s.hoursWorked} / ${s.estimatedHours || "—"}`}
                            tone={s.overEstimate ? "amber" : undefined}
                          />
                          <MiniStat label="Outstanding" value={money(s.outstanding)} />
                          <MiniStat
                            label="Eff. rate"
                            value={s.effectiveRate ? `${money(s.effectiveRate)}/h` : "—"}
                          />
                        </div>
                        <div className="mt-2.5">
                          <Progress value={s.progress} />
                        </div>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <Card>
                    <EmptyState
                      title="No projects yet"
                      action={
                        <button
                          className="btn btn-primary"
                          onClick={() =>
                            app.openEntity("project", { defaults: { clientId: client.id } })
                          }
                        >
                          <Plus size={14} /> New project
                        </button>
                      }
                    />
                  </Card>
                ),
              },
              {
                id: "invoices",
                label: "Invoices",
                count: invoices.length,
                content: (
                  <SimpleTable
                    empty="No invoices yet"
                    head={["Invoice", "Issued", "Due", "Total", "Paid", "Balance", "Status"]}
                    rows={invoices.map((inv) => [
                      <Link
                        key="n"
                        href={`/invoices/${inv.id}`}
                        className="link font-medium"
                      >
                        {inv.number}
                      </Link>,
                      fmtDate(inv.issueDate as Date),
                      inv.dueDate ? dueLabel(inv.dueDate as Date) : "—",
                      money(Number(inv.total)),
                      money(Number(inv.paid)),
                      Number(inv.balance) > 0 ? (
                        <span key="b" className="text-[var(--amber)]">
                          {money(Number(inv.balance))}
                        </span>
                      ) : (
                        "—"
                      ),
                      <StatusBadge
                        key="s"
                        status={String(inv.status)}
                        map={INVOICE_STATUS_TONE}
                      />,
                    ])}
                    action={
                      <button
                        className="btn btn-subtle btn-sm"
                        onClick={() =>
                          app.openEntity("invoice", { defaults: { clientId: client.id } })
                        }
                      >
                        <Receipt size={13} /> New invoice
                      </button>
                    }
                  />
                ),
              },
              {
                id: "quotes",
                label: "Quotes",
                count: quotes.length,
                content: (
                  <SimpleTable
                    empty="No quotes yet"
                    head={["Quote", "Title", "Issued", "Expires", "Total", "Status"]}
                    rows={quotes.map((q) => [
                      <Link key="n" href={`/quotes/${q.id}`} className="link font-medium">
                        {q.number}
                      </Link>,
                      String(q.title ?? "—"),
                      fmtDate(q.issueDate as Date),
                      q.expiryDate ? fmtDate(q.expiryDate as Date) : "—",
                      money(Number(q.total)),
                      <StatusBadge
                        key="s"
                        status={String(q.status)}
                        map={QUOTE_STATUS_TONE}
                      />,
                    ])}
                  />
                ),
              },
              {
                id: "payments",
                label: "Payments",
                count: payments.length,
                content: (
                  <SimpleTable
                    empty="No payments recorded"
                    head={["Date", "Amount", "Method", "Invoice", "Reference"]}
                    onRowClick={(index) =>
                      app.openEntity("payment", { record: payments[index] })
                    }
                    rows={payments.map((p) => [
                      fmtDate(p.date as Date),
                      <span key="a" className="tnum font-medium text-[var(--green)]">
                        {money(Number(p.amount))}
                      </span>,
                      String(p.method),
                      String(p.invoiceNumber ?? "—"),
                      String(p.reference ?? "—"),
                    ])}
                    action={
                      <button
                        className="btn btn-subtle btn-sm"
                        onClick={() =>
                          app.openEntity("payment", { defaults: { clientId: client.id } })
                        }
                      >
                        <Plus size={13} /> Record payment
                      </button>
                    }
                  />
                ),
              },
              {
                id: "time",
                label: "Time",
                count: timeEntries.length,
                content: (
                  <SimpleTable
                    empty="No time tracked for this client"
                    caption={`${duration(totalMinutes)} tracked across ${timeEntries.length} entries`}
                    head={["Date", "Project", "Task", "Description", "Duration", "Billable"]}
                    rows={timeEntries.map((t) => [
                      fmtDate(t.date as Date, "MMM d, yy"),
                      String(t.projectName ?? "—"),
                      String(t.taskName ?? "—"),
                      String(t.description ?? "—"),
                      <span key="d" className="tnum">
                        {duration(Number(t.minutes))}
                      </span>,
                      t.billable ? (
                        <Badge key="b" tone="green">
                          Billable
                        </Badge>
                      ) : (
                        <Badge key="b" tone="gray">
                          Internal
                        </Badge>
                      ),
                    ])}
                  />
                ),
              },
              {
                id: "expenses",
                label: "Expenses",
                count: expenses.length,
                content: (
                  <SimpleTable
                    empty="No expenses for this client"
                    head={["Date", "Description", "Category", "Amount", "Rebillable"]}
                    onRowClick={(index) =>
                      app.openEntity("expense", { record: expenses[index] })
                    }
                    rows={expenses.map((e) => [
                      fmtDate(e.date as Date),
                      String(e.description),
                      String(e.category),
                      money(Number(e.amount) + Number(e.tax)),
                      e.billable ? "Yes" : "No",
                    ])}
                  />
                ),
              },
              {
                id: "communications",
                label: "History",
                count: communications.length,
                content: communications.length ? (
                  <div className="space-y-2">
                    {communications.map((c) => (
                      <button
                        key={c.id}
                        onClick={() => app.openEntity("communication", { record: c })}
                        className="card card-hover flex w-full gap-3 p-3 text-left"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge tone="cyan">{String(c.type)}</Badge>
                            <span className="text-xs text-[var(--text-faint)]">
                              {String(c.direction)} · {fmtDate(c.date as Date)}
                            </span>
                            {c.followUpDate && !c.followUpDone ? (
                              <Badge tone="amber">
                                Follow up {dueLabel(c.followUpDate as Date)}
                              </Badge>
                            ) : null}
                          </div>
                          <p className="mt-1 text-sm">{String(c.summary)}</p>
                          {c.notes ? (
                            <p className="mt-1 whitespace-pre-line text-xs text-[var(--text-muted)]">
                              {String(c.notes)}
                            </p>
                          ) : null}
                        </div>
                      </button>
                    ))}
                  </div>
                ) : (
                  <Card>
                    <EmptyState
                      title="No interactions logged"
                      hint="Log calls, emails and meetings to build a history for this client."
                      action={
                        <button
                          className="btn btn-primary"
                          onClick={() =>
                            app.openEntity("communication", {
                              defaults: { clientId: client.id },
                            })
                          }
                        >
                          <Plus size={14} /> Log interaction
                        </button>
                      }
                    />
                  </Card>
                ),
              },
              {
                id: "documents",
                label: "Documents",
                count: documents.length,
                content: (
                  <SimpleTable
                    empty="No documents"
                    head={["Name", "Category", "Added", ""]}
                    onRowClick={(index) =>
                      app.openEntity("document", { record: documents[index] })
                    }
                    rows={documents.map((d) => [
                      String(d.name),
                      String(d.category),
                      fmtDate(d.createdAt as Date),
                      d.fileUrl ? (
                        <a
                          key="l"
                          href={String(d.fileUrl)}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[var(--accent-text)] hover:underline"
                          onClick={(e) => e.stopPropagation()}
                        >
                          Open
                        </a>
                      ) : (
                        "—"
                      ),
                    ])}
                    action={
                      <button
                        className="btn btn-subtle btn-sm"
                        onClick={() =>
                          app.openEntity("document", { defaults: { clientId: client.id } })
                        }
                      >
                        <Plus size={13} /> Add document
                      </button>
                    }
                  />
                ),
              },
            ]}
          />
        </div>
      </div>
    </div>
  );
}

function MiniStat({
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
      <p className="text-[0.65rem] uppercase tracking-wide text-[var(--text-faint)]">
        {label}
      </p>
      <p
        className={`tnum text-sm font-medium ${
          tone === "amber" ? "text-[var(--amber)]" : ""
        }`}
      >
        {value}
      </p>
    </div>
  );
}

export function SimpleTable({
  head,
  rows,
  empty,
  caption,
  action,
  onRowClick,
}: {
  head: string[];
  rows: React.ReactNode[][];
  empty: string;
  caption?: string;
  action?: React.ReactNode;
  onRowClick?: (index: number) => void;
}) {
  if (!rows.length) {
    return (
      <Card>
        <EmptyState title={empty} action={action} />
      </Card>
    );
  }
  return (
    <Card padded={false}>
      {(caption || action) && (
        <div className="flex items-center justify-between gap-3 border-b border-[var(--border)] px-3.5 py-2.5">
          <span className="text-xs text-[var(--text-muted)]">{caption}</span>
          {action}
        </div>
      )}
      <div className="table-wrap">
        <table className="data">
          <thead>
            <tr>
              {head.map((h, i) => (
                <th key={h} className={i >= 3 && i === head.length - 1 ? "" : undefined}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr
                key={index}
                onClick={onRowClick ? () => onRowClick(index) : undefined}
                className={onRowClick ? "cursor-pointer" : undefined}
              >
                {row.map((cell, cellIndex) => (
                  <td key={cellIndex}>{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
