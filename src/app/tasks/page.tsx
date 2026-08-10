import { prisma, getCurrentUser } from "@/lib/db";
import { PageHeader, StatTile } from "@/components/ui";
import { startOfDay } from "@/lib/queries";
import { TaskBoard } from "./task-board";

export const dynamic = "force-dynamic";

export default async function TasksPage() {
  const user = await getCurrentUser();
  const tasks = await prisma.task.findMany({
    where: { userId: user.id },
    include: { project: { select: { id: true, name: true } } },
    orderBy: [{ order: "asc" }, { createdAt: "desc" }],
  });

  const today = startOfDay();
  const weekEnd = new Date(today.getTime() + 7 * 86_400_000);
  const open = tasks.filter((t) => t.status !== "Done");

  const rows = tasks.map((task) => ({
    id: task.id,
    name: task.name,
    status: task.status,
    order: task.order,
    priority: task.priority,
    dueDate: task.dueDate,
    estimatedHours: task.estimatedHours,
    projectId: task.projectId,
    projectName: task.project?.name ?? null,
    clientId: task.clientId,
    description: task.description,
    notes: task.notes,
  }));

  return (
    <div>
      <PageHeader
        title="My tasks"
        subtitle={`${open.length} open across every project`}
      />

      <div className="mb-4 grid grid-cols-2 gap-2.5 lg:grid-cols-5">
        <StatTile label="Open tasks" value={String(open.length)} />
        <StatTile
          label="Overdue"
          value={String(open.filter((t) => t.dueDate && t.dueDate < today).length)}
          tone="red"
        />
        <StatTile
          label="Due this week"
          value={String(
            open.filter((t) => t.dueDate && t.dueDate >= today && t.dueDate <= weekEnd)
              .length,
          )}
          tone="amber"
        />
        <StatTile
          label="In progress"
          value={String(tasks.filter((t) => t.status === "In Progress").length)}
          tone="blue"
        />
        <StatTile
          label="Blocked"
          value={String(tasks.filter((t) => t.status === "Blocked").length)}
          tone={tasks.some((t) => t.status === "Blocked") ? "red" : "gray"}
        />
      </div>

      <TaskBoard tasks={rows} />
    </div>
  );
}
