import { prisma, getCurrentUser } from "@/lib/db";
import { CommunicationsView } from "./communications-view";

export const dynamic = "force-dynamic";

export default async function CommunicationsPage() {
  const user = await getCurrentUser();

  const [communications, quietClients] = await Promise.all([
    prisma.communication.findMany({
      where: { userId: user.id },
      include: {
        client: { select: { id: true, name: true, company: true } },
        lead: { select: { id: true, name: true, company: true } },
        project: { select: { id: true, name: true } },
      },
      orderBy: { date: "desc" },
    }),
    prisma.client.findMany({
      where: { userId: user.id, status: "Active" },
      include: {
        communications: { orderBy: { date: "desc" }, take: 1, select: { date: true } },
      },
    }),
  ]);

  const cutoff = new Date(Date.now() - 45 * 86_400_000);

  return (
    <CommunicationsView
      rows={communications.map((row) => ({
        id: row.id,
        date: row.date,
        type: row.type,
        direction: row.direction,
        summary: row.summary,
        notes: row.notes,
        followUpDate: row.followUpDate,
        followUpDone: row.followUpDone,
        clientId: row.clientId,
        clientName: row.client?.company || row.client?.name || null,
        leadName: row.lead?.company || row.lead?.name || null,
        projectId: row.projectId,
        projectName: row.project?.name ?? null,
      }))}
      quiet={quietClients
        .filter(
          (client) =>
            !client.communications[0] || client.communications[0].date < cutoff,
        )
        .map((client) => ({
          id: client.id,
          name: client.company || client.name,
          lastContact: client.communications[0]?.date ?? null,
        }))}
    />
  );
}
