"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Circle, Columns3, List, Play, Plus } from "lucide-react";
import { PRIORITIES, PRIORITY_TONE, TASK_STATUSES, TASK_STATUS_TONE } from "@/lib/constants";
import { dueLabel, fmtDate, hours as fmtHours } from "@/lib/format";
import { moveCard, patchEntity } from "@/lib/actions";
import { Badge, Card, EmptyState, StatusBadge } from "@/components/ui";
import { FilterBar, Segmented } from "@/components/filter-bar";
import { KanbanBoard } from "@/components/kanban";
import { useApp } from "@/components/context";
import { TimerStartModal } from "@/components/timer-widget";

export type TaskRow = {
  id: string;
  name: string;
  status: string;
  order: number;
  priority: string;
  dueDate: Date | null;
  estimatedHours: number;
  projectId: string | null;
  projectName: string | null;
  clientId: string | null;
  description: string | null;
  notes: string | null;
};

export function TaskBoard({
  tasks,
  defaults,
  showProject = true,
  showFilters = true,
}: {
  tasks: TaskRow[];
  defaults?: Record<string, unknown>;
  showProject?: boolean;
  showFilters?: boolean;
}) {
  const app = useApp();
  const router = useRouter();
  const [view, setView] = useState<"board" | "list">("board");
  const [search, setSearch] = useState("");
  const [priority, setPriority] = useState("");
  const [projectFilter, setProjectFilter] = useState("");
  const [hideDone, setHideDone] = useState(false);
  const [timerTask, setTimerTask] = useState<TaskRow | null>(null);
  const [, startTransition] = useTransition();

  const projectNames = useMemo(
    () => [...new Set(tasks.map((t) => t.projectName).filter(Boolean))].sort() as string[],
    [tasks],
  );

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return tasks.filter((task) => {
      if (hideDone && task.status === "Done") return false;
      if (priority && task.priority !== priority) return false;
      if (projectFilter && task.projectName !== projectFilter) return false;
      if (!term) return true;
      return [task.name, task.description, task.projectName, task.notes]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term));
    });
  }, [tasks, search, priority, projectFilter, hideDone]);

  function handleMove(id: string, status: string, order: number) {
    startTransition(async () => {
      await moveCard("task", id, status, order);
      router.refresh();
    });
  }

  function toggleDone(task: TaskRow) {
    startTransition(async () => {
      await patchEntity("task", task.id, {
        status: task.status === "Done" ? "To Do" : "Done",
      });
      router.refresh();
    });
  }

  const columns = TASK_STATUSES.map((status) => ({
    id: status,
    label: status,
    tone: TASK_STATUS_TONE[status],
  }));

  return (
    <div>
      {showFilters && (
        <FilterBar
          search={search}
          onSearch={setSearch}
          placeholder="Search tasks…"
          filters={[
            { label: "Priority", value: priority, options: PRIORITIES, onChange: setPriority },
            ...(showProject && projectNames.length
              ? [
                  {
                    label: "Project",
                    value: projectFilter,
                    options: projectNames,
                    onChange: setProjectFilter,
                  },
                ]
              : []),
          ]}
          right={
            <>
              <label className="flex cursor-pointer items-center gap-1.5 text-xs text-[var(--text-muted)]">
                <input
                  type="checkbox"
                  className="h-3.5 w-3.5 accent-[var(--accent)]"
                  checked={hideDone}
                  onChange={(e) => setHideDone(e.target.checked)}
                />
                Hide done
              </label>
              <button
                className="btn btn-primary btn-sm"
                onClick={() => app.openEntity("task", { defaults })}
              >
                <Plus size={14} /> Task
              </button>
              <Segmented
                value={view}
                onChange={setView}
                options={[
                  { value: "board", label: <Columns3 size={13} /> },
                  { value: "list", label: <List size={13} /> },
                ]}
              />
            </>
          }
        />
      )}

      {filtered.length === 0 ? (
        <Card>
          <EmptyState
            title="No tasks here"
            hint="Break the work into tasks so nothing gets forgotten."
            action={
              <button
                className="btn btn-primary"
                onClick={() => app.openEntity("task", { defaults })}
              >
                <Plus size={14} /> New task
              </button>
            }
          />
        </Card>
      ) : view === "board" ? (
        <KanbanBoard
          id="task-board"
          columns={columns}
          items={filtered}
          onMove={handleMove}
          onAdd={(status) => app.openEntity("task", { defaults: { ...defaults, status } })}
          renderCard={(task) => (
            <div
              className="card cursor-grab p-3 active:cursor-grabbing"
              onClick={() => app.openEntity("task", { record: task })}
            >
              <p
                className={`text-sm ${
                  task.status === "Done"
                    ? "text-[var(--text-faint)] line-through"
                    : "text-[var(--text)]"
                }`}
              >
                {task.name}
              </p>
              {showProject && task.projectName && (
                <p className="mt-1 truncate text-xs text-[var(--text-faint)]">
                  {task.projectName}
                </p>
              )}
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                {task.priority !== "Medium" && (
                  <Badge tone={PRIORITY_TONE[task.priority]}>{task.priority}</Badge>
                )}
                {task.dueDate && (
                  <span
                    className={`text-[0.68rem] ${
                      task.dueDate.getTime() < Date.now() && task.status !== "Done"
                        ? "text-[var(--red)]"
                        : "text-[var(--text-faint)]"
                    }`}
                  >
                    {dueLabel(task.dueDate)}
                  </span>
                )}
                {task.estimatedHours > 0 && (
                  <span className="text-[0.68rem] text-[var(--text-faint)]">
                    {fmtHours(task.estimatedHours, 1)}
                  </span>
                )}
                {task.projectId && (
                  <button
                    className="ml-auto text-[var(--text-faint)] hover:text-[var(--green)]"
                    title="Start timer"
                    onClick={(e) => {
                      e.stopPropagation();
                      setTimerTask(task);
                    }}
                  >
                    <Play size={12} />
                  </button>
                )}
              </div>
            </div>
          )}
        />
      ) : (
        <Card padded={false}>
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th className="w-8" />
                  <th>Task</th>
                  {showProject && <th>Project</th>}
                  <th>Status</th>
                  <th>Priority</th>
                  <th>Due</th>
                  <th className="text-right">Est.</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {filtered.map((task) => (
                  <tr key={task.id}>
                    <td>
                      <button onClick={() => toggleDone(task)} aria-label="Toggle done">
                        {task.status === "Done" ? (
                          <CheckCircle2 size={15} className="text-[var(--green)]" />
                        ) : (
                          <Circle size={15} className="text-[var(--text-faint)]" />
                        )}
                      </button>
                    </td>
                    <td>
                      <button
                        className="text-left"
                        onClick={() => app.openEntity("task", { record: task })}
                      >
                        <span
                          className={
                            task.status === "Done"
                              ? "text-[var(--text-faint)] line-through"
                              : ""
                          }
                        >
                          {task.name}
                        </span>
                      </button>
                    </td>
                    {showProject && (
                      <td className="text-[var(--text-muted)]">
                        {task.projectId ? (
                          <Link href={`/projects/${task.projectId}`} className="link">
                            {task.projectName}
                          </Link>
                        ) : (
                          "—"
                        )}
                      </td>
                    )}
                    <td>
                      <StatusBadge status={task.status} map={TASK_STATUS_TONE} />
                    </td>
                    <td>
                      <Badge tone={PRIORITY_TONE[task.priority]}>{task.priority}</Badge>
                    </td>
                    <td
                      className={
                        task.dueDate &&
                        task.dueDate.getTime() < Date.now() &&
                        task.status !== "Done"
                          ? "text-[var(--red)]"
                          : "text-[var(--text-muted)]"
                      }
                    >
                      {task.dueDate ? fmtDate(task.dueDate, "MMM d, yy") : "—"}
                    </td>
                    <td className="tnum text-right text-[var(--text-muted)]">
                      {task.estimatedHours ? fmtHours(task.estimatedHours, 1) : "—"}
                    </td>
                    <td className="text-right">
                      {task.projectId && (
                        <button
                          className="btn btn-ghost btn-sm"
                          onClick={() => setTimerTask(task)}
                        >
                          <Play size={12} />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <TimerStartModal
        open={!!timerTask}
        onClose={() => setTimerTask(null)}
        projectId={timerTask?.projectId ?? undefined}
        taskId={timerTask?.id}
      />
    </div>
  );
}
