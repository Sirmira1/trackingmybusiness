"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Pause, Play, Square, Timer, Trash2 } from "lucide-react";
import {
  discardTimer,
  logTime,
  pauseTimer,
  resumeTimer,
  startTimer,
  stopTimer,
} from "@/lib/actions";
import { clock } from "@/lib/format";
import { useApp } from "./context";
import { Modal } from "./modal";

/**
 * Accepts "2h 30m", "2.5", "150m", "1:45" — logging time should never mean
 * doing arithmetic in your head.
 */
export function parseDuration(input: string): number {
  const text = input.trim().toLowerCase();
  if (!text) return 0;

  const clockMatch = text.match(/^(\d+):([0-5]?\d)$/);
  if (clockMatch) return Number(clockMatch[1]) * 60 + Number(clockMatch[2]);

  let minutes = 0;
  let matched = false;
  const hourMatch = text.match(/(\d+(?:\.\d+)?)\s*h/);
  if (hourMatch) {
    minutes += Number(hourMatch[1]) * 60;
    matched = true;
  }
  const minMatch = text.match(/(\d+(?:\.\d+)?)\s*m(?!o)/);
  if (minMatch) {
    minutes += Number(minMatch[1]);
    matched = true;
  }
  if (matched) return Math.round(minutes);

  // A bare number is hours ("2.5" = two and a half hours).
  const bare = Number(text);
  return Number.isFinite(bare) ? Math.round(bare * 60) : 0;
}

export function TimerBar({
  timer,
}: {
  timer: {
    id: string;
    seconds: number;
    description: string | null;
    projectName: string | null;
  } | null;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [elapsed, setElapsed] = useState(timer?.seconds ?? 0);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    setElapsed(timer?.seconds ?? 0);
    if (!timer) return;
    const interval = setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => clearInterval(interval);
  }, [timer]);

  if (!timer) {
    return (
      <>
        <button
          onClick={() => setOpen(true)}
          className="flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-sm font-medium text-[var(--text-muted)] hover:text-[var(--text)]"
        >
          <Play size={14} />
          <span className="hidden sm:inline">Start</span>
        </button>
        <TimerStartModal open={open} onClose={() => setOpen(false)} />
      </>
    );
  }

  return (
    <div className="flex h-9 items-center gap-2 rounded-lg border border-[var(--green)]/40 bg-[var(--green-soft)] px-2.5">
      <span className="relative flex h-2 w-2">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--green)] opacity-60" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--green)]" />
      </span>
      <span className="mono text-sm font-semibold text-[var(--green)]">
        {clock(elapsed)}
      </span>
      <span className="hidden max-w-[150px] truncate text-xs text-[var(--text-muted)] md:block">
        {timer.projectName ?? timer.description ?? "Untitled"}
      </span>
      <button
        title="Pause"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            await pauseTimer(timer.id);
            router.refresh();
          })
        }
        className="text-[var(--text-muted)] hover:text-[var(--text)]"
      >
        <Pause size={14} />
      </button>
      <button
        title="Stop and save"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            await stopTimer(timer.id);
            router.refresh();
          })
        }
        className="text-[var(--text-muted)] hover:text-[var(--green)]"
      >
        <Square size={14} />
      </button>
    </div>
  );
}

/** Paused timers get a resume/stop card on the time page. */
export function PausedTimerCard({
  entry,
}: {
  entry: { id: string; accumulatedSec: number; description: string | null };
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <div className="flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2">
      <Timer size={14} className="text-[var(--text-faint)]" />
      <span className="mono text-sm">{clock(entry.accumulatedSec)}</span>
      <span className="truncate text-xs text-[var(--text-muted)]">
        {entry.description || "Paused timer"}
      </span>
      <div className="ml-auto flex items-center gap-1">
        <button
          className="btn btn-ghost btn-sm"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              await resumeTimer(entry.id);
              router.refresh();
            })
          }
        >
          <Play size={13} /> Resume
        </button>
        <button
          className="btn btn-ghost btn-sm"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              await stopTimer(entry.id);
              router.refresh();
            })
          }
        >
          <Square size={13} /> Save
        </button>
        <button
          className="btn btn-ghost btn-sm"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              await discardTimer(entry.id);
              router.refresh();
            })
          }
        >
          <Trash2 size={13} />
        </button>
      </div>
    </div>
  );
}

