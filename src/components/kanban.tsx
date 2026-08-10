"use client";

import { useEffect, useMemo, useState } from "react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { Tone } from "@/lib/constants";
import { toneColor } from "./ui";

export type KanbanItem = {
  id: string;
  status: string;
  order: number;
};

export type KanbanColumn = {
  id: string;
  label: string;
  tone?: Tone;
  /** Optional summary shown under the column title (e.g. total value). */
  meta?: string;
};

/**
 * Drag-and-drop board shared by the leads pipeline and the task board.
 * Moves are applied optimistically, then persisted through `onMove`.
 */
export function KanbanBoard<T extends KanbanItem>({
  columns,
  items,
  renderCard,
  onMove,
  onAdd,
  columnWidth = 288,
  id = "board",
}: {
  columns: KanbanColumn[];
  items: T[];
  renderCard: (item: T) => React.ReactNode;
  onMove: (id: string, status: string, order: number) => void;
  onAdd?: (status: string) => void;
  columnWidth?: number;
  /** Stable id so dnd-kit's accessibility ids match between server and client. */
  id?: string;
}) {
  const [local, setLocal] = useState(items);
  const [activeId, setActiveId] = useState<string | null>(null);

  // Server data wins whenever it changes (after a refresh or an edit).
  useEffect(() => setLocal(items), [items]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const grouped = useMemo(() => {
    const map = new Map<string, T[]>();
    for (const column of columns) map.set(column.id, []);
    for (const item of local) {
      if (!map.has(item.status)) map.set(item.status, []);
      map.get(item.status)!.push(item);
    }
    for (const list of map.values()) list.sort((a, b) => a.order - b.order);
    return map;
  }, [local, columns]);

  const activeItem = local.find((i) => i.id === activeId) ?? null;

  function handleDragStart(event: DragStartEvent) {
    setActiveId(String(event.active.id));
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    setActiveId(null);
    if (!over) return;

    const activeItem = local.find((i) => i.id === active.id);
    if (!activeItem) return;

    // Dropping on a column header/empty area gives the column id directly.
    const overItem = local.find((i) => i.id === over.id);
    const targetStatus = overItem?.status ?? String(over.id);
    if (!columns.some((c) => c.id === targetStatus)) return;

    const column = (grouped.get(targetStatus) ?? []).filter((i) => i.id !== active.id);
    const overIndex = overItem
      ? column.findIndex((i) => i.id === overItem.id)
      : column.length;
    const insertAt = overIndex === -1 ? column.length : overIndex;

    if (activeItem.status === targetStatus) {
      const current = grouped.get(targetStatus) ?? [];
      const from = current.findIndex((i) => i.id === active.id);
      const to = overItem ? current.findIndex((i) => i.id === overItem.id) : current.length - 1;
      if (from === to) return;
      const reordered = arrayMove(current, from, to);
      setLocal((prev) =>
        prev.map((item) => {
          const index = reordered.findIndex((r) => r.id === item.id);
          return index === -1 ? item : { ...item, order: index };
        }),
      );
      onMove(String(active.id), targetStatus, to);
      return;
    }

    setLocal((prev) =>
      prev.map((item) =>
        item.id === active.id
          ? { ...item, status: targetStatus, order: insertAt }
          : item.status === targetStatus && item.order >= insertAt
            ? { ...item, order: item.order + 1 }
            : item,
      ),
    );
    onMove(String(active.id), targetStatus, insertAt);
  }

  return (
    <DndContext
      id={id}
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={() => setActiveId(null)}
    >
      <div className="-mx-3 flex gap-3 overflow-x-auto px-3 pb-3 sm:mx-0 sm:px-0">
        {columns.map((column) => {
          const columnItems = grouped.get(column.id) ?? [];
          return (
            <Column
              key={column.id}
              column={column}
              count={columnItems.length}
              width={columnWidth}
              onAdd={onAdd}
            >
              <SortableContext
                items={columnItems.map((i) => i.id)}
                strategy={verticalListSortingStrategy}
              >
                {columnItems.map((item) => (
                  <SortableCard key={item.id} id={item.id}>
                    {renderCard(item)}
                  </SortableCard>
                ))}
              </SortableContext>
            </Column>
          );
        })}
      </div>

      <DragOverlay dropAnimation={null}>
        {activeItem ? (
          <div className="rotate-1 opacity-95">{renderCard(activeItem)}</div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}

function Column({
  column,
  count,
  width,
  onAdd,
  children,
}: {
  column: KanbanColumn;
  count: number;
  width: number;
  onAdd?: (status: string) => void;
  children: React.ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: column.id });
  const color = column.tone ? toneColor(column.tone) : null;

  return (
    <div className="flex shrink-0 flex-col" style={{ width }}>
      <div className="mb-2 flex items-center justify-between gap-2 px-1">
        <div className="flex min-w-0 items-center gap-2">
          {color && (
            <span
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ background: color.fg }}
            />
          )}
          <span className="truncate text-sm font-semibold">{column.label}</span>
          <span className="shrink-0 rounded-full bg-[var(--surface-3)] px-1.5 text-[0.65rem] text-[var(--text-muted)]">
            {count}
          </span>
        </div>
        {onAdd && (
          <button
            onClick={() => onAdd(column.id)}
            className="shrink-0 text-[var(--text-faint)] hover:text-[var(--text)]"
            aria-label={`Add to ${column.label}`}
          >
            +
          </button>
        )}
      </div>
      {column.meta && (
        <div className="mb-2 px-1 text-[0.7rem] text-[var(--text-faint)]">{column.meta}</div>
      )}
      <div
        ref={setNodeRef}
        className={`min-h-[120px] flex-1 space-y-2 rounded-xl border border-dashed p-2 transition-colors ${
          isOver
            ? "border-[var(--accent)] bg-[var(--accent-soft)]"
            : "border-[var(--border)] bg-[var(--bg-elevated)]/40"
        }`}
      >
        {children}
      </div>
    </div>
  );
}

function SortableCard({ id, children }: { id: string; children: React.ReactNode }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id });

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.35 : 1,
      }}
      {...attributes}
      {...listeners}
      className="touch-none"
    >
      {children}
    </div>
  );
}
