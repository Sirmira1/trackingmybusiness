import { prisma, getCurrentUser } from "@/lib/db";
import { invoiceTotals } from "@/lib/calc";
import { CalendarView, type CalendarItem } from "./calendar-view";

export const dynamic = "force-dynamic";

export default async function CalendarPage() {
  const user = await getCurrentUser();
  const userId = user.id;

  const [events, projects, tasks, invoices, clients, leads, communications, recurring] =
    await Promise.all([
      prisma.calendarEvent.findMany({
        where: { userId },
        include: {
          client: { select: { id: true, name: true, company: true } },
          project: { select: { id: true, name: true } },
        },
      }),
      prisma.project.findMany({
        where: { userId, targetDate: { not: null } },
        select: {
          id: true,
          name: true,
          targetDate: true,
          status: true,
          client: { select: { name: true, company: true } },
        },
      }),
      prisma.task.findMany({
        where: { userId, dueDate: { not: null }, status: { not: "Done" } },
        select: {
          id: true,
          name: true,
          dueDate: true,
          projectId: true,
          project: { select: { name: true } },
        },
      }),
      prisma.invoice.findMany({
        where: { userId, dueDate: { not: null } },
        include: { items: true, payments: true, client: { select: { name: true } } },
      }),
      prisma.client.findMany({
        where: { userId, nextFollowUp: { not: null } },
        select: { id: true, name: true, company: true, nextFollowUp: true },
      }),
      prisma.lead.findMany({
        where: { userId, nextFollowUp: { not: null }, status: { notIn: ["Won", "Lost"] } },
        select: { id: true, name: true, company: true, nextFollowUp: true },
      }),
      prisma.communication.findMany({
        where: { userId, followUpDate: { not: null }, followUpDone: false },
        include: { client: { select: { id: true, name: true } } },
      }),
      prisma.recurringService.findMany({
        where: { userId, active: true, nextBillingDate: { not: null } },
        include: { client: { select: { name: true } } },
      }),
    ]);

  const items: CalendarItem[] = [
    ...events.map((event) => ({
      id: `event-${event.id}`,
      kind: "event" as const,
      title: event.title,
      subtitle: event.client?.company || event.client?.name || event.location || "",
      date: event.start,
      allDay: event.allDay,
      href: event.projectId ? `/projects/${event.projectId}` : "/calendar",
      type: event.type,
      recordId: event.id,
    })),
    ...projects
      .filter((p) => !["Completed", "Cancelled"].includes(p.status))
      .map((project) => ({
        id: `project-${project.id}`,
        kind: "deadline" as const,
        title: project.name,
        subtitle: project.client.company || project.client.name,
        date: project.targetDate!,
        allDay: true,
        href: `/projects/${project.id}`,
        type: "Project deadline",
      })),
    ...tasks.map((task) => ({
      id: `task-${task.id}`,
      kind: "task" as const,
      title: task.name,
      subtitle: task.project?.name ?? "",
      date: task.dueDate!,
      allDay: true,
      href: task.projectId ? `/projects/${task.projectId}` : "/tasks",
      type: "Task due",
    })),
    ...invoices
      .filter((invoice) => invoiceTotals(invoice).balance > 0.005)
      .map((invoice) => ({
        id: `invoice-${invoice.id}`,
        kind: "invoice" as const,
        title: `${invoice.number} due`,
        subtitle: invoice.client.name,
        date: invoice.dueDate!,
        allDay: true,
        href: `/invoices/${invoice.id}`,
        type: "Invoice due",
      })),
    ...clients.map((client) => ({
      id: `client-follow-${client.id}`,
      kind: "followup" as const,
      title: `Follow up: ${client.company || client.name}`,
      subtitle: "Client follow-up",
      date: client.nextFollowUp!,
      allDay: true,
      href: `/clients/${client.id}`,
      type: "Follow-up",
    })),
    ...leads.map((lead) => ({
      id: `lead-follow-${lead.id}`,
      kind: "followup" as const,
      title: `Follow up: ${lead.company || lead.name}`,
      subtitle: "Lead follow-up",
      date: lead.nextFollowUp!,
      allDay: true,
      href: "/leads",
      type: "Follow-up",
    })),
    ...communications.map((row) => ({
      id: `comm-follow-${row.id}`,
      kind: "followup" as const,
      title: `Follow up: ${row.client?.name ?? row.summary}`,
      subtitle: row.summary,
      date: row.followUpDate!,
      allDay: true,
      href: row.clientId ? `/clients/${row.clientId}` : "/communications",
      type: "Follow-up",
    })),
    ...recurring.map((item) => ({
      id: `recurring-${item.id}`,
      kind: "recurring" as const,
      title: `${item.name} bills`,
      subtitle: item.client.name,
      date: item.nextBillingDate!,
      allDay: true,
      href: "/recurring",
      type: "Recurring billing",
    })),
  ];

  return <CalendarView items={items} />;
}
