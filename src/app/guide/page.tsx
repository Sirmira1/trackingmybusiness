import { prisma, getCurrentUser } from "@/lib/db";
import { GuideView } from "./guide-view";

export const dynamic = "force-dynamic";

export default async function GuidePage() {
  const user = await getCurrentUser();
  const userId = user.id;
  const settings = user.settings!;

  const [clients, projects, timeEntries, invoices, payments, expenses, services] =
    await Promise.all([
      prisma.client.count({ where: { userId } }),
      prisma.project.count({ where: { userId } }),
      prisma.timeEntry.count({ where: { userId } }),
      prisma.invoice.count({ where: { userId } }),
      prisma.payment.count({ where: { userId } }),
      prisma.expense.count({ where: { userId } }),
      prisma.service.count({ where: { userId } }),
    ]);

  return (
    <GuideView
      progress={{
        businessDetails: Boolean(settings.businessName || settings.ownerName),
        services,
        clients,
        projects,
        timeEntries,
        invoices,
        payments,
        expenses,
      }}
      currency={settings.currency}
      taxName={settings.taxName}
    />
  );
}
