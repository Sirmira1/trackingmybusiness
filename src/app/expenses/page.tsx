import { prisma, getCurrentUser } from "@/lib/db";
import { monthKey, monthLabel, lastMonths, startOfMonth, startOfYear } from "@/lib/queries";
import { round2 } from "@/lib/calc";
import { ExpensesView } from "./expenses-view";

export const dynamic = "force-dynamic";

export default async function ExpensesPage() {
  const user = await getCurrentUser();

  const expenses = await prisma.expense.findMany({
    where: { userId: user.id },
    include: {
      client: { select: { id: true, name: true, company: true } },
      project: { select: { id: true, name: true } },
    },
    orderBy: { date: "desc" },
  });

  const monthStart = startOfMonth();
  const yearStart = startOfYear();
  const business = expenses.filter((e) => e.business);
  const total = (rows: typeof expenses) =>
    round2(rows.reduce((s, e) => s + e.amount + e.tax, 0));

  // Twelve month trend for the chart.
  const months = lastMonths(12);
  const buckets = new Map(months.map((key) => [key, 0]));
  for (const expense of business) {
    const key = monthKey(expense.date);
    if (buckets.has(key)) {
      buckets.set(key, round2(buckets.get(key)! + expense.amount + expense.tax));
    }
  }

  const byCategory = new Map<string, number>();
  for (const expense of business.filter((e) => e.date >= yearStart)) {
    byCategory.set(
      expense.category,
      round2((byCategory.get(expense.category) ?? 0) + expense.amount + expense.tax),
    );
  }

  return (
    <ExpensesView
      rows={expenses.map((expense) => ({
        id: expense.id,
        date: expense.date,
        description: expense.description,
        category: expense.category,
        amount: expense.amount,
        tax: expense.tax,
        method: expense.method,
        business: expense.business,
        billable: expense.billable,
        recurring: expense.recurring,
        notes: expense.notes,
        receiptUrl: expense.receiptUrl,
        clientId: expense.clientId,
        clientName: expense.client?.company || expense.client?.name || null,
        projectId: expense.projectId,
        projectName: expense.project?.name ?? null,
      }))}
      summary={{
        month: total(business.filter((e) => e.date >= monthStart)),
        year: total(business.filter((e) => e.date >= yearStart)),
        allTime: total(business),
        taxPaidYear: round2(
          business.filter((e) => e.date >= yearStart).reduce((s, e) => s + e.tax, 0),
        ),
        rebillable: total(expenses.filter((e) => e.billable)),
      }}
      trend={months.map((key) => ({ month: monthLabel(key), expenses: buckets.get(key)! }))}
      categories={[...byCategory.entries()]
        .map(([name, value]) => ({ name, value }))
        .sort((a, b) => b.value - a.value)}
    />
  );
}
