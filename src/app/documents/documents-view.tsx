"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { FileText, FolderOpen, Image as ImageIcon, Receipt } from "lucide-react";
import { DOCUMENT_CATEGORIES } from "@/lib/constants";
import { fileSize, fmtDate } from "@/lib/format";
import { Badge, Card, EmptyState, PageHeader, StatTile } from "@/components/ui";
import { FilterBar, Segmented } from "@/components/filter-bar";
import { NewButton } from "@/components/entity-form";
import { useApp } from "@/components/context";

type Row = {
  id: string;
  name: string;
  category: string;
  fileName: string | null;
  fileUrl: string | null;
  size: number;
  notes: string | null;
  createdAt: Date;
  clientId: string | null;
  clientName: string | null;
  projectId: string | null;
  projectName: string | null;
};

function iconFor(category: string) {
  if (category === "Image") return ImageIcon;
  if (category === "Receipt") return Receipt;
  return FileText;
}

export function DocumentsView({ rows }: { rows: Row[] }) {
  const app = useApp();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [client, setClient] = useState("");
  const [group, setGroup] = useState<"client" | "category">("client");

  const clientNames = useMemo(
    () => [...new Set(rows.map((r) => r.clientName).filter(Boolean))].sort() as string[],
    [rows],
  );

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return rows.filter((row) => {
      if (category && row.category !== category) return false;
      if (client && row.clientName !== client) return false;
      if (!term) return true;
      return [row.name, row.notes, row.clientName, row.projectName, row.fileName]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term));
    });
  }, [rows, search, category, client]);

  const grouped = useMemo(() => {
    const map = new Map<string, Row[]>();
    for (const row of filtered) {
      const key =
        group === "client" ? (row.clientName ?? "Unassigned") : row.category;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(row);
    }
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [filtered, group]);

  return (
    <div>
      <PageHeader
        title="Documents"
        subtitle="Contracts, agreements, specs and receipts — organised by client and project"
        actions={<NewButton entity="document" label="Add document" />}
      />

      <div className="mb-4 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <StatTile label="Documents" value={String(rows.length)} />
        <StatTile
          label="Contracts"
          value={String(
            rows.filter((r) => ["Contract", "Agreement"].includes(r.category)).length,
          )}
          tone="violet"
        />
        <StatTile
          label="With a file"
          value={String(rows.filter((r) => r.fileUrl).length)}
          tone="cyan"
        />
        <StatTile
          label="Storage used"
          value={fileSize(rows.reduce((s, r) => s + r.size, 0))}
        />
      </div>

      <FilterBar
        search={search}
        onSearch={setSearch}
        placeholder="Search documents…"
        filters={[
          {
            label: "Category",
            value: category,
            options: DOCUMENT_CATEGORIES,
            onChange: setCategory,
          },
          { label: "Client", value: client, options: clientNames, onChange: setClient },
        ]}
        right={
          <Segmented
            value={group}
            onChange={setGroup}
            options={[
              { value: "client", label: "By client" },
              { value: "category", label: "By type" },
            ]}
          />
        }
      />

      {filtered.length === 0 ? (
        <Card>
          <EmptyState
            title="No documents"
            icon={<FolderOpen size={22} />}
            hint="Keep signed contracts, requirement docs and design files next to the client they belong to."
            action={<NewButton entity="document" label="Add document" />}
          />
        </Card>
      ) : (
        <div className="space-y-5">
          {grouped.map(([key, items]) => (
            <div key={key}>
              <h3 className="mb-2 px-1 text-sm font-semibold">
                {key}
                <span className="ml-2 text-xs font-normal text-[var(--text-faint)]">
                  {items.length}
                </span>
              </h3>
              <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
                {items.map((row) => {
                  const Icon = iconFor(row.category);
                  return (
                    <div key={row.id} className="card card-hover flex gap-3 p-3.5">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--surface-2)]">
                        <Icon size={16} className="text-[var(--text-muted)]" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <button
                          className="block w-full truncate text-left text-sm font-medium"
                          onClick={() => app.openEntity("document", { record: row })}
                        >
                          {row.name}
                        </button>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          <Badge tone="cyan">{row.category}</Badge>
                          <span className="text-[0.68rem] text-[var(--text-faint)]">
                            {fmtDate(row.createdAt, "MMM d, yyyy")}
                          </span>
                          {row.size > 0 && (
                            <span className="text-[0.68rem] text-[var(--text-faint)]">
                              {fileSize(row.size)}
                            </span>
                          )}
                        </div>
                        {row.projectId && (
                          <Link
                            href={`/projects/${row.projectId}`}
                            className="mt-1 block truncate text-xs text-[var(--text-muted)] hover:text-[var(--accent-text)]"
                          >
                            {row.projectName}
                          </Link>
                        )}
                        {row.fileUrl && (
                          <a
                            href={row.fileUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-1 inline-block text-xs font-medium text-[var(--accent-text)] hover:underline"
                          >
                            Open file
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
