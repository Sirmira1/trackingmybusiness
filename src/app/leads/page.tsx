import { prisma, getCurrentUser } from "@/lib/db";
import { LeadsView } from "./leads-view";

export const dynamic = "force-dynamic";

export default async function LeadsPage() {
  const user = await getCurrentUser();
  const leads = await prisma.lead.findMany({
    where: { userId: user.id },
    orderBy: [{ order: "asc" }, { createdAt: "desc" }],
  });

  const closed = leads.filter((l) => ["Won", "Lost"].includes(l.status));
  const won = leads.filter((l) => l.status === "Won");
  const open = leads.filter((l) => !["Won", "Lost"].includes(l.status));

  return (
    <LeadsView
      leads={leads}
      summary={{
        total: leads.length,
        open: open.length,
        pipelineValue: open.reduce((s, l) => s + l.estimatedValue, 0),
        weightedValue: open.reduce(
          (s, l) => s + l.estimatedValue * (l.probability / 100),
          0,
        ),
        wonValue: won.reduce((s, l) => s + l.estimatedValue, 0),
        conversion: closed.length ? (won.length / closed.length) * 100 : 0,
        wonCount: won.length,
        lostCount: closed.length - won.length,
      }}
    />
  );
}
