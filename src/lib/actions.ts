"use server";

import { revalidatePath } from "next/cache";
import { prisma, getCurrentUser, getSettings } from "./db";
import { ENTITIES, DATE_FIELDS, type EntityName } from "./entities";
import { advanceBillingDate, documentTotals, round2 } from "./calc";

/** Models whose rows are not owned by a user directly. */
const CHILD_MODELS = new Set([
  "projectRequirement",
  "quoteItem",
  "invoiceItem",
]);

type Values = Record<string, unknown>;

export type ActionResult = { ok: boolean; id?: string; error?: string };

// ---------------------------------------------------------------------------
// Coercion
// ---------------------------------------------------------------------------

const NUMBER_TYPES = new Set(["number", "money", "percent", "hours"]);

function fieldTypes(model: string) {
  const spec = (ENTITIES as Record<string, (typeof ENTITIES)[EntityName]>)[model];
  const map = new Map<string, string>();
  spec?.fields.forEach((f) => map.set(f.name, f.type));
  return map;
}

/** Turns raw form strings into the types Prisma expects for this model. */
function coerce(model: string, values: Values): Values {
  const types = fieldTypes(model);
  const out: Values = {};

  for (const [key, raw] of Object.entries(values)) {
    if (key === "id" || key === "userId") continue;
    const type = types.get(key);
    let value: unknown = raw;

    if (typeof value === "string") value = value.trim();

    // Empty string means "not set" for everything except free text fields.
    const isBlank = value === "" || value === undefined || value === null;

    if (DATE_FIELDS.has(key)) {
      out[key] = isBlank ? null : new Date(String(value));
      if (out[key] instanceof Date && isNaN((out[key] as Date).getTime())) {
        out[key] = null;
      }
      continue;
    }

    if (type && NUMBER_TYPES.has(type)) {
      out[key] = isBlank ? 0 : Number(value) || 0;
      continue;
    }

    if (type === "boolean" || typeof raw === "boolean") {
      out[key] = value === true || value === "true" || value === "on" || value === 1;
      continue;
    }

    if (key.endsWith("Id")) {
      out[key] = isBlank ? null : String(value);
      continue;
    }

    // Fields that are non-null in the schema must never receive null.
    out[key] = value === null || value === undefined ? "" : value;
  }

  return out;
}

/** Model specific fixes applied on every write. */
async function normalize(model: string, values: Values, existingId?: string) {
  const data = { ...values };

  if (model === "task") {
    if (data.status === "Done" && !data.completedAt) data.completedAt = new Date();
    if (data.status && data.status !== "Done") data.completedAt = null;
    // Keep the denormalised client pointer in step with the project.
    if (data.projectId) {
      const p = await prisma.project.findUnique({
        where: { id: String(data.projectId) },
        select: { clientId: true },
      });
      data.clientId = p?.clientId ?? null;
    }
  }

  if (model === "timeEntry") {
    if (data.projectId) {
      const p = await prisma.project.findUnique({
        where: { id: String(data.projectId) },
        select: { clientId: true, hourlyRate: true },
      });
      data.clientId = p?.clientId ?? null;
      if (!data.rate) data.rate = p?.hourlyRate ?? null;
    }
    if (typeof data.minutes === "number") {
      const minutes = Math.max(0, Math.round(data.minutes));
      data.minutes = minutes;
      data.accumulatedSec = minutes * 60;
    }
    // A manual edit always wins over a stale running flag.
    if (existingId && data.minutes !== undefined) data.running = false;
  }

  if (model === "project") {
    if (data.status === "Completed" && !data.completedDate) {
      data.completedDate = new Date();
    }
    if (data.serviceId && !data.hourlyRate && !data.fixedPrice) {
      const s = await prisma.service.findUnique({
        where: { id: String(data.serviceId) },
        select: { defaultRate: true, pricingType: true },
      });
      if (s) {
        if (s.pricingType === "Hourly") data.hourlyRate = s.defaultRate;
        else data.fixedPrice = s.defaultRate;
      }
    }
  }

  if (model === "payment") {
    // Deriving client/project from the invoice keeps client ledgers correct
    // even when the payment was recorded from the invoice screen.
    if (data.invoiceId) {
      const inv = await prisma.invoice.findUnique({
        where: { id: String(data.invoiceId) },
        select: { clientId: true, projectId: true },
      });
      if (inv) {
        data.clientId = inv.clientId;
        if (!data.projectId) data.projectId = inv.projectId;
      }
    } else if (data.projectId && !data.clientId) {
      const p = await prisma.project.findUnique({
        where: { id: String(data.projectId) },
        select: { clientId: true },
      });
      data.clientId = p?.clientId ?? null;
    }
  }

  if (model === "expense" && data.projectId && !data.clientId) {
    const p = await prisma.project.findUnique({
      where: { id: String(data.projectId) },
      select: { clientId: true },
    });
    data.clientId = p?.clientId ?? null;
  }

  if (model === "changeRequest") {
    if (data.clientApproved && data.status === "Awaiting Approval") {
      data.status = "Approved";
    }
    if (
      ["Approved", "Completed"].includes(String(data.status)) &&
      !data.approvedDate
    ) {
      data.approvedDate = new Date();
    }
  }

  if (model === "lead" && data.status === "Won" && existingId) {
    const lead = await prisma.lead.findUnique({ where: { id: existingId } });
    if (lead && !lead.convertedClientId) data.convertedAt = new Date();
  }

  if (model === "communication" && data.clientId && !data.leadId) {
    data.leadId = null;
  }

  return data;
}

