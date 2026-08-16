# DevBiz — a business OS for an independent software developer

One app to run a freelance development business: leads, clients, projects, tasks,
time tracking, quotes, invoices, payments, expenses and the analytics that tell
you whether any of it is actually working.

It is built to answer the questions that matter when you work for yourself:

> How much money am I making? Who owes me money? How profitable was this project?
> Am I undercharging? What do I need to do today? Which projects are falling behind?

## Quick start

```bash
npm install
npm run setup     # generate the Prisma client and create an empty database
npm run dev       # http://localhost:3000
```

That's it. The database starts **completely empty** — the first client you add is
a real one. On first load the dashboard shows a short setup path, and the
**Guide** page (in the sidebar, or at `/guide`) is a full tutorial: what every
module does, the everyday workflows, and how each number is calculated.

### Optional: look around with sample data first

```bash
npm run demo:load    # load ~18 months of a fictional business
npm run demo:clear   # wipe it and go back to empty
```

`demo:load` deletes whatever is in the database first, so only run it before you
start entering real work. You can also clear everything from inside the app:
**Settings → Data & backup → Danger zone**.

### Other commands

```bash
npm run db:reset     # drop and recreate an empty database
npm run build        # production build
npx tsc --noEmit     # type check
```

## Learning the app

Open **Guide** in the sidebar. It has four sections:

- **Getting started** — a setup checklist that ticks itself off as you go, plus
  keyboard shortcuts and the habits that make the numbers trustworthy
- **What's in the app** — every module, what it's for, and what's inside it
- **Everyday workflows** — new enquiry, a normal working day, billing a client,
  handling scope creep, wrapping up, month end and tax time
- **How the numbers work** — revenue vs outstanding, effective and projected
  rates, profit and margin, derived invoice status, tax and discounts

## Stack

| Layer      | Choice                                                        |
| ---------- | ------------------------------------------------------------- |
| Framework  | Next.js (App Router, React Server Components, Server Actions) |
| Language   | TypeScript                                                    |
| Database   | Prisma + SQLite (swap the datasource for Postgres to deploy)  |
| Styling    | Tailwind CSS v4 with CSS custom properties for theming        |
| Charts     | Recharts                                                      |
| Drag &drop | dnd-kit                                                       |

## What's in it

| Area                 | Highlights                                                                                                |
| -------------------- | --------------------------------------------------------------------------------------------------------- |
| **Dashboard**        | Revenue, outstanding, net income, hours, active/overdue projects, upcoming deadlines, unpaid invoices, follow-ups, seven charts, and ten quick-action buttons |
| **Clients**          | Mini CRM — contact card, tags, follow-ups, plus every project, quote, invoice, payment, expense, hour, document and interaction in tabs |
| **Leads**            | Drag-and-drop pipeline (New → Contacted → Discussion → Proposal → Negotiating → Won/Lost), weighted pipeline value, conversion rate, one-click convert to client + project |
| **Projects**         | Hours vs estimate, money in/out, profitability and effective rate; requirements, tasks, time, invoices, expenses, change requests and documents |
| **Tasks**            | Kanban board and list view, per project and globally ("My tasks")                                          |
| **Time**             | Live timer (start/pause/resume/stop), quick log bar that understands `2h 30m`, weekly timesheet, billable value |
| **Quotes**           | Line items, hourly or fixed pricing, discounts, tax, printable document, and one-click conversion to a project or invoice |
| **Invoices**         | Line items, configurable numbering, payment tracking, automatic status, printable PDF-ready document        |
| **Payments**         | Recorded separately; invoice balances update themselves                                                    |
| **Expenses**         | Categories, tax, receipts, business/personal, rebillable, monthly and category breakdowns                   |
| **Analytics**        | Financial, time, client and project analysis with date-range filters — including "am I undercharging?" and "worst estimates" |
| **Also**             | Services & rate card, recurring revenue, calendar, communications log, documents, notifications, settings, global search, full data export |

