"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  Circle,
  ExternalLink,
  FileText,
  Github,
  Globe,
  Plus,
  Receipt,
} from "lucide-react";
import {
  CHANGE_REQUEST_TONE,
  INVOICE_STATUS_TONE,
  PRIORITY_TONE,
  PROJECT_STATUS_TONE,
  REQUIREMENT_CATEGORIES,
  REQUIREMENT_TONE,
  TASK_STATUS_TONE,
} from "@/lib/constants";
import {
  duration,
  dueLabel,
  fmtDate,
  hours as fmtHours,
  money,
  splitTags,
} from "@/lib/format";
import type { ProjectStats } from "@/lib/calc";
import {
  addRequirement,
  invoiceFromProject,
  patchEntity,
  toggleRequirement,
} from "@/lib/actions";
import {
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
import { StartTimerButton } from "@/components/timer-widget";
import { TaskBoard } from "@/app/tasks/task-board";
import { SimpleTable } from "@/app/clients/[id]/client-detail";

type Row = Record<string, unknown>;

export function ProjectDetail({
  project,
  stats,
  requirements,
  tasks,
  timeEntries,
  invoices,
  payments,
  expenses,
  changeRequests,
  documents,
  quotes,
}: {
  project: Row & { id: string; name: string; status: string; clientId: string };
  stats: ProjectStats;
  requirements: (Row & { id: string; category: string; title: string; done: boolean })[];
  tasks: (Row & { id: string; name: string; status: string; order: number })[];
  timeEntries: (Row & { id: string })[];
  invoices: (Row & { id: string; number: string })[];
  payments: (Row & { id: string })[];
  expenses: (Row & { id: string })[];
  changeRequests: (Row & { id: string })[];
  documents: (Row & { id: string })[];
  quotes: { id: string; number: string; status: string }[];
}) {
  const app = useApp();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [invoiceError, setInvoiceError] = useState<string | null>(null);

  const uninvoicedMinutes = timeEntries
    .filter((t) => t.billable && !t.invoiced)
    .reduce((s, t) => s + Number(t.minutes ?? 0), 0);

  function generateInvoice(mode: "time" | "balance") {
    setInvoiceError(null);
    startTransition(async () => {
      const result = await invoiceFromProject(project.id, mode);
      if (!result.ok) {
        setInvoiceError(result.error ?? "Could not create the invoice");
        return;
      }
      router.push(`/invoices/${result.id}`);
    });
  }

  const links = [
    { url: project.repoUrl, label: "Repository", icon: Github },
    { url: project.productionUrl, label: "Production", icon: Globe },
    { url: project.stagingUrl, label: "Staging", icon: ExternalLink },
    { url: project.projectUrl, label: "Project link", icon: ExternalLink },
  ].filter((l) => l.url);

  return (
    <div>
      <PageHeader
        back={{ href: "/projects", label: "All projects" }}
        title={project.name}
        subtitle={
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <Link href={`/clients/${project.clientId}`} className="hover:underline">
              {String(project.clientName)}
            </Link>
            <StatusBadge status={project.status} map={PROJECT_STATUS_TONE} />
            <Badge tone={PRIORITY_TONE[String(project.priority)]}>
              {String(project.priority)}
            </Badge>
            {project.targetDate ? (
              <span
                className={stats.isOverdue ? "text-[var(--red)]" : "text-[var(--text-faint)]"}
              >
                Due {fmtDate(project.targetDate as Date)} · {dueLabel(project.targetDate as Date)}
              </span>
            ) : null}
          </span>
        }
        actions={
          <>
            <StartTimerButton projectId={project.id} className="btn btn-ghost" />
            <button
              className="btn btn-ghost"
              onClick={() =>
                app.openEntity("task", {
                  defaults: { projectId: project.id, clientId: project.clientId },
                })
              }
            >
              <Plus size={14} /> Task
            </button>
            <button
              className="btn btn-subtle"
              disabled={pending}
              onClick={() => generateInvoice(uninvoicedMinutes > 0 ? "time" : "balance")}
            >
              <Receipt size={14} />
              {uninvoicedMinutes > 0
                ? `Invoice ${duration(uninvoicedMinutes)}`
                : "Invoice balance"}
            </button>
            <button
              className="btn btn-primary"
              onClick={() => app.openEntity("project", { record: project })}
            >
              Edit
            </button>
          </>
        }
      />

      {invoiceError && (
        <p className="mb-4 rounded-lg bg-[var(--red-soft)] px-3 py-2 text-xs text-[var(--red)]">
          {invoiceError}
        </p>
      )}

      {/* ------------------------------- headline numbers ------------------------------- */}
      <div className="mb-5 grid gap-3 lg:grid-cols-3">
        <Card>
          <div className="mb-2 flex items-baseline justify-between">
            <h3 className="section-title">Hours</h3>
            {stats.overEstimate && (
              <span className="flex items-center gap-1 text-xs text-[var(--amber)]">
                <AlertTriangle size={12} /> Over estimate
              </span>
            )}
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            <Metric label="Estimated" value={fmtHours(stats.estimatedHours, 0)} />
            <Metric
              label="Worked"
              value={fmtHours(stats.hoursWorked, 1)}
              tone={stats.overEstimate ? "amber" : "cyan"}
            />
            <Metric
              label="Remaining"
              value={
                stats.overEstimate
                  ? `+${fmtHours(Math.abs(stats.hoursVariance), 1)}`
                  : fmtHours(stats.hoursRemaining, 1)
              }
              tone={stats.overEstimate ? "red" : undefined}
            />
          </div>
          <div className="mt-3">
            <Progress
              value={
                stats.estimatedHours
                  ? (stats.hoursWorked / stats.estimatedHours) * 100
                  : 0
              }
              tone={stats.overEstimate ? "red" : "accent"}
            />
            <p className="mt-1.5 text-xs text-[var(--text-faint)]">
              {stats.billableHours}h billable · {stats.nonBillableHours}h internal
            </p>
          </div>
        </Card>

        <Card>
          <h3 className="section-title mb-2">Money</h3>
          <div className="grid grid-cols-3 gap-2 text-center">
            <Metric label="Project price" value={money(stats.contractValue, { cents: false })} />
            <Metric
              label="Paid"
              value={money(stats.collected, { cents: false })}
              tone="green"
            />
            <Metric
              label="Outstanding"
              value={money(stats.outstanding, { cents: false })}
              tone={stats.outstanding > 0 ? "amber" : undefined}
            />
          </div>
          <div className="mt-3">
            <Progress
              value={
                stats.contractValue
                  ? (stats.collected / stats.contractValue) * 100
                  : 0
              }
              tone="green"
            />
            <p className="mt-1.5 text-xs text-[var(--text-faint)]">
              {money(stats.billed)} invoiced · {money(stats.unbilled)} not yet invoiced
            </p>
          </div>
        </Card>

        <Card>
          <h3 className="section-title mb-2">Profitability</h3>
          <div className="grid grid-cols-3 gap-2 text-center">
            <Metric
              label="Profit"
              value={money(stats.profit, { cents: false })}
              tone={stats.profit >= 0 ? "green" : "red"}
            />
            <Metric
              label="Margin"
              value={stats.revenue > 0 ? `${stats.margin}%` : "—"}
              tone={stats.margin >= 50 ? "green" : stats.margin >= 25 ? "amber" : "red"}
            />
            <Metric
              label={
                ["Completed", "Cancelled"].includes(project.status)
                  ? "Eff. rate"
                  : "Projected rate"
              }
              value={
                stats.comparableRate
                  ? `${money(stats.comparableRate, { cents: false })}/h`
                  : "—"
              }
              tone={
                stats.targetRate && stats.comparableRate < stats.targetRate * 0.8
                  ? "red"
                  : "cyan"
              }
            />
          </div>
          <p className="mt-3 text-xs text-[var(--text-faint)]">
            {money(stats.expenses)} expenses ·{" "}
            {stats.targetRate
              ? `target ${money(stats.targetRate, { cents: false })}/h`
              : "no target rate"}
            {stats.comparableRate > 0 &&
              stats.targetRate > 0 &&
              stats.comparableRate < stats.targetRate * 0.8 && (
                <span className="text-[var(--red)]">
                  {" "}
                  — you are earning below the rate you quoted
                </span>
              )}
          </p>
        </Card>
      </div>

      {/* ------------------------------------ tabs ------------------------------------ */}
      <Tabs
        tabs={[
          {
            id: "overview",
            label: "Overview",
            content: (
              <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
                <div className="min-w-0 space-y-4">
                  <Card>
                    <h3 className="section-title mb-2">Description</h3>
                    <p className="whitespace-pre-line text-sm text-[var(--text-muted)]">
                      {String(project.description || "No description yet.")}
                    </p>
                    {project.notes ? (
                      <>
                        <h3 className="section-title mb-2 mt-4">Notes</h3>
                        <p className="whitespace-pre-line text-sm text-[var(--text-muted)]">
                          {String(project.notes)}
                        </p>
                      </>
                    ) : null}
                  </Card>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <Card>
                      <h3 className="section-title mb-2">Recent time</h3>
                      {timeEntries.slice(0, 6).map((entry) => (
                        <div
                          key={entry.id}
                          className="flex items-center justify-between gap-2 border-b border-[var(--border)] py-1.5 text-sm last:border-0"
                        >
                          <span className="min-w-0 truncate text-[var(--text-muted)]">
                            {String(entry.description || "Untitled")}
                          </span>
                          <span className="tnum shrink-0">
                            {duration(Number(entry.minutes))}
                          </span>
                        </div>
                      ))}
                      {timeEntries.length === 0 && (
                        <p className="py-2 text-sm text-[var(--text-faint)]">
                          No time tracked yet.
                        </p>
                      )}
                    </Card>

                    <Card>
                      <h3 className="section-title mb-2">Open tasks</h3>
                      {tasks
                        .filter((t) => t.status !== "Done")
                        .slice(0, 6)
                        .map((task) => (
                          <button
                            key={task.id}
                            onClick={() => app.openEntity("task", { record: task })}
                            className="flex w-full items-center justify-between gap-2 border-b border-[var(--border)] py-1.5 text-left text-sm last:border-0"
                          >
                            <span className="min-w-0 truncate">{task.name}</span>
                            <StatusBadge
                              status={task.status}
                              map={TASK_STATUS_TONE}
                            />
                          </button>
                        ))}
                      {tasks.filter((t) => t.status !== "Done").length === 0 && (
                        <p className="py-2 text-sm text-[var(--text-faint)]">
                          Nothing open. Nice.
                        </p>
                      )}
                    </Card>
                  </div>
                </div>

                <aside className="space-y-4">
                  <Card>
                    <h3 className="section-title mb-2">Details</h3>
                    <Detail label="Client" value={String(project.clientName)} />
                    <Detail label="Service" value={String(project.serviceName ?? "—")} />
                    <Detail label="Billing" value={String(project.billingType)} />
                    <Detail
                      label={
                        project.billingType === "Hourly" ? "Hourly rate" : "Fixed price"
                      }
                      value={
                        project.billingType === "Hourly"
                          ? `${money(Number(project.hourlyRate ?? 0))}/h`
                          : money(Number(project.fixedPrice ?? 0))
                      }
                    />
                    <Detail
                      label="Started"
                      value={project.startDate ? fmtDate(project.startDate as Date) : "—"}
                    />
                    <Detail
                      label="Target"
                      value={project.targetDate ? fmtDate(project.targetDate as Date) : "—"}
                    />
                    <Detail
                      label="Completed"
                      value={
                        project.completedDate ? fmtDate(project.completedDate as Date) : "—"
                      }
                    />
                    {stats.approvedChangeValue > 0 && (
                      <Detail
                        label="Approved changes"
                        value={`+${money(stats.approvedChangeValue)} · +${stats.approvedChangeHours}h`}
                      />
                    )}
                  </Card>

                  {splitTags(project.technologies as string).length > 0 && (
                    <Card>
                      <h3 className="section-title mb-2">Stack</h3>
                      <div className="flex flex-wrap gap-1">
                        {splitTags(project.technologies as string).map((tech) => (
                          <span key={tech} className="chip">
                            {tech}
                          </span>
                        ))}
                      </div>
                    </Card>
                  )}

                  {links.length > 0 && (
                    <Card>
                      <h3 className="section-title mb-2">Links</h3>
                      <div className="space-y-1.5">
                        {links.map((link) => {
                          const Icon = link.icon;
                          return (
                            <a
                              key={link.label}
                              href={String(link.url)}
                              target="_blank"
                              rel="noreferrer"
                              className="flex items-center gap-2 text-sm text-[var(--text-muted)] hover:text-[var(--accent-text)]"
                            >
                              <Icon size={14} />
                              {link.label}
                            </a>
                          );
                        })}
                      </div>
                    </Card>
                  )}

                  {quotes.length > 0 && (
                    <Card>
                      <h3 className="section-title mb-2">Quotes</h3>
                      {quotes.map((quote) => (
                        <Link
                          key={quote.id}
                          href={`/quotes/${quote.id}`}
                          className="flex items-center justify-between py-1 text-sm hover:text-[var(--accent-text)]"
                        >
                          <span className="flex items-center gap-1.5">
                            <FileText size={13} /> {quote.number}
                          </span>
                          <span className="text-xs text-[var(--text-faint)]">
                            {quote.status}
                          </span>
                        </Link>
                      ))}
                    </Card>
                  )}
                </aside>
              </div>
            ),
          },
          {
            id: "requirements",
            label: "Requirements",
            count: requirements.length,
            content: (
              <RequirementsTab projectId={project.id} requirements={requirements} />
            ),
          },
          {
            id: "tasks",
            label: "Tasks",
            count: tasks.filter((t) => t.status !== "Done").length,
            content: (
              <TaskBoard
                tasks={tasks.map((t) => ({
                  id: t.id,
                  name: t.name,
                  status: t.status,
                  order: Number(t.order),
                  priority: String(t.priority),
                  dueDate: (t.dueDate as Date | null) ?? null,
                  estimatedHours: Number(t.estimatedHours ?? 0),
                  projectId: project.id,
                  projectName: project.name as string,
                  description: (t.description as string | null) ?? null,
                  notes: (t.notes as string | null) ?? null,
                  clientId: project.clientId,
                }))}
                defaults={{ projectId: project.id, clientId: project.clientId }}
                showProject={false}
              />
            ),
          },
          {
            id: "time",
            label: "Time",
            count: timeEntries.length,
            content: (
              <SimpleTable
                empty="No time tracked yet"
                caption={`${duration(
                  timeEntries.reduce((s, t) => s + Number(t.minutes ?? 0), 0),
                )} total · ${duration(uninvoicedMinutes)} billable and not yet invoiced`}
                action={<StartTimerButton projectId={project.id} className="btn btn-subtle btn-sm" />}
                head={["Date", "Task", "Description", "Duration", "Billable", "Invoiced"]}
                onRowClick={(index) =>
                  app.openEntity("timeEntry", { record: timeEntries[index] })
                }
                rows={timeEntries.map((entry) => [
                  fmtDate(entry.date as Date, "MMM d, yy"),
                  String(entry.taskName ?? "—"),
                  String(entry.description ?? "—"),
                  <span key="d" className="tnum">
                    {duration(Number(entry.minutes))}
                  </span>,
                  entry.billable ? (
                    <Badge key="b" tone="green">
                      Billable
                    </Badge>
                  ) : (
                    <Badge key="b" tone="gray">
                      Internal
                    </Badge>
                  ),
                  entry.invoiced ? "Yes" : "—",
                ])}
              />
            ),
          },
          {
            id: "money",
            label: "Invoices & money",
            count: invoices.length,
            content: (
              <div className="space-y-4">
                <SimpleTable
                  empty="No invoices for this project"
                  caption="Invoices"
                  action={
                    <div className="flex gap-2">
                      <button
                        className="btn btn-ghost btn-sm"
                        disabled={pending}
                        onClick={() => generateInvoice("time")}
                      >
                        From tracked time
                      </button>
                      <button
                        className="btn btn-subtle btn-sm"
                        disabled={pending}
                        onClick={() => generateInvoice("balance")}
                      >
                        For remaining balance
                      </button>
                    </div>
                  }
                  head={["Invoice", "Issued", "Due", "Total", "Paid", "Balance", "Status"]}
                  rows={invoices.map((invoice) => [
                    <Link
                      key="n"
                      href={`/invoices/${invoice.id}`}
                      className="link font-medium"
                    >
                      {invoice.number}
                    </Link>,
                    fmtDate(invoice.issueDate as Date),
                    invoice.dueDate ? dueLabel(invoice.dueDate as Date) : "—",
                    money(Number(invoice.total)),
                    money(Number(invoice.paid)),
                    Number(invoice.balance) > 0 ? (
                      <span key="b" className="text-[var(--amber)]">
                        {money(Number(invoice.balance))}
                      </span>
                    ) : (
                      "—"
                    ),
                    <StatusBadge
                      key="s"
                      status={String(invoice.status)}
                      map={INVOICE_STATUS_TONE}
                    />,
                  ])}
                />

                <SimpleTable
                  empty="No payments recorded"
                  caption="Payments"
                  action={
                    <button
                      className="btn btn-subtle btn-sm"
                      onClick={() =>
                        app.openEntity("payment", {
                          defaults: {
                            projectId: project.id,
                            clientId: project.clientId,
                          },
                        })
                      }
                    >
                      <Plus size={13} /> Record payment
                    </button>
                  }
                  head={["Date", "Amount", "Method", "Invoice", "Reference"]}
                  onRowClick={(index) =>
                    app.openEntity("payment", { record: payments[index] })
                  }
                  rows={payments.map((payment) => [
                    fmtDate(payment.date as Date),
                    <span key="a" className="tnum text-[var(--green)]">
                      {money(Number(payment.amount))}
                    </span>,
                    String(payment.method),
                    String(payment.invoiceNumber ?? "—"),
                    String(payment.reference ?? "—"),
                  ])}
                />

                <SimpleTable
                  empty="No expenses on this project"
                  caption={`Expenses · ${money(stats.expenses)} total`}
                  action={
                    <button
                      className="btn btn-subtle btn-sm"
                      onClick={() =>
                        app.openEntity("expense", {
                          defaults: {
                            projectId: project.id,
                            clientId: project.clientId,
                          },
                        })
                      }
                    >
                      <Plus size={13} /> Add expense
                    </button>
                  }
                  head={["Date", "Description", "Category", "Amount", "Rebillable"]}
                  onRowClick={(index) =>
                    app.openEntity("expense", { record: expenses[index] })
                  }
                  rows={expenses.map((expense) => [
                    fmtDate(expense.date as Date),
                    String(expense.description),
                    String(expense.category),
                    money(Number(expense.amount) + Number(expense.tax)),
                    expense.billable ? "Yes" : "—",
                  ])}
                />
              </div>
            ),
          },
          {
            id: "changes",
            label: "Change requests",
            count: changeRequests.length,
            content: (
              <ChangeRequestsTab
                projectId={project.id}
                changeRequests={changeRequests}
                stats={stats}
              />
            ),
          },
          {
            id: "documents",
            label: "Documents",
            count: documents.length,
            content: (
              <SimpleTable
                empty="No documents on this project"
                head={["Name", "Category", "Added", ""]}
                onRowClick={(index) =>
                  app.openEntity("document", { record: documents[index] })
                }
                action={
                  <button
                    className="btn btn-subtle btn-sm"
                    onClick={() =>
                      app.openEntity("document", {
                        defaults: { projectId: project.id, clientId: project.clientId },
                      })
                    }
                  >
                    <Plus size={13} /> Add document
                  </button>
                }
                rows={documents.map((doc) => [
                  String(doc.name),
                  String(doc.category),
                  fmtDate(doc.createdAt as Date),
                  doc.fileUrl ? (
                    <a
                      key="l"
                      href={String(doc.fileUrl)}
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
              />
            ),
          },
        ]}
      />
    </div>
  );
}

// ---------------------------------------------------------------------------

function Metric({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: "green" | "amber" | "red" | "cyan";
}) {
  const colors = {
    green: "var(--green)",
    amber: "var(--amber)",
    red: "var(--red)",
    cyan: "var(--cyan)",
  };
  return (
    <div>
      <p className="text-[0.65rem] uppercase tracking-wide text-[var(--text-faint)]">
        {label}
      </p>
      <p
        className="tnum mt-0.5 text-lg font-semibold"
        style={{ color: tone ? colors[tone] : undefined }}
      >
        {value}
      </p>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-[var(--border)] py-1.5 text-sm last:border-0">
      <span className="text-xs text-[var(--text-faint)]">{label}</span>
      <span className="min-w-0 truncate text-right">{value}</span>
    </div>
  );
}

function RequirementsTab({
  projectId,
  requirements,
}: {
  projectId: string;
  requirements: (Row & { id: string; category: string; title: string; done: boolean })[];
}) {
  const router = useRouter();
  const app = useApp();
  const [draft, setDraft] = useState("");
  const [category, setCategory] = useState<string>("Feature");
  const [pending, startTransition] = useTransition();

  const grouped = useMemo(() => {
    const map = new Map<string, typeof requirements>();
    for (const category of REQUIREMENT_CATEGORIES) map.set(category, []);
    for (const requirement of requirements) {
      if (!map.has(requirement.category)) map.set(requirement.category, []);
      map.get(requirement.category)!.push(requirement);
    }
    return [...map.entries()].filter(([, items]) => items.length > 0);
  }, [requirements]);

  const deliverable = requirements.filter((r) => r.category !== "Out of Scope");
  const done = deliverable.filter((r) => r.done).length;

  function add() {
    if (!draft.trim()) return;
    startTransition(async () => {
      await addRequirement(projectId, draft.trim(), category);
      setDraft("");
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      <Card>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-medium">What I promised to build</h3>
            <p className="text-xs text-[var(--text-muted)]">
              {done} of {deliverable.length} items delivered
            </p>
          </div>
          <div className="w-40">
            <Progress
              value={deliverable.length ? (done / deliverable.length) * 100 : 0}
              showLabel
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            className="input w-auto"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {REQUIREMENT_CATEGORIES.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
          <input
            className="input min-w-0 flex-1"
            placeholder="Add a goal, feature, deliverable or out-of-scope item…"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && add()}
          />
          <button className="btn btn-primary" onClick={add} disabled={pending || !draft.trim()}>
            <Plus size={14} /> Add
          </button>
        </div>
      </Card>

      {grouped.length === 0 ? (
        <Card>
          <EmptyState
            title="No requirements captured yet"
            hint="Write down exactly what you agreed to build — it is the best defence against scope creep."
          />
        </Card>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {grouped.map(([category, items]) => (
            <Card key={category} padded={false}>
              <div className="border-b border-[var(--border)] px-3.5 py-2.5">
                <Badge tone={REQUIREMENT_TONE[category] ?? "gray"}>{category}</Badge>
              </div>
              {items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-start gap-2.5 border-b border-[var(--border)] px-3.5 py-2.5 last:border-0"
                >
                  <button
                    className="mt-0.5 shrink-0"
                    onClick={() =>
                      startTransition(async () => {
                        await toggleRequirement(item.id, !item.done);
                        router.refresh();
                      })
                    }
                  >
                    {item.done ? (
                      <CheckCircle2 size={15} className="text-[var(--green)]" />
                    ) : (
                      <Circle size={15} className="text-[var(--text-faint)]" />
                    )}
                  </button>
                  <button
                    className="min-w-0 flex-1 text-left"
                    onClick={() =>
                      app.openEntity("projectRequirement", { record: item })
                    }
                  >
                    <p
                      className={`text-sm ${
                        item.done
                          ? "text-[var(--text-faint)] line-through"
                          : "text-[var(--text)]"
                      }`}
                    >
                      {item.title}
                    </p>
                    {item.detail ? (
                      <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                        {String(item.detail)}
                      </p>
                    ) : null}
                  </button>
                </div>
              ))}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function ChangeRequestsTab({
  projectId,
  changeRequests,
  stats,
}: {
  projectId: string;
  changeRequests: (Row & { id: string })[];
  stats: ProjectStats;
}) {
  const app = useApp();
  const router = useRouter();
  const [, startTransition] = useTransition();

  const pendingValue = changeRequests
    .filter((c) => !["Rejected", "Completed"].includes(String(c.status)) && !c.appliedToProject)
    .reduce((s, c) => s + Number(c.additionalCost ?? 0), 0);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <StatTile label="Change requests" value={String(changeRequests.length)} />
        <StatTile
          label="Approved value"
          value={money(stats.approvedChangeValue)}
          tone="green"
          sub="Added to the project"
        />
        <StatTile
          label="Approved hours"
          value={`+${stats.approvedChangeHours}h`}
          tone="cyan"
        />
        <StatTile
          label="Awaiting decision"
          value={money(pendingValue)}
          tone={pendingValue > 0 ? "amber" : "gray"}
        />
      </div>

      <div className="flex justify-end">
        <button
          className="btn btn-primary btn-sm"
          onClick={() => app.openEntity("changeRequest", { defaults: { projectId } })}
        >
          <Plus size={14} /> New change request
        </button>
      </div>

      {changeRequests.length === 0 ? (
        <Card>
          <EmptyState
            title="No change requests"
            hint="When a client asks for something outside the original scope, log it here so the extra hours and cost are recorded."
          />
        </Card>
      ) : (
        <div className="space-y-2.5">
          {changeRequests.map((request) => (
            <Card key={request.id}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-medium">{String(request.title)}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <StatusBadge
                      status={String(request.status)}
                      map={CHANGE_REQUEST_TONE}
                    />
                    <span className="text-xs text-[var(--text-faint)]">
                      Requested {fmtDate(request.requestedDate as Date)}
                    </span>
                    {request.appliedToProject ? (
                      <Badge tone="green">In project budget</Badge>
                    ) : null}
                  </div>
                  {request.description ? (
                    <p className="mt-2 whitespace-pre-line text-sm text-[var(--text-muted)]">
                      {String(request.description)}
                    </p>
                  ) : null}
                </div>
                <div className="flex shrink-0 items-center gap-4">
                  <div className="text-right">
                    <p className="tnum text-sm font-semibold">
                      {money(Number(request.additionalCost))}
                    </p>
                    <p className="text-xs text-[var(--text-faint)]">
                      +{Number(request.additionalHours)}h
                    </p>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={() =>
                        app.openEntity("changeRequest", { record: request })
                      }
                    >
                      Edit
                    </button>
                    {!request.appliedToProject &&
                      !["Rejected"].includes(String(request.status)) && (
                        <button
                          className="btn btn-subtle btn-sm"
                          onClick={() =>
                            startTransition(async () => {
                              await patchEntity("changeRequest", request.id, {
                                status: "Approved",
                                clientApproved: true,
                                appliedToProject: true,
                                additionalCost: request.additionalCost,
                                additionalHours: request.additionalHours,
                              });
                              router.refresh();
                            })
                          }
                        >
                          Approve
                        </button>
                      )}
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
