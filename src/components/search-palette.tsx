"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { Modal } from "./modal";
import type { SearchGroup } from "@/lib/queries";

export function SearchPalette({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const [term, setTerm] = useState("");
  const [groups, setGroups] = useState<SearchGroup[]>([]);
  const [loading, setLoading] = useState(false);
  const [cursor, setCursor] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setTerm("");
      setGroups([]);
      setCursor(0);
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const q = term.trim();
    if (q.length < 2) {
      setGroups([]);
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`, {
          signal: controller.signal,
        });
        setGroups(await res.json());
        setCursor(0);
      } catch {
        /* aborted */
      } finally {
        setLoading(false);
      }
    }, 160);
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [term, open]);

  const flat = groups.flatMap((g) => g.items.map((i) => ({ ...i, group: g.label })));

  function go(href: string) {
    onClose();
    router.push(href);
  }

  return (
    <Modal open={open} onClose={onClose} size="lg">
      <div className="-mx-4 -mt-4">
        <div className="flex items-center gap-2 border-b border-[var(--border)] px-4 py-3">
          <Search size={16} className="text-[var(--text-faint)]" />
          <input
            ref={inputRef}
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setCursor((c) => Math.min(c + 1, flat.length - 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setCursor((c) => Math.max(0, c - 1));
              } else if (e.key === "Enter" && flat[cursor]) {
                e.preventDefault();
                go(flat[cursor].href);
              }
            }}
            placeholder="Search clients, projects, invoices, tasks…"
            className="w-full bg-transparent text-sm text-[var(--text)] outline-none placeholder:text-[var(--text-faint)]"
          />
          <kbd className="hidden rounded border border-[var(--border)] px-1.5 py-0.5 text-[0.65rem] text-[var(--text-faint)] sm:block">
            ESC
          </kbd>
        </div>

        <div className="max-h-[55vh] overflow-y-auto px-2 py-2">
          {term.trim().length < 2 && (
            <p className="px-3 py-6 text-center text-xs text-[var(--text-faint)]">
              Type at least two characters. Press{" "}
              <kbd className="rounded border border-[var(--border)] px-1">⌘K</kbd> any
              time to search.
            </p>
          )}
          {loading && (
            <p className="px-3 py-4 text-center text-xs text-[var(--text-faint)]">
              Searching…
            </p>
          )}
          {!loading && term.trim().length >= 2 && flat.length === 0 && (
            <p className="px-3 py-6 text-center text-xs text-[var(--text-faint)]">
              No matches for “{term}”.
            </p>
          )}

          {groups.map((group) => (
            <div key={group.label} className="mb-2">
              <div className="px-3 py-1 text-[0.65rem] font-semibold uppercase tracking-wider text-[var(--text-faint)]">
                {group.label}
              </div>
              {group.items.map((item) => {
                const index = flat.findIndex(
                  (f) => f.id === item.id && f.group === group.label,
                );
                const active = index === cursor;
                return (
                  <button
                    key={`${group.label}-${item.id}`}
                    onMouseEnter={() => setCursor(index)}
                    onClick={() => go(item.href)}
                    className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left ${
                      active ? "bg-[var(--accent-soft)]" : "hover:bg-[var(--surface-2)]"
                    }`}
                  >
                    <span className="truncate text-sm text-[var(--text)]">
                      {item.title}
                    </span>
                    <span className="shrink-0 truncate text-xs text-[var(--text-faint)]">
                      {item.subtitle}
                    </span>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </Modal>
  );
}