// ---------------------------------------------------------------------------
// Generic CRUD
// ---------------------------------------------------------------------------

export async function saveEntity(
  model: string,
  id: string | null,
  values: Values,
): Promise<ActionResult> {
  try {
    const user = await getCurrentUser();
    const data = await normalize(model, coerce(model, values), id ?? undefined);
    const client = prisma as unknown as Record<string, any>;

    if (!client[model]) return { ok: false, error: `Unknown record type: ${model}` };

    let result;
    if (id) {
      result = await client[model].update({ where: { id }, data });
    } else {
      if (!CHILD_MODELS.has(model)) data.userId = user.id;
      if (model === "invoice" && !data.number) data.number = await nextNumber("invoice");
      if (model === "quote" && !data.number) data.number = await nextNumber("quote");
      result = await client[model].create({ data });
    }

    revalidatePath("/", "layout");
    return { ok: true, id: result.id };
  } catch (err) {
    console.error(`saveEntity(${model})`, err);
    return { ok: false, error: (err as Error).message };
  }
}

export async function deleteEntity(model: string, id: string): Promise<ActionResult> {
  try {
    const client = prisma as unknown as Record<string, any>;
    await client[model].delete({ where: { id } });
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (err) {
    console.error(`deleteEntity(${model})`, err);
    return { ok: false, error: (err as Error).message };
  }
}

/** One-field updates from inline controls (kanban drag, checkboxes, selects). */
export async function patchEntity(
  model: string,
  id: string,
  values: Values,
): Promise<ActionResult> {
  return saveEntity(model, id, values);
}

// ---------------------------------------------------------------------------
// Numbering
// ---------------------------------------------------------------------------

async function nextNumber(kind: "invoice" | "quote") {
  const settings = await getSettings();
  const prefix = kind === "invoice" ? settings.invoicePrefix : settings.quotePrefix;
  const padding = kind === "invoice" ? settings.invoicePadding : settings.quotePadding;
  const current =
    kind === "invoice" ? settings.invoiceNextNumber : settings.quoteNextNumber;

  let n = current;
  let candidate = "";
  const model = kind === "invoice" ? prisma.invoice : prisma.quote;

  // Skip numbers already taken (e.g. after importing historical documents).
  for (let i = 0; i < 500; i += 1) {
    candidate = `${prefix}${String(n).padStart(padding, "0")}`;
    const clash = await (model as any).findUnique({ where: { number: candidate } });
    if (!clash) break;
    n += 1;
  }

  await prisma.settings.update({
    where: { id: settings.id },
    data:
      kind === "invoice"
        ? { invoiceNextNumber: n + 1 }
        : { quoteNextNumber: n + 1 },
  });

  return candidate;
}

// ---------------------------------------------------------------------------
// Line items (quotes + invoices)
// ---------------------------------------------------------------------------

export type ItemInput = {
  id?: string;
  description: string;
  quantity: number;
  rate: number;
  unit?: string;
  taxable?: boolean;
};

export async function saveDocumentItems(
  kind: "quote" | "invoice",
  documentId: string,
  items: ItemInput[],
): Promise<ActionResult> {
  try {
    const table = kind === "quote" ? prisma.quoteItem : prisma.invoiceItem;
    const key = kind === "quote" ? "quoteId" : "invoiceId";

    await (table as any).deleteMany({ where: { [key]: documentId } });
    if (items.length) {
      await (table as any).createMany({
        data: items.map((item, index) => ({
          [key]: documentId,
          description: item.description || "Item",
          quantity: Number(item.quantity) || 0,
          rate: Number(item.rate) || 0,
          unit: item.unit || "hours",
          taxable: item.taxable !== false,
          order: index,
        })),
      });
    }

    if (kind === "quote") {
      const hours = items
        .filter((i) => (i.unit ?? "hours") === "hours")
        .reduce((s, i) => s + Number(i.quantity || 0), 0);
      await prisma.quote.update({
        where: { id: documentId },
        data: { estimatedHours: round2(hours) },
      });
    }

    revalidatePath("/", "layout");
    return { ok: true, id: documentId };
  } catch (err) {
    console.error("saveDocumentItems", err);
    return { ok: false, error: (err as Error).message };
  }
}

// ---------------------------------------------------------------------------
// Timer
// ---------------------------------------------------------------------------

export async function startTimer(input: {
  projectId?: string | null;
  taskId?: string | null;
  description?: string;
}): Promise<ActionResult> {
  try {
    const user = await getCurrentUser();
    await stopRunningTimers(user.id);

    const project = input.projectId
      ? await prisma.project.findUnique({
          where: { id: input.projectId },
          select: { clientId: true, hourlyRate: true },
        })
      : null;

    const entry = await prisma.timeEntry.create({
      data: {
        userId: user.id,
        projectId: input.projectId || null,
        taskId: input.taskId || null,
        clientId: project?.clientId ?? null,
        description: input.description ?? "",
        date: new Date(),
        startedAt: new Date(),
        running: true,
        runningSince: new Date(),
        accumulatedSec: 0,
        minutes: 0,
        rate: project?.hourlyRate ?? null,
        billable: true,
      },
    });

    revalidatePath("/", "layout");
    return { ok: true, id: entry.id };
  } catch (err) {
    return { ok: false, error: (err as Error).message };
  }
}

async function stopRunningTimers(userId: string) {
  const running = await prisma.timeEntry.findMany({
    where: { userId, running: true },
  });
  for (const entry of running) {
    const extra = entry.runningSince
      ? Math.max(0, Math.floor((Date.now() - entry.runningSince.getTime()) / 1000))
      : 0;
    const seconds = entry.accumulatedSec + extra;
    await prisma.timeEntry.update({
      where: { id: entry.id },
      data: {
        running: false,
        runningSince: null,
        accumulatedSec: seconds,
        minutes: Math.round(seconds / 60),
        endedAt: new Date(),
      },
    });
  }
}

export async function pauseTimer(id: string): Promise<ActionResult> {
  try {
    const entry = await prisma.timeEntry.findUnique({ where: { id } });
    if (!entry) return { ok: false, error: "Timer not found" };
    const extra = entry.runningSince
      ? Math.max(0, Math.floor((Date.now() - entry.runningSince.getTime()) / 1000))
      : 0;
    const seconds = entry.accumulatedSec + extra;
    await prisma.timeEntry.update({
      where: { id },
      data: {
        running: false,
        runningSince: null,
        accumulatedSec: seconds,
        minutes: Math.round(seconds / 60),
      },
    });
    revalidatePath("/", "layout");
    return { ok: true, id };
  } catch (err) {
    return { ok: false, error: (err as Error).message };
  }
}

export async function resumeTimer(id: string): Promise<ActionResult> {
  try {
    const user = await getCurrentUser();
    await stopRunningTimers(user.id);
    await prisma.timeEntry.update({
      where: { id },
      data: { running: true, runningSince: new Date(), endedAt: null },
    });
    revalidatePath("/", "layout");
    return { ok: true, id };
  } catch (err) {
    return { ok: false, error: (err as Error).message };
  }
}

export async function stopTimer(id: string): Promise<ActionResult> {
  try {
    const entry = await prisma.timeEntry.findUnique({ where: { id } });
    if (!entry) return { ok: false, error: "Timer not found" };
    const extra = entry.runningSince
      ? Math.max(0, Math.floor((Date.now() - entry.runningSince.getTime()) / 1000))
      : 0;
    const seconds = entry.accumulatedSec + extra;
    await prisma.timeEntry.update({
      where: { id },
      data: {
        running: false,
        runningSince: null,
        accumulatedSec: seconds,
        minutes: Math.max(1, Math.round(seconds / 60)),
        endedAt: new Date(),
      },
    });
    revalidatePath("/", "layout");
    return { ok: true, id };
  } catch (err) {
    return { ok: false, error: (err as Error).message };
  }
}

export async function discardTimer(id: string): Promise<ActionResult> {
  return deleteEntity("timeEntry", id);
}

/** Quick log: "2h 15m on the checkout bug" without touching a timer. */
export async function logTime(input: {
  projectId: string;
  taskId?: string | null;
  minutes: number;
  description?: string;
  date?: string;
  billable?: boolean;
}): Promise<ActionResult> {
  return saveEntity("timeEntry", null, {
    projectId: input.projectId,
    taskId: input.taskId ?? null,
    minutes: input.minutes,
    description: input.description ?? "",
    date: input.date ?? new Date().toISOString(),
    billable: input.billable ?? true,
  });
}

// ---------------------------------------------------------------------------
// Workflow helpers
// ---------------------------------------------------------------------------

/** Turn a won lead into a client (and optionally its first project). */
export async function convertLead(
  leadId: string,
  opts: { createProject?: boolean; projectName?: string } = {},
): Promise<ActionResult> {
  try {
    const user = await getCurrentUser();
    const lead = await prisma.lead.findUnique({ where: { id: leadId } });
    if (!lead) return { ok: false, error: "Lead not found" };
    if (lead.convertedClientId) return { ok: true, id: lead.convertedClientId };

    const client = await prisma.client.create({
      data: {
        userId: user.id,
        name: lead.name,
        company: lead.company,
        email: lead.email,
        phone: lead.phone,
        website: lead.website,
        status: "Active",
        notes: [lead.need, lead.notes].filter(Boolean).join("\n\n") || null,
        tags: lead.source ? `source:${lead.source}` : "",
      },
    });

    await prisma.lead.update({
      where: { id: leadId },
      data: {
        status: "Won",
        convertedClientId: client.id,
        convertedAt: new Date(),
      },
    });

    // Carry the history across so the client page shows the full story.
    await prisma.communication.updateMany({
      where: { leadId },
      data: { clientId: client.id },
    });
    await prisma.quote.updateMany({
      where: { leadId },
      data: { clientId: client.id },
    });

    if (opts.createProject) {
      const settings = await getSettings();
      await prisma.project.create({
        data: {
          userId: user.id,
          clientId: client.id,
          name: opts.projectName || lead.need || `${lead.name} project`,
          status: "Planning",
          billingType: "Hourly",
          hourlyRate: settings.defaultHourlyRate,
          fixedPrice: lead.estimatedValue || null,
          description: lead.need,
        },
      });
    }

    revalidatePath("/", "layout");
    return { ok: true, id: client.id };
  } catch (err) {
    return { ok: false, error: (err as Error).message };
  }
}

/** Build an invoice from a project: either its uninvoiced time or its balance. */
export async function invoiceFromProject(
  projectId: string,
  mode: "time" | "balance" = "time",
): Promise<ActionResult> {
  try {
    const user = await getCurrentUser();
    const settings = await getSettings();
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: {
        timeEntries: { where: { billable: true, invoiced: false } },
        invoices: { include: { items: true, payments: true } },
      },
    });
    if (!project) return { ok: false, error: "Project not found" };

    const rate = project.hourlyRate ?? settings.defaultHourlyRate;
    const items: ItemInput[] = [];
    const entryIds: string[] = [];

    if (mode === "time" && project.timeEntries.length) {
      // One line per task/description group keeps invoices readable.
      const groups = new Map<string, { minutes: number; rate: number }>();
      for (const entry of project.timeEntries) {
        const key = entry.description?.trim() || "Development work";
        const current = groups.get(key) ?? { minutes: 0, rate: entry.rate ?? rate };
        current.minutes += entry.minutes;
        groups.set(key, current);
        entryIds.push(entry.id);
      }
      for (const [description, group] of groups) {
        items.push({
          description,
          quantity: round2(group.minutes / 60),
          rate: group.rate,
          unit: "hours",
        });
      }
    } else {
      const alreadyBilled = project.invoices
        .filter((i) => i.status !== "Cancelled")
        .reduce((sum, inv) => sum + documentTotals(inv.items, inv).total, 0);
      const contract =
        project.billingType === "Hourly"
          ? project.estimatedHours * rate
          : (project.fixedPrice ?? 0);
      const remaining = round2(Math.max(0, contract - alreadyBilled));
      items.push({
        description: project.name,
        quantity: 1,
        rate: remaining,
        unit: "fixed",
      });
    }

    if (!items.length) {
      return { ok: false, error: "Nothing to invoice — no uninvoiced billable time." };
    }

    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + settings.invoiceDueDays);

    const invoice = await prisma.invoice.create({
      data: {
        userId: user.id,
        clientId: project.clientId,
        projectId: project.id,
        number: await nextNumber("invoice"),
        title: project.name,
        status: "Draft",
        issueDate: new Date(),
        dueDate,
        taxRate: settings.taxEnabled ? settings.taxRate : 0,
        notes: settings.invoiceNotes,
        paymentInstructions: settings.paymentInstructions,
        items: {
          create: items.map((item, order) => ({
            description: item.description,
            quantity: item.quantity,
            rate: item.rate,
            unit: item.unit ?? "hours",
            order,
          })),
        },
      },
    });

    if (entryIds.length) {
      await prisma.timeEntry.updateMany({
        where: { id: { in: entryIds } },
        data: { invoiced: true },
      });
    }

    revalidatePath("/", "layout");
    return { ok: true, id: invoice.id };
  } catch (err) {
    console.error("invoiceFromProject", err);
    return { ok: false, error: (err as Error).message };
  }
}

