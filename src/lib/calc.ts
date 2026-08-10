/**
 * Every derived business number in the app is computed here — nothing money
 * related is stored twice. If a payment, time entry or expense changes, these
 * functions produce the new totals on the next read.
 */

export const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

export type LineItem = {
  quantity: number;
  rate: number;
  taxable?: boolean;
};

export type DocumentTotals = {
  subtotal: number;
  discount: number;
  taxableBase: number;
  tax: number;
  total: number;
};

/**
 * Shared by quotes and invoices. Discounts apply to the subtotal and are
 * distributed proportionally, so tax is only charged on the discounted value of
 * the taxable lines.
 */
export function documentTotals(
  items: LineItem[],
  opts: {
    discountType?: string | null;
    discountValue?: number | null;
    taxRate?: number | null;
  } = {},
): DocumentTotals {
  const subtotal = items.reduce(
    (sum, i) => sum + Number(i.quantity || 0) * Number(i.rate || 0),
    0,
  );
  const taxableSubtotal = items.reduce(
    (sum, i) =>
      i.taxable === false ? sum : sum + Number(i.quantity || 0) * Number(i.rate || 0),
    0,
  );

  const discountType = opts.discountType ?? "none";
  const discountValue = Number(opts.discountValue ?? 0);
  let discount = 0;
  if (discountType === "percent") discount = subtotal * (discountValue / 100);
  else if (discountType === "fixed") discount = discountValue;
  discount = Math.min(Math.max(discount, 0), subtotal);

  const discountRatio = subtotal > 0 ? 1 - discount / subtotal : 1;
  const taxableBase = taxableSubtotal * discountRatio;
  const tax = taxableBase * (Number(opts.taxRate ?? 0) / 100);
  const total = subtotal - discount + tax;

  return {
    subtotal: round2(subtotal),
    discount: round2(discount),
    taxableBase: round2(taxableBase),
    tax: round2(tax),
    total: round2(total),
  };
}

export type InvoiceLike = {
  id: string;
  status: string;
  dueDate?: Date | string | null;
  discountType?: string | null;
  discountValue?: number | null;
  taxRate?: number | null;
  items?: LineItem[];
  payments?: { amount: number }[];
};

export type InvoiceTotals = DocumentTotals & {
  paid: number;
  balance: number;
  /** Status after applying payments and the due date. */
  status: string;
  isOverdue: boolean;
  daysOverdue: number;
};

export function invoiceTotals(invoice: InvoiceLike): InvoiceTotals {
  const totals = documentTotals(invoice.items ?? [], invoice);
  const paid = round2(
    (invoice.payments ?? []).reduce((s, p) => s + Number(p.amount || 0), 0),
  );
  const balance = round2(totals.total - paid);

  const due = invoice.dueDate ? new Date(invoice.dueDate) : null;
  const now = new Date();
  const overdueDays =
    due && balance > 0.005
      ? Math.floor((now.getTime() - due.getTime()) / 86_400_000)
      : 0;

  let status = invoice.status;
  if (status !== "Draft" && status !== "Cancelled") {
    if (totals.total > 0 && balance <= 0.005) status = "Paid";
    else if (paid > 0.005) status = "Partially Paid";
    else if (overdueDays > 0) status = "Overdue";
  }
  // A partially paid invoice past its due date still needs chasing.
  const isOverdue =
    status !== "Draft" && status !== "Cancelled" && overdueDays > 0 && balance > 0.005;

  return {
    ...totals,
    paid,
    balance,
    status: isOverdue && status === "Partially Paid" ? "Partially Paid" : status,
    isOverdue,
    daysOverdue: Math.max(0, overdueDays),
  };
}

/** Invoices that still represent money owed to me. */
export function isReceivable(status: string) {
  return status !== "Draft" && status !== "Cancelled";
}

