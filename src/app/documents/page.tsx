import { prisma, getCurrentUser } from "@/lib/db";
import { DocumentsView } from "./documents-view";

export const dynamic = "force-dynamic";

export default async function DocumentsPage() {
  const user = await getCurrentUser();

  const documents = await prisma.document.findMany({
    where: { userId: user.id },
    include: {
      client: { select: { id: true, name: true, company: true } },
      project: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <DocumentsView
      rows={documents.map((doc) => ({
        id: doc.id,
        name: doc.name,
        category: doc.category,
        fileName: doc.fileName,
        fileUrl: doc.fileUrl,
        mimeType: doc.mimeType,
        size: doc.size,
        notes: doc.notes,
        createdAt: doc.createdAt,
        clientId: doc.clientId,
        clientName: doc.client?.company || doc.client?.name || null,
        projectId: doc.projectId,
        projectName: doc.project?.name ?? null,
      }))}
    />
  );
}