/** Accepting a quote spins up the project it describes. */
export async function projectFromQuote(quoteId: string): Promise<ActionResult> {
  try {
    const user = await getCurrentUser();
    const quote = await prisma.quote.findUnique({
      where: { id: quoteId },
      include: { items: true, lead: true },
    });
    if (!quote) return { ok: false, error: "Quote not found" };

    let clientId = quote.clientId;
    if (!clientId && quote.leadId) {
      const converted = await convertLead(quote.leadId);
      if (!converted.ok) return converted;
      clientId = converted.id!;
    }
    if (!clientId) return { ok: false, error: "Attach a client to this quote first" };

    const totals = documentTotals(quote.items, quote);
    const hours = quote.items
      .filter((i) => i.unit === "hours")
      .reduce((s, i) => s + i.quantity, 0);
    const settings = await getSettings();

    const project = await prisma.project.create({
      data: {
        userId: user.id,
        clientId,
        name: quote.title || `Project from ${quote.number}`,
        description: quote.description,
        status: "Planning",
        billingType: quote.pricingType === "Fixed" ? "Fixed" : "Hourly",
        hourlyRate:
          quote.pricingType === "Fixed"
            ? null
            : (quote.items[0]?.rate ?? settings.defaultHourlyRate),
        fixedPrice: quote.pricingType === "Fixed" ? totals.total : null,
        estimatedHours: round2(hours || quote.estimatedHours),
        startDate: new Date(),
      },
    });

    await prisma.quote.update({
      where: { id: quoteId },
      data: {
        status: "Accepted",
        projectId: project.id,
        clientId,
        respondedAt: new Date(),
      },
    });

    revalidatePath("/", "layout");
    return { ok: true, id: project.id };
  } catch (err) {
    return { ok: false, error: (err as Error).message };
  }
}