export type QuoteLike = {
  status: string;
  expiryDate?: Date | string | null;
  discountType?: string | null;
  discountValue?: number | null;
  taxRate?: number | null;
  items?: LineItem[];
};

export function quoteTotals(quote: QuoteLike) {
  const totals = documentTotals(quote.items ?? [], quote);
  const expiry = quote.expiryDate ? new Date(quote.expiryDate) : null;
  const expired =
    !!expiry &&
    expiry.getTime() < Date.now() &&
    ["Draft", "Sent", "Viewed"].includes(quote.status);
  return {
    ...totals,
    status: expired ? "Expired" : quote.status,
    isExpired: expired,
    expiringSoon:
      !!expiry &&
      !expired &&
      ["Sent", "Viewed"].includes(quote.status) &&
      expiry.getTime() - Date.now() < 7 * 86_400_000,
  };
}

// ---------------------------------------------------------------------------
// Projects
// ---------------------------------------------------------------------------

export type ProjectLike = {
  id: string;
  status: string;
  billingType: string;
  hourlyRate?: number | null;
  fixedPrice?: number | null;
  estimatedHours: number;
  estimatedExpenses: number;
  progress: number;
  targetDate?: Date | string | null;
  completedDate?: Date | string | null;
  timeEntries?: { minutes: number; billable: boolean; rate?: number | null }[];
  expenses?: { amount: number; tax: number; business: boolean }[];
  invoices?: InvoiceLike[];
  payments?: { amount: number; invoiceId?: string | null }[];
  tasks?: { status: string }[];
  changeRequests?: {
    status: string;
    additionalCost: number;
    additionalHours: number;
    appliedToProject: boolean;
  }[];
};

export type ProjectStats = {
  hoursWorked: number;
  billableHours: number;
  nonBillableHours: number;
  estimatedHours: number;
  hoursRemaining: number;
  hoursVariance: number;
  overEstimate: boolean;
  /** What the project is worth under its contract, incl. approved changes. */
  contractValue: number;
  /** Value of tracked billable time at the applicable rate (hourly work). */
  earnedValue: number;
  billed: number;
  collected: number;
  outstanding: number;
  /** Contract value not yet invoiced. */
  unbilled: number;
  expenses: number;
  revenue: number;
  profit: number;
  margin: number;
  projectedProfit: number;
  /** Value earned per hour spent so far. Only meaningful once work is done. */
  effectiveRate: number;
  /** What the project pays per hour if the remaining estimate holds. */
  projectedRate: number;
  /** The rate to judge the project by: projected while open, actual once done. */
  comparableRate: number;
  targetRate: number;
  progress: number;
  taskProgress: number | null;
  isOverdue: boolean;
  daysToDeadline: number | null;
  approvedChangeValue: number;
  approvedChangeHours: number;
};

