import { NextResponse } from "next/server";
import { prisma, getCurrentUser } from "@/lib/db";
import { invoiceTotals, projectStats, quoteTotals } from "@/lib/calc";

export const dynamic = "force-dynamic";

type Row = Record<string, unknown>;

function toCsv(rows: Row[]): string {
  if (!rows.length) return "";
  const columns = [...new Set(rows.flatMap((r) => Object.keys(r)))];
  const escape = (value: unknown) => {
    if (value === null || value === undefined) return "";
    if (value instanceof Date) return value.toISOString().slice(0, 10);
    const text = String(value);
    return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  return [
    columns.join(","),
    ...rows.map((row) => columns.map((c) => escape(row[c])).join(",")),
  ].join("\n");
}

async function collect(userId: string) {
  const [
    clients,
    leads,
    projects,
    tasks,
    timeEntries,
    quotes,
    invoices,
    payments,
    expenses,
    services,
    recurring,
    communications,
    documents,
    changeRequests,
    events,
    settings,
  ] = await Promise.all([
    prisma.client.findMany({ where: { userId } }),
    prisma.lead.findMany({ where: { userId } }),
    prisma.project.findMany({
      where: { userId },
      include: {
        client: { select: { name: true } },
        timeEntries: { select: { minutes: true, billable: true, rate: true } },
        expenses: { select: { amount: true, tax: true, business: true } },
        payments: { select: { amount: true, invoiceId: true } },
        tasks: { select: { status: true } },
        changeRequests: {
          select: {
            status: true,
            additionalCost: true,
            additionalHours: true,
            appliedToProject: true,
          },
        },
        invoices: {
          select: {
            id: true,
            status: true,
            dueDate: true,
            discountType: true,
            discountValue: true,
            taxRate: true,
            items: { select: { quantity: true, rate: true, taxable: true } },
            payments: { select: { amount: true } },
          },
        },
        requirements: true,
      },
    }),
    prisma.task.findMany({
      where: { userId },
      include: { project: { select: { name: true } } },
    }),
    prisma.timeEntry.findMany({
      where: { userId },
      include: {
        project: { select: { name: true } },
        client: { select: { name: true } },
        task: { select: { name: true } },
      },
    }),
    prisma.quote.findMany({
      where: { userId },
      include: { items: true, client: { select: { name: true } } },
    }),
    prisma.invoice.findMany({
      where: { userId },
      include: { items: true, payments: true, client: { select: { name: true } } },
    }),
    prisma.payment.findMany({
      where: { userId },
      include: {
        client: { select: { name: true } },
        invoice: { select: { number: true } },
      },
    }),
    prisma.expense.findMany({
      where: { userId },
      include: {
        client: { select: { name: true } },
        project: { select: { name: true } },
      },
    }),
    prisma.service.findMany({ where: { userId } }),
    prisma.recurringService.findMany({
      where: { userId },
      include: { client: { select: { name: true } } },
    }),
    prisma.communication.findMany({
      where: { userId },
      include: { client: { select: { name: true } } },
    }),
    prisma.document.findMany({ where: { userId } }),
    prisma.changeRequest.findMany({
      where: { userId },
      include: { project: { select: { name: true } } },
    }),
    prisma.calendarEvent.findMany({ where: { userId } }),
    prisma.settings.findFirst({ where: { userId } }),
  ]);

  return {
    clients,
    leads,
    projects,
    tasks,
    timeEntries,
    quotes,
    invoices,
    payments,
    expenses,
    services,
    recurring,
    communications,
    documents,
    changeRequests,
    events,
    settings,
  };
}

/** Flattened, human-readable rows — what you'd want in a spreadsheet. */
function flatten(type: string, data: Awaited<ReturnType<typeof collect>>): Row[] {
  switch (type) {
    case "clients":
      return data.clients.map((c) => ({
        name: c.name,
        company: c.company,
        email: c.email,
        phone: c.phone,
        status: c.status,
        tags: c.tags,
        website: c.website,
        nextFollowUp: c.nextFollowUp,
        createdAt: c.createdAt,
        notes: c.notes,
      }));
    case "leads":
      return data.leads.map((l) => ({
        name: l.name,
        company: l.company,
        status: l.status,
        source: l.source,
        need: l.need,
        estimatedValue: l.estimatedValue,
        probability: l.probability,
        expectedCloseDate: l.expectedCloseDate,
        nextFollowUp: l.nextFollowUp,
        createdAt: l.createdAt,
      }));
    case "projects":
      return data.projects.map((p) => {
        const stats = projectStats(p as never, 0);
        return {
          name: p.name,
          client: p.client.name,
          status: p.status,
          priority: p.priority,
          billingType: p.billingType,
          startDate: p.startDate,
          targetDate: p.targetDate,
          completedDate: p.completedDate,
          estimatedHours: stats.estimatedHours,
          hoursWorked: stats.hoursWorked,
          hoursVariance: stats.hoursVariance,
          contractValue: stats.contractValue,
          billed: stats.billed,
          collected: stats.collected,
          outstanding: stats.outstanding,
          expenses: stats.expenses,
          profit: stats.profit,
          marginPercent: stats.margin,
          effectiveRate: stats.effectiveRate,
          technologies: p.technologies,
        };
      });
    case "tasks":
      return data.tasks.map((t) => ({
        name: t.name,
        project: t.project?.name,
        status: t.status,
        priority: t.priority,
        dueDate: t.dueDate,
        estimatedHours: t.estimatedHours,
        completedAt: t.completedAt,
        createdAt: t.createdAt,
      }));
    case "time":
      return data.timeEntries.map((t) => ({
        date: t.date,
        client: t.client?.name,
        project: t.project?.name,
        task: t.task?.name,
        minutes: t.minutes,
        hours: Math.round((t.minutes / 60) * 100) / 100,
        billable: t.billable,
        rate: t.rate,
        invoiced: t.invoiced,
        description: t.description,
      }));
    case "quotes":
      return data.quotes.map((q) => {
        const totals = quoteTotals(q);
        return {
          number: q.number,
          client: q.client?.name,
          title: q.title,
          status: totals.status,
          issueDate: q.issueDate,
          expiryDate: q.expiryDate,
          subtotal: totals.subtotal,
          discount: totals.discount,
          tax: totals.tax,
          total: totals.total,
        };
      });
    case "invoices":
      return data.invoices.map((i) => {
        const totals = invoiceTotals(i);
        return {
          number: i.number,
          client: i.client.name,
          status: totals.status,
          issueDate: i.issueDate,
          dueDate: i.dueDate,
          subtotal: totals.subtotal,
          discount: totals.discount,
          tax: totals.tax,
          total: totals.total,
          paid: totals.paid,
          balance: totals.balance,
        };
      });
    case "payments":
      return data.payments.map((p) => ({
        date: p.date,
        client: p.client?.name,
        invoice: p.invoice?.number,
        amount: p.amount,
        method: p.method,
        reference: p.reference,
        notes: p.notes,
      }));
    case "expenses":
      return data.expenses.map((e) => ({
        date: e.date,
        description: e.description,
        category: e.category,
        amount: e.amount,
        tax: e.tax,
        total: Math.round((e.amount + e.tax) * 100) / 100,
        client: e.client?.name,
        project: e.project?.name,
        method: e.method,
        business: e.business,
        billable: e.billable,
        receipt: e.receiptUrl,
      }));
    case "services":
      return data.services.map((s) => ({
        name: s.name,
        pricingType: s.pricingType,
        defaultRate: s.defaultRate,
        active: s.active,
        description: s.description,
      }));
    case "recurring":
      return data.recurring.map((r) => ({
        name: r.name,
        client: r.client.name,
        amount: r.amount,
        frequency: r.frequency,
        startDate: r.startDate,
        nextBillingDate: r.nextBillingDate,
        active: r.active,
      }));
    case "communications":
      return data.communications.map((c) => ({
        date: c.date,
        client: c.client?.name,
        type: c.type,
        direction: c.direction,
        summary: c.summary,
        followUpDate: c.followUpDate,
        followUpDone: c.followUpDone,
        notes: c.notes,
      }));
    case "documents":
      return data.documents.map((d) => ({
        name: d.name,
        category: d.category,
        fileUrl: d.fileUrl,
        createdAt: d.createdAt,
      }));
    case "changeRequests":
      return data.changeRequests.map((c) => ({
        title: c.title,
        project: c.project.name,
        status: c.status,
        requestedDate: c.requestedDate,
        additionalHours: c.additionalHours,
        additionalCost: c.additionalCost,
        clientApproved: c.clientApproved,
        appliedToProject: c.appliedToProject,
      }));
    default:
      return [];
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type") ?? "all";
  const format = searchParams.get("format") ?? "csv";

  const user = await getCurrentUser();
  const data = await collect(user.id);
  const stamp = new Date().toISOString().slice(0, 10);

  if (format === "json") {
    const payload =
      type === "all"
        ? { exportedAt: new Date().toISOString(), version: 1, ...data }
        : { exportedAt: new Date().toISOString(), [type]: flatten(type, data) };
    return new NextResponse(JSON.stringify(payload, null, 2), {
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": `attachment; filename="devbiz-${type}-${stamp}.json"`,
      },
    });
  }

  const rows = flatten(type, data);
  if (!rows.length) {
    return new NextResponse("No data", {
      status: 200,
      headers: { "Content-Type": "text/plain" },
    });
  }

  return new NextResponse(toCsv(rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="devbiz-${type}-${stamp}.csv"`,
    },
  });
}