/** Copy a quote's lines onto a fresh invoice. */
export async function invoiceFromQuote(quoteId: string): Promise<ActionResult> {
  try {
    const user = await getCurrentUser();
    const settings = await getSettings();
    const quote = await prisma.quote.findUnique({
      where: { id: quoteId },
      include: { items: true },
    });
    if (!quote?.clientId) {
      return { ok: false, error: "Attach a client to this quote first" };
    }

    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + settings.invoiceDueDays);

    const invoice = await prisma.invoice.create({
      data: {
        userId: user.id,
        clientId: quote.clientId,
        projectId: quote.projectId,
        number: await nextNumber("invoice"),
        title: quote.title,
        status: "Draft",
        issueDate: new Date(),
        dueDate,
        discountType: quote.discountType,
        discountValue: quote.discountValue,
        taxRate: quote.taxRate,
        notes: settings.invoiceNotes,
        paymentInstructions: settings.paymentInstructions,
        items: {
          create: quote.items.map((item, order) => ({
            description: item.description,
            quantity: item.quantity,
            rate: item.rate,
            unit: item.unit,
            taxable: item.taxable,
            order,
          })),
        },
      },
    });

    revalidatePath("/", "layout");
    return { ok: true, id: invoice.id };
  } catch (err) {
    return { ok: false, error: (err as Error).message };
  }
}