export function projectStats(
  project: ProjectLike,
  defaultRate = 0,
): ProjectStats {
  const entries = project.timeEntries ?? [];
  const minutes = entries.reduce((s, e) => s + Number(e.minutes || 0), 0);
  const billableMinutes = entries
    .filter((e) => e.billable)
    .reduce((s, e) => s + Number(e.minutes || 0), 0);
  const hoursWorked = round2(minutes / 60);
  const billableHours = round2(billableMinutes / 60);

  const rate = Number(project.hourlyRate ?? 0) || defaultRate;

  // Approved change requests extend both the budget and the estimate.
  const changes = (project.changeRequests ?? []).filter(
    (c) => c.appliedToProject && ["Approved", "Completed"].includes(c.status),
  );
  const approvedChangeValue = round2(
    changes.reduce((s, c) => s + Number(c.additionalCost || 0), 0),
  );
  const approvedChangeHours = round2(
    changes.reduce((s, c) => s + Number(c.additionalHours || 0), 0),
  );

  const estimatedHours = round2(
    Number(project.estimatedHours || 0) + approvedChangeHours,
  );

  // Value of billable time, using the rate captured on each entry when present.
  const earnedValue = round2(
    entries
      .filter((e) => e.billable)
      .reduce(
        (s, e) => s + (Number(e.minutes || 0) / 60) * (Number(e.rate ?? 0) || rate),
        0,
      ),
  );

  const baseContract =
    project.billingType === "Hourly"
      ? estimatedHours * rate
      : Number(project.fixedPrice ?? 0);
  const contractValue = round2(baseContract + approvedChangeValue);

  const invoices = (project.invoices ?? []).filter((i) => isReceivable(i.status));
  const invoiceViews = invoices.map(invoiceTotals);
  const billed = round2(invoiceViews.reduce((s, i) => s + i.total, 0));
  const collectedFromInvoices = round2(
    invoiceViews.reduce((s, i) => s + i.paid, 0),
  );
  // Payments booked straight against the project (deposits, cash) count too.
  const directPayments = round2(
    (project.payments ?? [])
      .filter((p) => !p.invoiceId)
      .reduce((s, p) => s + Number(p.amount || 0), 0),
  );
  const collected = round2(collectedFromInvoices + directPayments);
  const outstanding = round2(Math.max(0, billed - collectedFromInvoices));

  const expenses = round2(
    (project.expenses ?? [])
      .filter((e) => e.business !== false)
      .reduce((s, e) => s + Number(e.amount || 0) + Number(e.tax || 0), 0),
  );

  // Revenue recognised = what has been billed, plus any un-invoiced deposits.
  const revenue = round2(billed + directPayments);
  const profit = round2(revenue - expenses);
  const margin = revenue > 0 ? round2((profit / revenue) * 100) : 0;
  const projectedProfit = round2(
    Math.max(contractValue, revenue) -
      Math.max(expenses, Number(project.estimatedExpenses || 0)),
  );

  // "Am I undercharging?" — use billed money once it exists, otherwise the
  // contract value, divided by every hour actually spent.
  const rateBase = revenue > 0 ? revenue : contractValue;
  const effectiveRate = hoursWorked > 0 ? round2(rateBase / hoursWorked) : 0;
  const targetRate =
    estimatedHours > 0 ? round2(contractValue / estimatedHours) : rate;

  // Mid-project, revenue-so-far over hours-so-far flatters a deposit-heavy
  // project. Dividing the whole contract by the hours it will realistically
  // take (never fewer than those already spent) is the honest number.
  const projectedHours = Math.max(estimatedHours, hoursWorked);
  const projectedRate =
    projectedHours > 0 ? round2(contractValue / projectedHours) : 0;
  const isFinished = ["Completed", "Cancelled"].includes(project.status);
  const comparableRate = isFinished ? effectiveRate : projectedRate;

  const tasks = project.tasks ?? [];
  const taskProgress =
    tasks.length > 0
      ? Math.round(
          (tasks.filter((t) => t.status === "Done").length / tasks.length) * 100,
        )
      : null;

  // Manual progress wins; otherwise fall back to tasks, then to hours burned.
  const hourProgress =
    estimatedHours > 0
      ? Math.min(100, Math.round((hoursWorked / estimatedHours) * 100))
      : 0;
  const progress =
    project.status === "Completed"
      ? 100
      : project.progress > 0
        ? project.progress
        : (taskProgress ?? hourProgress);

  const target = project.targetDate ? new Date(project.targetDate) : null;
  const daysToDeadline = target
    ? Math.ceil((target.getTime() - Date.now()) / 86_400_000)
    : null;
  const isOverdue =
    !!target &&
    !project.completedDate &&
    !["Completed", "Cancelled"].includes(project.status) &&
    target.getTime() < Date.now();

  return {
    hoursWorked,
    billableHours,
    nonBillableHours: round2(hoursWorked - billableHours),
    estimatedHours,
    hoursRemaining: round2(Math.max(0, estimatedHours - hoursWorked)),
    hoursVariance: round2(hoursWorked - estimatedHours),
    overEstimate: estimatedHours > 0 && hoursWorked > estimatedHours,
    contractValue,
    earnedValue,
    billed,
    collected,
    outstanding,
    unbilled: round2(Math.max(0, contractValue - billed)),
    expenses,
    revenue,
    profit,
    margin,
    projectedProfit,
    effectiveRate,
    projectedRate,
    comparableRate,
    targetRate,
    progress,
    taskProgress,
    isOverdue,
    daysToDeadline,
    approvedChangeValue,
    approvedChangeHours,
  };
}