export function TimerStartModal({
  open,
  onClose,
  projectId: initialProject,
  taskId: initialTask,
}: {
  open: boolean;
  onClose: () => void;
  projectId?: string;
  taskId?: string;
}) {
  const app = useApp();
  const router = useRouter();
  const [projectId, setProjectId] = useState(initialProject ?? "");
  const [taskId, setTaskId] = useState(initialTask ?? "");
  const [description, setDescription] = useState("");
  const [durationText, setDurationText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (open) {
      setProjectId(initialProject ?? "");
      setTaskId(initialTask ?? "");
      setDescription("");
      setDurationText("");
      setError(null);
    }
  }, [open, initialProject, initialTask]);

  const tasks = app.options.task.filter((t) => !projectId || t.parent === projectId);
  const minutes = parseDuration(durationText);

  function begin() {
    if (!projectId) {
      setError("Pick a project first");
      return;
    }
    startTransition(async () => {
      const result = await startTimer({ projectId, taskId: taskId || null, description });
      if (!result.ok) return setError(result.error ?? "Could not start timer");
      onClose();
      router.refresh();
    });
  }

  function log() {
    if (!projectId) {
      setError("Pick a project first");
      return;
    }
    if (minutes <= 0) {
      setError("Enter a duration like 2h 30m");
      return;
    }
    startTransition(async () => {
      const result = await logTime({
        projectId,
        taskId: taskId || null,
        minutes,
        description,
      });
      if (!result.ok) return setError(result.error ?? "Could not log time");
      onClose();
      router.refresh();
    });
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Track time"
      subtitle="Start a live timer, or log time you already worked"
      size="md"
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose} disabled={pending}>
            Cancel
          </button>
          <button className="btn btn-subtle" onClick={log} disabled={pending || !minutes}>
            Log {minutes > 0 ? `${Math.floor(minutes / 60)}h ${minutes % 60}m` : "time"}
          </button>
          <button className="btn btn-primary" onClick={begin} disabled={pending}>
            <Play size={14} /> Start timer
          </button>
        </>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label">Project *</label>
          <select
            className="input"
            value={projectId}
            onChange={(e) => {
              setProjectId(e.target.value);
              setTaskId("");
            }}
            autoFocus
          >
            <option value="">Select…</option>
            {app.options.project.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Task</label>
          <select
            className="input"
            value={taskId}
            onChange={(e) => setTaskId(e.target.value)}
          >
            <option value="">None</option>
            {tasks.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="label">What are you working on?</label>
          <input
            className="input"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Checkout webhook retries"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="label">Or enter a duration to log it right away</label>
          <input
            className="input"
            value={durationText}
            onChange={(e) => setDurationText(e.target.value)}
            placeholder="2h 30m · 2.5 · 150m · 2:30"
          />
        </div>
      </div>
      {error && (
        <p className="mt-3 rounded-md bg-[var(--red-soft)] px-3 py-2 text-xs text-[var(--red)]">
          {error}
        </p>
      )}
    </Modal>
  );
}

/** Small inline "start timer for this project" button. */
export function StartTimerButton({
  projectId,
  taskId,
  className = "btn btn-ghost btn-sm",
  label = "Start timer",
}: {
  projectId?: string;
  taskId?: string;
  className?: string;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className={className} onClick={() => setOpen(true)}>
        <Play size={13} /> {label}
      </button>
      <TimerStartModal
        open={open}
        onClose={() => setOpen(false)}
        projectId={projectId}
        taskId={taskId}
      />
    </>
  );
}