/** Record a payment that settles an invoice in one click. */
export async function payInvoiceInFull(
  invoiceId: string,
  method = "E-transfer",
): Promise<ActionResult> {
  const invoice = await prisma.invoice.findUnique({
    where: { id: invoiceId },
    include: { items: true, payments: true },
  });
  if (!invoice) return { ok: false, error: "Invoice not found" };

  const totals = documentTotals(invoice.items, invoice);
  const paid = invoice.payments.reduce((s, p) => s + p.amount, 0);
  const balance = round2(totals.total - paid);
  if (balance <= 0) return { ok: false, error: "Invoice is already paid" };

  return saveEntity("payment", null, {
    invoiceId,
    clientId: invoice.clientId,
    projectId: invoice.projectId,
    amount: balance,
    date: new Date().toISOString(),
    method,
  });
}

export async function markSent(
  kind: "quote" | "invoice",
  id: string,
): Promise<ActionResult> {
  try {
    const table = kind === "quote" ? prisma.quote : prisma.invoice;
    await (table as any).update({
      where: { id },
      data: { status: "Sent", sentAt: new Date() },
    });
    revalidatePath("/", "layout");
    return { ok: true, id };
  } catch (err) {
    return { ok: false, error: (err as Error).message };
  }
}

/** Roll a recurring service forward after billing it. */
export async function rollRecurring(id: string): Promise<ActionResult> {
  try {
    const item = await prisma.recurringService.findUnique({ where: { id } });
    if (!item) return { ok: false, error: "Not found" };
    const from = item.nextBillingDate ?? new Date();
    await prisma.recurringService.update({
      where: { id },
      data: { nextBillingDate: advanceBillingDate(from, item.frequency) },
    });
    revalidatePath("/", "layout");
    return { ok: true, id };
  } catch (err) {
    return { ok: false, error: (err as Error).message };
  }
}

