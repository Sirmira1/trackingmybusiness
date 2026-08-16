"use client";

import { useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  Briefcase,
  CalendarDays,
  CheckCircle2,
  CheckSquare,
  Circle,
  Clock,
  CreditCard,
  Database,
  FileText,
  FolderOpen,
  LayoutDashboard,
  MessageSquare,
  Receipt,
  Repeat,
  Settings as SettingsIcon,
  Tags,
  Target,
  Users,
  Wallet,
} from "lucide-react";
import { Badge, Card, PageHeader, Progress } from "@/components/ui";
import { useApp } from "@/components/context";
import { StartTimerButton } from "@/components/timer-widget";

type SetupProgress = {
  businessDetails: boolean;
  services: number;
  clients: number;
  projects: number;
  timeEntries: number;
  invoices: number;
  payments: number;
  expenses: number;
};

export function GuideView({
  progress,
  currency,
  taxName,
}: {
  progress: SetupProgress;
  currency: string;
  taxName: string;
}) {
  const [tab, setTab] = useState<"start" | "modules" | "workflows" | "numbers">(
    "start",
  );

  return (
    <div>
      <PageHeader
        title="How to use DevBiz"
        subtitle="What each part does, the workflows it was built around, and how the numbers are calculated"
      />

      <div className="mb-5 flex flex-wrap gap-1.5">
        {(
          [
            ["start", "Getting started"],
            ["modules", "What's in the app"],
            ["workflows", "Everyday workflows"],
            ["numbers", "How the numbers work"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`rounded-lg border px-3 py-1.5 text-sm font-medium ${
              tab === id
                ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]"
                : "border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text)]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "start" && (
        <GettingStarted progress={progress} currency={currency} taxName={taxName} />
      )}
      {tab === "modules" && <Modules />}
      {tab === "workflows" && <Workflows />}
      {tab === "numbers" && <Numbers taxName={taxName} />}
    </div>
  );
}

// ---------------------------------------------------------------------------

function GettingStarted({
  progress,
  currency,
  taxName,
}: {
  progress: SetupProgress;
  currency: string;
  taxName: string;
}) {
  const app = useApp();

  const steps = [
    {
      done: progress.businessDetails,
      title: "Add your business details",
      body: `Your name, business name, address, tax number and logo. These appear on every quote and invoice you send. Check the currency (${currency}) and your ${taxName} rate while you're there.`,
      action: (
        <Link href="/settings" className="btn btn-primary btn-sm">
          Open settings
        </Link>
      ),
    },
    {
      done: progress.services > 0,
      title: "Set up your rate card",
      body: "List the services you sell and what you charge. When you create a quote or a project you pick a service and the price fills itself in.",
      action: (
        <Link href="/services" className="btn btn-subtle btn-sm">
          Add services
        </Link>
      ),
    },
    {
      done: progress.clients > 0,
      title: "Add your first client",
      body: "Only a name is required — everything else is optional and editable later. If they haven't hired you yet, add them as a lead instead and convert them when they say yes.",
      action: (
        <button
          className="btn btn-subtle btn-sm"
          onClick={() => app.openEntity("client")}
        >
          New client
        </button>
      ),
    },
    {
      done: progress.projects > 0,
      title: "Create a project",
      body: "Pick the client, choose hourly or fixed pricing, and give it an estimate in hours. The estimate is what every 'am I over budget?' number is measured against.",
      action: (
        <button
          className="btn btn-subtle btn-sm"
          onClick={() => app.openEntity("project")}
        >
          New project
        </button>
      ),
    },
    {
      done: progress.timeEntries > 0,
      title: "Track some time",
      body: "Start a timer while you work, or log it after the fact — the duration box understands 2h 30m, 2.5, 150m and 2:30.",
      action: <StartTimerButton className="btn btn-subtle btn-sm" />,
    },
    {
      done: progress.invoices > 0,
      title: "Send your first invoice",
      body: "From a project, use 'Invoice tracked time' to turn your uninvoiced hours into line items automatically. Then Print / PDF and email it.",
      action: (
        <Link href="/invoices" className="btn btn-subtle btn-sm">
          Invoices
        </Link>
      ),
    },
    {
      done: progress.payments > 0,
      title: "Record a payment when it lands",
      body: "Payments are recorded separately from invoices, and invoice balances update themselves. This is what makes the revenue numbers real.",
      action: (
        <button
          className="btn btn-subtle btn-sm"
          onClick={() => app.openEntity("payment")}
        >
          Record payment
        </button>
      ),
    },
    {
      done: progress.expenses > 0,
      title: "Log your expenses",
      body: "Software, hosting, hardware, contractors. Without expenses your profit numbers are just revenue, and every project will show a 100% margin.",
      action: (
        <button
          className="btn btn-subtle btn-sm"
          onClick={() => app.openEntity("expense")}
        >
          Add expense
        </button>
      ),
    },
  ];

  const done = steps.filter((s) => s.done).length;

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
      <div className="min-w-0 space-y-3">
        <Card>
          <div className="mb-3 flex items-end justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold">Setup checklist</h2>
              <p className="text-xs text-[var(--text-muted)]">
                {done} of {steps.length} done — nothing here is mandatory, but each
                step makes the dashboard more useful.
              </p>
            </div>
            <div className="w-32">
              <Progress value={(done / steps.length) * 100} showLabel />
            </div>
          </div>
        </Card>

        {steps.map((step, index) => (
          <Card key={step.title} className={step.done ? "opacity-70" : ""}>
            <div className="flex items-start gap-3">
              <span className="mt-0.5 shrink-0">
                {step.done ? (
                  <CheckCircle2 size={18} className="text-[var(--green)]" />
                ) : (
                  <Circle size={18} className="text-[var(--text-faint)]" />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">
                  <span className="mr-1.5 text-[var(--text-faint)]">
                    {index + 1}.
                  </span>
                  {step.title}
                </p>
                <p className="mt-1 text-sm text-[var(--text-muted)]">{step.body}</p>
              </div>
              {!step.done && <div className="shrink-0">{step.action}</div>}
            </div>
          </Card>
        ))}
      </div>

      <aside className="space-y-4">
        <Card>
          <h3 className="section-title mb-2">Keyboard shortcuts</h3>
          <Shortcut keys="⌘K / Ctrl+K" label="Global search" />
          <Shortcut keys="/" label="Global search" />
          <Shortcut keys="Shift + C" label="New client" />
          <Shortcut keys="Shift + L" label="New lead" />
          <Shortcut keys="Shift + P" label="New project" />
          <Shortcut keys="Shift + T" label="New task" />
          <Shortcut keys="Shift + I" label="New invoice" />
          <Shortcut keys="Shift + E" label="Add expense" />
          <Shortcut keys="Esc" label="Close any dialog" />
        </Card>

        <Card>
          <h3 className="section-title mb-2">Good habits</h3>
          <ul className="space-y-2 text-sm text-[var(--text-muted)]">
            <li>
              <strong className="text-[var(--text)]">Log time as you go.</strong>{" "}
              Every profitability number depends on it.
            </li>
            <li>
              <strong className="text-[var(--text)]">Estimate every project.</strong>{" "}
              Without an estimate the app can't tell you when you've blown past it.
            </li>
            <li>
              <strong className="text-[var(--text)]">
                Write down what you promised.
              </strong>{" "}
              The Requirements tab on a project is your defence against scope creep.
            </li>
            <li>
              <strong className="text-[var(--text)]">
                Log change requests, don't absorb them.
              </strong>{" "}
              Approved ones raise the project budget automatically.
            </li>
            <li>
              <strong className="text-[var(--text)]">Check the bell.</strong> Overdue
              invoices and forgotten follow-ups surface there.
            </li>
          </ul>
        </Card>

        <Card>
          <h3 className="section-title mb-2">Want to explore first?</h3>
          <p className="text-sm text-[var(--text-muted)]">
            Your database starts empty. If you'd like to see every screen filled with
            a sample business, run{" "}
            <code className="rounded bg-[var(--surface-2)] px-1 py-0.5 text-xs">
              npm run demo:load
            </code>{" "}
            in the project folder, then{" "}
            <code className="rounded bg-[var(--surface-2)] px-1 py-0.5 text-xs">
              npm run demo:clear
            </code>{" "}
            to wipe it before you start entering real work.
          </p>
        </Card>
      </aside>
    </div>
  );
}

function Shortcut({ keys, label }: { keys: string; label: string }) {
  return (
    <div className="flex items-center justify-between border-b border-[var(--border)] py-1.5 text-sm last:border-0">
      <span className="text-[var(--text-muted)]">{label}</span>
      <kbd className="rounded border border-[var(--border)] bg-[var(--surface-2)] px-1.5 py-0.5 text-[0.7rem]">
        {keys}
      </kbd>
    </div>
  );
}

// ---------------------------------------------------------------------------

const MODULES = [
  {
    icon: LayoutDashboard,
    href: "/",
    name: "Dashboard",
    what: "Your morning screen.",
    detail:
      "Revenue this month and year, what you're owed, expenses, net income, hours this week, active and overdue projects. Below that: active projects with progress, hours and money side by side, then what needs attention — unpaid invoices, upcoming deadlines, follow-ups due. Charts cover revenue and profit, hours, revenue by client and project, estimated vs actual hours, and monthly expenses. The row of buttons at the top creates anything in two clicks.",
  },
  {
    icon: Users,
    href: "/clients",
    name: "Clients",
    what: "A mini CRM.",
    detail:
      "Contact details, preferred contact method, tags, notes and a next follow-up date. Open a client to see their lifetime value, what they still owe, and tabs holding every project, invoice, quote, payment, expense, hour worked, document and logged conversation. Statuses run Lead → Potential Client → Active → Completed → Inactive.",
  },
  {
    icon: Target,
    href: "/leads",
    name: "Leads",
    what: "People who haven't hired you yet.",
    detail:
      "A drag-and-drop pipeline: New → Contacted → Discussion → Proposal Sent → Negotiating → Won/Lost. Each lead holds an estimated value, a probability, where you found them and what they need. The board shows pipeline value weighted by probability and your conversion rate. When one says yes, 'Convert to client' creates the client, moves the history across and can start the project for you.",
  },
  {
    icon: Briefcase,
    href: "/projects",
    name: "Projects",
    what: "The core of the app.",
    detail:
      "Hourly or fixed pricing, an hours estimate, deadline, priority, tech stack and repo/staging/production links. The header shows three cards: hours (estimated / worked / remaining), money (price / paid / outstanding) and profitability (profit / margin / rate). Tabs cover requirements, tasks, time, invoices and money, change requests and documents.",
  },
  {
    icon: CheckSquare,
    href: "/tasks",
    name: "Tasks",
    what: "Per project and across everything.",
    detail:
      "Backlog → To Do → In Progress → Blocked → Review → Done, as a drag-and-drop board or a list. Tasks carry a due date, priority and estimate, and you can start a timer straight from a card. 'My tasks' shows every task across every project, plus admin tasks with no project attached.",
  },
  {
    icon: Clock,
    href: "/time",
    name: "Time tracking",
    what: "Where profitability comes from.",
    detail:
      "Start, pause, resume and stop a live timer from the header — it keeps running while you navigate. The quick-log bar takes project → duration → description and understands 2h 30m, 2.5, 150m or 2:30. Entries are billable by default and each one remembers the rate it was logged at. Switch to the timesheet view for a week at a glance.",
  },
  {
    icon: FileText,
    href: "/quotes",
    name: "Quotes",
    what: "Win the work.",
    detail:
      "Line items with quantity, rate and unit, hourly or fixed pricing, discounts and tax. Statuses run Draft → Sent → Viewed → Accepted / Rejected / Expired, and quotes expire on their own. Print / PDF gives you a professional document. Accept one and it becomes a project — or an invoice — in a click.",
  },
  {
    icon: Receipt,
    href: "/invoices",
    name: "Invoices",
    what: "Get paid.",
    detail:
      "Line items, configurable numbering (prefix, next number, zero padding), payment terms, notes and payment instructions. Build one from a project's uninvoiced time or its remaining balance. Status is worked out from payments and the due date, so an unpaid invoice past its due date reads Overdue by itself.",
  },
  {
    icon: CreditCard,
    href: "/payments",
    name: "Payments",
    what: "Money actually received.",
    detail:
      "Recorded separately from invoices with an amount, date, method and reference. Attach one to an invoice and the balance updates itself; attach it to a project without an invoice for deposits paid in cash.",
  },
  {
    icon: Wallet,
    href: "/expenses",
    name: "Expenses",
    what: "The other half of profit.",
    detail:
      "Category, amount, tax, payment method, receipt upload, and flags for business vs personal and rebillable to the client. Link one to a project and it comes straight off that project's profit. Monthly totals and a category breakdown make tax time much shorter.",
  },
  {
    icon: BarChart3,
    href: "/analytics",
    name: "Analytics",
    what: "The honest picture.",
    detail:
      "Revenue, expenses, profit and margin over any date range; billable percentage and effective rate; new vs returning clients and average client value; completed projects, average value, margin and duration. Two tables matter most: 'Am I undercharging?' ranks projects by what they actually pay per hour against what you quoted, and 'Worst estimates' shows where your estimates slipped.",
  },
  {
    icon: Tags,
    href: "/services",
    name: "Services",
    what: "Your rate card.",
    detail:
      "Define what you sell and the default price, hourly, fixed or monthly. Selecting a service on a project or quote line fills in the price. Each service also shows what it has really earned per hour, which is a fast way to spot the work you should stop taking.",
  },
  {
    icon: Repeat,
    href: "/recurring",
    name: "Recurring work",
    what: "Predictable income.",
    detail:
      "Maintenance, hosting and support retainers with a frequency, amount and next billing date. Everything is normalised to a monthly figure so you can see your recurring revenue at a glance, and one button turns a due item into an invoice and rolls the date forward.",
  },
  {
    icon: CalendarDays,
    href: "/calendar",
    name: "Calendar",
    what: "Everything with a date on it.",
    detail:
      "Month, week and day views combining your own events with project deadlines, task due dates, invoice due dates, client and lead follow-ups, and recurring billing dates. Toggle any category off to quieten the view.",
  },
  {
    icon: MessageSquare,
    href: "/communications",
    name: "Communications",
    what: "What was said, and what you owe a reply to.",
    detail:
      "Log emails, calls, meetings and messages against a client or lead with a summary and an optional follow-up date. The page flags overdue follow-ups and lists active clients you haven't spoken to in 45 days.",
  },
  {
    icon: FolderOpen,
    href: "/documents",
    name: "Documents",
    what: "Contracts and files.",
    detail:
      "Upload or reference contracts, agreements, requirements, designs, images and receipts, filed under the client and project they belong to. Group the view by client or by document type.",
  },
  {
    icon: SettingsIcon,
    href: "/settings",
    name: "Settings",
    what: "Your business, your defaults.",
    detail:
      "Identity and logo for documents, currency and locale, your default hourly rate, tax name and rate, invoice and quote numbering and terms, and the Data tab for exports, backups and clearing everything out.",
  },
];

function Modules() {
  return (
    <div className="grid gap-3 lg:grid-cols-2">
      {MODULES.map((module) => {
        const Icon = module.icon;
        return (
          <Card key={module.name}>
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)]">
                <Icon size={17} className="text-[var(--accent-text)]" />
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-baseline gap-2">
                  <Link
                    href={module.href}
                    className="font-medium hover:text-[var(--accent-text)]"
                  >
                    {module.name}
                  </Link>
                  <span className="text-xs text-[var(--text-faint)]">
                    {module.what}
                  </span>
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-muted)]">
                  {module.detail}
                </p>
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------------------

const WORKFLOWS = [
  {
    title: "A new enquiry arrives",
    steps: [
      "Add them under Leads with what they need, a rough value and how likely you think it is.",
      "Log the call or email under Communications and set a follow-up date so it can't slip.",
      "Drag the card across the pipeline as the conversation moves.",
      "Build a quote for them — attach it to the lead, not a client.",
      "When they accept: open the quote and hit 'Create project from quote'. The lead becomes a client, the history follows, and the project starts with the quoted price and hours.",
    ],
  },
  {
    title: "A normal working day",
    steps: [
      "Open the dashboard. It tells you what's overdue, what's due, and who owes you money.",
      "Start a timer for what you're about to work on (Shift-free: the Start button in the header, or Play on a task card).",
      "Move task cards across the board as you go.",
      "Stop the timer when you switch tasks. If you forgot, use the quick-log bar on the Time page and type '2h 30m'.",
    ],
  },
  {
    title: "Billing a client",
    steps: [
      "Open the project and check the Time tab — it shows how much billable time isn't invoiced yet.",
      "Click 'Invoice <time>' in the header. Entries are grouped into readable line items and marked as invoiced.",
      "Review the document, adjust line items if you want, then Mark sent.",
      "Print / PDF and email it to the client.",
      "When the money lands, record a payment against the invoice — or use 'Mark paid' for the full balance.",
    ],
  },
  {
    title: "The client asks for something extra",
    steps: [
      "Open the project's Change requests tab and add it with the extra hours and cost.",
      "Send the client the number and set the status to Awaiting Approval.",
      "When they agree, hit Approve and tick 'Add to project budget'.",
      "The project's price and hours estimate go up, so your margin and 'over estimate' warnings stay honest.",
    ],
  },
  {
    title: "Wrapping up a project",
    steps: [
      "Tick off the remaining requirements so you have a record of what shipped.",
      "Invoice the remaining balance.",
      "Set the status to Completed — the completion date fills itself in.",
      "Check the project's effective rate against what you quoted. That number is the lesson for the next estimate.",
    ],
  },
  {
    title: "Month end and tax time",
    steps: [
      "Expenses → check everything for the month is in, with receipts attached.",
      "Analytics → set the range and read revenue, expenses, profit and margin.",
      "Invoices → chase anything showing Overdue.",
      "Settings → Data & backup → export the CSVs your accountant wants, or a full JSON backup for yourself.",
    ],
  },
];

function Workflows() {
  return (
    <div className="grid gap-3 lg:grid-cols-2">
      {WORKFLOWS.map((workflow) => (
        <Card key={workflow.title}>
          <h3 className="mb-2 text-sm font-semibold">{workflow.title}</h3>
          <ol className="space-y-2">
            {workflow.steps.map((step, index) => (
              <li key={index} className="flex gap-2.5 text-sm text-[var(--text-muted)]">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--surface-3)] text-[0.65rem] font-semibold text-[var(--text-muted)]">
                  {index + 1}
                </span>
                <span className="leading-relaxed">{step}</span>
              </li>
            ))}
          </ol>
        </Card>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------

function Numbers({ taxName }: { taxName: string }) {
  return (
    <div className="grid gap-3 lg:grid-cols-2">
      <Card>
        <h3 className="mb-2 text-sm font-semibold">Nothing is stored twice</h3>
        <p className="text-sm leading-relaxed text-[var(--text-muted)]">
          No calculated money value is saved to the database. Invoice balances,
          project profit, margins, effective rates and client lifetime value are all
          worked out from the underlying payments, time entries and expenses every
          time a page loads. That means the totals can never drift out of sync with
          reality — and if you correct an old payment, every number that depends on
          it corrects itself.
        </p>
      </Card>

      <Card>
        <h3 className="mb-2 text-sm font-semibold">Revenue vs outstanding</h3>
        <p className="text-sm leading-relaxed text-[var(--text-muted)]">
          <strong className="text-[var(--text)]">Revenue</strong> on the dashboard
          means cash you have actually received — the sum of your payments.{" "}
          <strong className="text-[var(--text)]">Outstanding</strong> is the unpaid
          balance of every issued invoice, and{" "}
          <strong className="text-[var(--text)]">overdue</strong> is the part of that
          past its due date. Project profit uses invoiced revenue rather than cash,
          so a project doesn't look unprofitable just because the client is slow.
        </p>
      </Card>

      <Card>
        <h3 className="mb-2 text-sm font-semibold">Effective and projected rate</h3>
        <p className="text-sm leading-relaxed text-[var(--text-muted)]">
          This is the &ldquo;am I undercharging?&rdquo; number.
        </p>
        <div className="mono my-3 rounded-lg bg-[var(--surface-2)] p-3 text-xs leading-relaxed">
          finished project: revenue ÷ hours worked
          <br />
          open project&nbsp;&nbsp;&nbsp;&nbsp;: project price ÷ hours it will take
        </div>
        <p className="text-sm leading-relaxed text-[var(--text-muted)]">
          Halfway through a project, revenue-so-far over hours-so-far flatters
          anything with a deposit, so open projects show a{" "}
          <strong className="text-[var(--text)]">projected rate</strong> instead:
          the whole contract divided by the hours it will realistically take, which
          is never fewer than the hours already spent. Both are compared with the
          rate you quoted, and the app turns the number red when you're more than
          20% below it.
        </p>
      </Card>

      <Card>
        <h3 className="mb-2 text-sm font-semibold">Profit and margin</h3>
        <div className="mono my-1 rounded-lg bg-[var(--surface-2)] p-3 text-xs leading-relaxed">
          profit = revenue − business expenses
          <br />
          margin = profit ÷ revenue × 100
        </div>
        <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">
          Only expenses marked as business count, and only those linked to the
          project count against that project. If every project shows a 100% margin,
          it means you haven't linked any costs to them yet.
        </p>
      </Card>

      <Card>
        <h3 className="mb-2 text-sm font-semibold">Invoice status is derived</h3>
        <p className="text-sm leading-relaxed text-[var(--text-muted)]">
          You set an invoice to Draft, Sent or Cancelled. The rest happens on its
          own: once payments cover the total it reads{" "}
          <Badge tone="green">Paid</Badge>, a partial payment reads{" "}
          <Badge tone="amber">Partially Paid</Badge>, and an unpaid invoice past its
          due date reads <Badge tone="red">Overdue</Badge> — no bookkeeping on your
          part.
        </p>
      </Card>

      <Card>
        <h3 className="mb-2 text-sm font-semibold">Progress</h3>
        <p className="text-sm leading-relaxed text-[var(--text-muted)]">
          A project's progress bar uses the first of these that applies: the
          percentage you typed in yourself, then the share of its tasks that are
          done, then hours worked against the estimate. Setting a project to
          Completed pins it at 100%.
        </p>
      </Card>

      <Card>
        <h3 className="mb-2 text-sm font-semibold">Tax</h3>
        <p className="text-sm leading-relaxed text-[var(--text-muted)]">
          Nothing is hardcoded. Set the name ({taxName}, GST, GST+PST, VAT…) and the
          rate in Settings, and choose per line item whether it's taxable. Discounts
          are applied before tax and spread proportionally, so tax is only charged on
          the discounted value of the taxable lines. Existing documents keep the rate
          they were issued with, so changing your rate never rewrites history.
        </p>
      </Card>

      <Card>
        <h3 className="mb-2 text-sm font-semibold">Notifications</h3>
        <p className="text-sm leading-relaxed text-[var(--text-muted)]">
          Alerts aren't stored, they're recalculated from your live data each time
          you load a page, so they can never be stale. Overdue invoices, invoices due
          within a week, passed and approaching deadlines, overdue tasks, expiring
          quotes, due follow-ups, upcoming recurring billing, and active clients you
          haven't contacted in 45 days. Turn any category off in Notifications.
        </p>
      </Card>

      <Card className="lg:col-span-2">
        <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold">
          <Database size={15} /> Your data is yours
        </h3>
        <p className="text-sm leading-relaxed text-[var(--text-muted)]">
          Everything lives in a single SQLite file at{" "}
          <code className="rounded bg-[var(--surface-2)] px-1 py-0.5 text-xs">
            prisma/dev.db
          </code>{" "}
          on your own machine — copy it and you have a complete backup. Inside the
          app, Settings → Data &amp; backup gives you a full JSON export plus a CSV
          per module, and any invoice or quote can be saved as a PDF from the Print
          dialog. There is no cloud account and nothing leaves your computer.
        </p>
      </Card>
    </div>
  );
}