// ---------------------------------------------------------------------------
// Clients
// ---------------------------------------------------------------------------

export type ClientStats = {
  lifetimeValue: number;
  outstanding: number;
  billed: number;
  expenses: number;
  profit: number;
  hours: number;
  projectCount: number;
  activeProjects: number;
  lastInteraction: Date | null;
};

export function clientStats(client: {
  payments?: { amount: number }[];
  invoices?: InvoiceLike[];
  expenses?: { amount: number; tax: number; business: boolean }[];
  timeEntries?: { minutes: number }[];
  projects?: { status: string; updatedAt?: Date }[];
  communications?: { date: Date | string }[];
}): ClientStats {
  const invoiceViews = (client.invoices ?? [])
    .filter((i) => isReceivable(i.status))
    .map(invoiceTotals);

  const lifetimeValue = round2(
    (client.payments ?? []).reduce((s, p) => s + Number(p.amount || 0), 0),
  );
  const billed = round2(invoiceViews.reduce((s, i) => s + i.total, 0));
  const outstanding = round2(invoiceViews.reduce((s, i) => s + i.balance, 0));
  const expenses = round2(
    (client.expenses ?? [])
      .filter((e) => e.business !== false)
      .reduce((s, e) => s + Number(e.amount || 0) + Number(e.tax || 0), 0),
  );
  const hours = round2(
    (client.timeEntries ?? []).reduce((s, t) => s + Number(t.minutes || 0), 0) / 60,
  );

  const comms = (client.communications ?? [])
    .map((c) => new Date(c.date))
    .sort((a, b) => b.getTime() - a.getTime());

  return {
    lifetimeValue,
    outstanding,
    billed,
    expenses,
    profit: round2(billed - expenses),
    hours,
    projectCount: (client.projects ?? []).length,
    activeProjects: (client.projects ?? []).filter((p) =>
      ["Planning", "Quoted", "Active", "Waiting on Client", "Paused"].includes(
        p.status,
      ),
    ).length,
    lastInteraction: comms[0] ?? null,
  };
}

// ---------------------------------------------------------------------------
// Recurring revenue
// ---------------------------------------------------------------------------

export function monthlyEquivalent(amount: number, frequency: string) {
  switch (frequency) {
    case "Weekly":
      return round2((amount * 52) / 12);
    case "Quarterly":
      return round2(amount / 3);
    case "Yearly":
      return round2(amount / 12);
    default:
      return round2(amount);
  }
}

export function advanceBillingDate(from: Date, frequency: string) {
  const d = new Date(from);
  switch (frequency) {
    case "Weekly":
      d.setDate(d.getDate() + 7);
      break;
    case "Quarterly":
      d.setMonth(d.getMonth() + 3);
      break;
    case "Yearly":
      d.setFullYear(d.getFullYear() + 1);
      break;
    default:
      d.setMonth(d.getMonth() + 1);
  }
  return d;
}

/** Elapsed seconds of a timer entry, including the currently running segment. */
export function timerSeconds(entry: {
  running: boolean;
  runningSince?: Date | string | null;
  accumulatedSec: number;
}) {
  const base = Number(entry.accumulatedSec || 0);
  if (!entry.running || !entry.runningSince) return base;
  const since = new Date(entry.runningSince).getTime();
  return base + Math.max(0, Math.floor((Date.now() - since) / 1000));
}