/** Generate an invoice for a recurring service and advance its billing date. */
export async function invoiceRecurring(id: string): Promise<ActionResult> {
  try {
    const user = await getCurrentUser();
    const settings = await getSettings();
    const item = await prisma.recurringService.findUnique({ where: { id } });
    if (!item) return { ok: false, error: "Not found" };

    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + settings.invoiceDueDays);

    const invoice = await prisma.invoice.create({
      data: {
        userId: user.id,
        clientId: item.clientId,
        projectId: item.projectId,
        number: await nextNumber("invoice"),
        title: item.name,
        status: "Draft",
        issueDate: new Date(),
        dueDate,
        taxRate: settings.taxEnabled ? settings.taxRate : 0,
        notes: settings.invoiceNotes,
        paymentInstructions: settings.paymentInstructions,
        items: {
          create: [
            {
              description: `${item.name} — ${item.frequency.toLowerCase()}`,
              quantity: 1,
              rate: item.amount,
              unit: "fixed",
              order: 0,
            },
          ],
        },
      },
    });

    await rollRecurring(id);
    revalidatePath("/", "layout");
    return { ok: true, id: invoice.id };
  } catch (err) {
    return { ok: false, error: (err as Error).message };
  }
}

// ---------------------------------------------------------------------------
// Settings, notifications, misc
// ---------------------------------------------------------------------------

