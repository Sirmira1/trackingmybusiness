import { prisma, getCurrentUser } from "@/lib/db";
import { clientStats } from "@/lib/calc";
import { ClientsView } from "./clients-view";

export const dynamic = "force-dynamic";

export default async function ClientsPage() {
  const user = await getCurrentUser();

  const clients = await prisma.client.findMany({
    where: { userId: user.id },
    include: {
      projects: { select: { id: true, status: true, name: true } },
      payments: { select: { amount: true } },
      timeEntries: { select: { minutes: true } },
      communications: { select: { date: true }, orderBy: { date: "desc" }, take: 1 },
      expenses: { select: { amount: true, tax: true, business: true } },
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
    },
    orderBy: { name: "asc" },
  });

  const rows = clients.map((client) => {
    const stats = clientStats(client);
    return {
      id: client.id,
      name: client.name,
      company: client.company,
      email: client.email,
      phone: client.phone,
      website: client.website,
      address: client.address,
      notes: client.notes,
      status: client.status,
      preferredContact: client.preferredContact,
      tags: client.tags,
      nextFollowUp: client.nextFollowUp,
      createdAt: client.createdAt,
      ...stats,
    };
  });

  return <ClientsView rows={rows} />;
}