## How the numbers work

No derived money value is ever stored. `src/lib/calc.ts` computes everything —
invoice balances, project profit, margins, effective hourly rates, client
lifetime value — from the source rows on every read, so the totals can never
drift out of sync with the payments and time entries behind them.

A few decisions worth knowing:

- **Revenue** on the dashboard means cash actually received (payments), while
  **outstanding** is the unpaid balance of issued invoices. Project profit uses
  invoiced revenue minus business expenses.
- **Effective rate** answers "am I undercharging?". Once a project is finished it
  is revenue ÷ hours worked. While a project is still open that number flatters
  a deposit-heavy project, so the app shows a **projected rate** instead:
  contract value ÷ the hours it will realistically take (never fewer than those
  already spent). Both are compared against the rate you quoted.
- **Invoice status** is derived: payments and the due date decide whether an
  invoice reads as Paid, Partially Paid or Overdue, whatever is stored.
- **Approved change requests** roll their extra hours and cost into the project
  budget when you tick "add to project budget".
- **Notifications** are computed live from your data rather than stored, so they
  are never stale.

## Project layout

```
prisma/
  schema.prisma        21 models: users, settings, clients, leads, projects,
                       requirements, tasks, time entries, quotes/items,
                       invoices/items, payments, expenses, services, recurring,
                       events, communications, documents, change requests,
                       notifications
  seed-demo.ts         optional sample business (never loaded automatically)
src/
  app/                 one folder per module: a server page that loads data +
                       a client view that renders and filters it
  app/api/             search, file upload, CSV/JSON export
  components/          app shell, generic entity form, modals, kanban, charts,
                       printable documents, filters
  lib/
    calc.ts            all derived business maths
    queries.ts         dashboard, analytics, alerts, search
    actions.ts         server actions (generic CRUD + workflow helpers)
    entities.ts        field definitions that drive every create/edit form
    constants.ts       statuses, categories, colours
    format.ts          currency, dates, durations
```

Adding a field is usually two edits: the Prisma model, and its entry in
`src/lib/entities.ts` — the shared modal form renders and saves it from there.

## Canadian defaults

Currency defaults to **CAD** with `en-CA` formatting, and tax is configured
rather than hardcoded: set the name (HST, GST, GST+PST, VAT…) and rate in
Settings. Existing invoices and quotes keep the rate they were issued with.

## Your data

Everything lives in one SQLite file at `prisma/dev.db` on your own machine. Copy
that file and you have a complete backup; there is no cloud account and nothing
leaves your computer.

## Exporting your data

Settings → Data & backup:

- **Export all data** — one JSON file with every record
- **CSV per module** — clients, projects (with profitability), time, invoices,
  payments, expenses and more
- **PDFs** — open any invoice or quote and use Print / PDF; the print stylesheet
  strips the app chrome and leaves a clean document with your logo, business
  details and payment instructions

## Keyboard shortcuts

| Key                | Action                     |
| ------------------ | -------------------------- |
| `⌘K` / `Ctrl+K`, `/` | Global search             |
| `Shift+C`          | New client                 |
| `Shift+P`          | New project                |
| `Shift+T`          | New task                   |
| `Shift+E`          | Add expense                |
| `Shift+I`          | New invoice                |
| `Shift+L`          | New lead                   |

## Built to grow

Every row is already scoped to a `User`, and the app never reaches for a user id
directly — it goes through `getCurrentUser()` in `src/lib/db.ts`. Swapping that
one function for a real session lookup is what turns this into a multi-user app
with team members, contractors or a client portal. File uploads go through a
single API route, so moving to cloud storage is one handler. Online payments,
email delivery and AI-assisted estimates all have a place to attach without
reshaping the schema.

## Deploying

SQLite is fine for a single user on one machine. For a hosted deployment change
the datasource in `prisma/schema.prisma` to `postgresql`, point `DATABASE_URL`
at your server, and run `npx prisma db push`. Nothing else in the app is
SQLite-specific.