export async function saveSettings(values: Values): Promise<ActionResult> {
  try {
    const settings = await getSettings();
    const numeric = new Set([
      "defaultHourlyRate",
      "taxRate",
      "invoiceNextNumber",
      "invoicePadding",
      "invoiceDueDays",
      "quoteNextNumber",
      "quotePadding",
      "quoteValidDays",
    ]);
    const booleans = new Set(["taxEnabled"]);

    const data: Values = {};
    for (const [key, raw] of Object.entries(values)) {
      if (key === "id" || key === "userId") continue;
      if (numeric.has(key)) data[key] = Number(raw) || 0;
      else if (booleans.has(key)) data[key] = raw === true || raw === "true" || raw === "on";
      else data[key] = raw ?? "";
    }

    await prisma.settings.update({ where: { id: settings.id }, data });
    revalidatePath("/", "layout");
    return { ok: true, id: settings.id };
  } catch (err) {
    return { ok: false, error: (err as Error).message };
  }
}

export async function setTheme(theme: string): Promise<ActionResult> {
  try {
    const settings = await getSettings();
    await prisma.settings.update({ where: { id: settings.id }, data: { theme } });
    return { ok: true };
  } catch (err) {
    return { ok: false, error: (err as Error).message };
  }
}

export async function markNotificationRead(
  id: string,
  read = true,
): Promise<ActionResult> {
  try {
    await prisma.notification.update({ where: { id }, data: { read } });
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (err) {
    return { ok: false, error: (err as Error).message };
  }
}

export async function markAllNotificationsRead(): Promise<ActionResult> {
  try {
    const user = await getCurrentUser();
    await prisma.notification.updateMany({
      where: { userId: user.id, read: false },
      data: { read: true },
    });
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (err) {
    return { ok: false, error: (err as Error).message };
  }
}

/** Reorder / move a kanban card. */
export async function moveCard(
  model: "task" | "lead",
  id: string,
  status: string,
  order: number,
): Promise<ActionResult> {
  try {
    const data: Values = { status, order };
    if (model === "task") {
      data.completedAt = status === "Done" ? new Date() : null;
    }
    await (prisma as unknown as Record<string, any>)[model].update({
      where: { id },
      data,
    });
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (err) {
    return { ok: false, error: (err as Error).message };
  }
}

export async function toggleRequirement(
  id: string,
  done: boolean,
): Promise<ActionResult> {
  try {
    await prisma.projectRequirement.update({ where: { id }, data: { done } });
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (err) {
    return { ok: false, error: (err as Error).message };
  }
}

export async function addRequirement(
  projectId: string,
  title: string,
  category: string,
): Promise<ActionResult> {
  try {
    const count = await prisma.projectRequirement.count({ where: { projectId } });
    const row = await prisma.projectRequirement.create({
      data: { projectId, title, category, order: count },
    });
    revalidatePath("/", "layout");
    return { ok: true, id: row.id };
  } catch (err) {
    return { ok: false, error: (err as Error).message };
  }
}

// ---------------------------------------------------------------------------
// Danger zone
// ---------------------------------------------------------------------------

/**
 * Wipes every business record while keeping the account and your business
 * settings. Used to clear the optional sample data, or to start over.
 * Guarded by a typed confirmation so it can't happen by accident.
 */
export async function clearAllData(confirmation: string): Promise<ActionResult> {
  if (confirmation !== "DELETE") {
    return { ok: false, error: 'Type DELETE exactly to confirm.' };
  }
  try {
    const user = await getCurrentUser();
    const userId = user.id;

    // Children first — SQLite enforces the foreign keys.
    await prisma.notification.deleteMany({ where: { userId } });
    await prisma.changeRequest.deleteMany({ where: { userId } });
    await prisma.projectRequirement.deleteMany({
      where: { project: { userId } },
    });
    await prisma.document.deleteMany({ where: { userId } });
    await prisma.communication.deleteMany({ where: { userId } });
    await prisma.calendarEvent.deleteMany({ where: { userId } });
    await prisma.recurringService.deleteMany({ where: { userId } });
    await prisma.expense.deleteMany({ where: { userId } });
    await prisma.payment.deleteMany({ where: { userId } });
    await prisma.invoiceItem.deleteMany({ where: { invoice: { userId } } });
    await prisma.invoice.deleteMany({ where: { userId } });
    await prisma.quoteItem.deleteMany({ where: { quote: { userId } } });
    await prisma.quote.deleteMany({ where: { userId } });
    await prisma.timeEntry.deleteMany({ where: { userId } });
    await prisma.task.deleteMany({ where: { userId } });
    await prisma.project.deleteMany({ where: { userId } });
    await prisma.lead.deleteMany({ where: { userId } });
    await prisma.client.deleteMany({ where: { userId } });
    await prisma.service.deleteMany({ where: { userId } });

    // Numbering restarts so your first real invoice is #1.
    await prisma.settings.updateMany({
      where: { userId },
      data: { invoiceNextNumber: 1, quoteNextNumber: 1 },
    });

    revalidatePath("/", "layout");
    return { ok: true };
  } catch (err) {
    console.error("clearAllData", err);
    return { ok: false, error: (err as Error).message };
  }
}

/** Creates a starter rate card so quoting works out of the box. */
export async function createStarterServices(): Promise<ActionResult> {
  try {
    const user = await getCurrentUser();
    const settings = await getSettings();
    const existing = await prisma.service.count({ where: { userId: user.id } });
    if (existing > 0) return { ok: false, error: "You already have services" };

    const rate = settings.defaultHourlyRate;
    await prisma.service.createMany({
      data: [
        {
          userId: user.id,
          name: "Website development",
          pricingType: "Hourly",
          defaultRate: rate,
          description: "Marketing sites, CMS work, performance and SEO fixes.",
        },
        {
          userId: user.id,
          name: "Web application development",
          pricingType: "Hourly",
          defaultRate: Math.round(rate * 1.15),
          description: "Full-stack product work: front end, API, database.",
        },
        {
          userId: user.id,
          name: "Mobile application development",
          pricingType: "Hourly",
          defaultRate: Math.round(rate * 1.25),
          description: "iOS and Android builds, plus store submission.",
        },
        {
          userId: user.id,
          name: "Website maintenance",
          pricingType: "Monthly",
          defaultRate: 250,
          description: "Updates, dependency patching, backups and small fixes.",
        },
        {
          userId: user.id,
          name: "Custom software",
          pricingType: "Fixed",
          defaultRate: 0,
          description: "Internal tools and integrations, quoted per project.",
        },
        {
          userId: user.id,
          name: "Technical consulting",
          pricingType: "Hourly",
          defaultRate: Math.round(rate * 1.5),
          description: "Architecture reviews, audits and estimate support.",
        },
      ],
    });

    revalidatePath("/", "layout");
    return { ok: true };
  } catch (err) {
    return { ok: false, error: (err as Error).message };
  }
}
