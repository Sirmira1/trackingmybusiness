"use client";

import { Search, SlidersHorizontal, X } from "lucide-react";
import { useState } from "react";

export type FilterSpec = {
  label: string;
  value: string;
  options: readonly string[];
  onChange: (value: string) => void;
  allLabel?: string;
};

/**
 * One search box plus any number of dropdown filters. Every list screen uses
 * this so filtering behaves identically across the app.
 */
export function FilterBar({
  search,
  onSearch,
  placeholder = "Search…",
  filters = [],
  right,
  children,
}: {
  search: string;
  onSearch: (value: string) => void;
  placeholder?: string;
  filters?: FilterSpec[];
  right?: React.ReactNode;
  children?: React.ReactNode;
}) {
  const [showFilters, setShowFilters] = useState(false);
  const activeCount = filters.filter((f) => f.value).length;

  return (
    <div className="mb-3 space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-0 flex-1 sm:max-w-xs">
          <Search
            size={14}
            className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-faint)]"
          />
          <input
            className="input pl-8"
            placeholder={placeholder}
            value={search}
            onChange={(e) => onSearch(e.target.value)}
          />
          {search && (
            <button
              onClick={() => onSearch("")}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--text-faint)] hover:text-[var(--text)]"
              aria-label="Clear search"
            >
              <X size={13} />
            </button>
          )}
        </div>

        {filters.length > 0 && (
          <button
            className={`btn btn-ghost sm:hidden ${activeCount ? "text-[var(--accent-text)]" : ""}`}
            onClick={() => setShowFilters((s) => !s)}
          >
            <SlidersHorizontal size={14} />
            {activeCount > 0 && activeCount}
          </button>
        )}

        <div className="hidden flex-wrap items-center gap-2 sm:flex">
          {filters.map((filter) => (
            <select
              key={filter.label}
              className="input w-auto min-w-[130px]"
              value={filter.value}
              onChange={(e) => filter.onChange(e.target.value)}
            >
              <option value="">{filter.allLabel ?? `All ${filter.label.toLowerCase()}`}</option>
              {filter.options.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          ))}
        </div>

        <div className="ml-auto flex items-center gap-2">{right}</div>
      </div>

      {showFilters && filters.length > 0 && (
        <div className="grid grid-cols-2 gap-2 sm:hidden">
          {filters.map((filter) => (
            <select
              key={filter.label}
              className="input"
              value={filter.value}
              onChange={(e) => filter.onChange(e.target.value)}
            >
              <option value="">{filter.allLabel ?? `All ${filter.label.toLowerCase()}`}</option>
              {filter.options.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          ))}
        </div>
      )}

      {children}
    </div>
  );
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: React.ReactNode }[];
}) {
  return (
    <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--surface)] p-0.5">
      {options.map((option) => (
        <button
          key={option.value}
          onClick={() => onChange(option.value)}
          className={`rounded-md px-2.5 py-1 text-xs font-medium ${
            value === option.value
              ? "bg-[var(--surface-3)] text-[var(--text)]"
              : "text-[var(--text-muted)] hover:text-[var(--text)]"
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

/** Column header that toggles sort direction. */
export function SortHeader<T extends string>({
  label,
  field,
  sort,
  onSort,
  align = "left",
}: {
  label: string;
  field: T;
  sort: { field: T; dir: "asc" | "desc" };
  onSort: (field: T) => void;
  align?: "left" | "right";
}) {
  const active = sort.field === field;
  return (
    <th className={align === "right" ? "text-right" : undefined}>
      <button
        onClick={() => onSort(field)}
        className={`inline-flex items-center gap-1 ${active ? "text-[var(--text)]" : ""}`}
      >
        {label}
        <span className="text-[0.6rem]">{active ? (sort.dir === "asc" ? "▲" : "▼") : ""}</span>
      </button>
    </th>
  );
}
