"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, Upload } from "lucide-react";
import { ENTITIES, type EntityName, type Field } from "@/lib/entities";
import { deleteEntity, saveEntity } from "@/lib/actions";
import { inputDate, inputDateTime } from "@/lib/format";
import { useApp } from "./context";
import { ConfirmDialog } from "./modal";

type Values = Record<string, unknown>;

/** Turns a database row (or nothing) into form-ready string values. */
function initialValues(
  fields: Field[],
  record?: Record<string, unknown> | null,
  defaults?: Values,
): Values {
  const values: Values = {};
  for (const field of fields) {
    const raw = record?.[field.name] ?? defaults?.[field.name];
    if (field.type === "boolean") {
      values[field.name] = raw === undefined || raw === null ? booleanDefault(field) : !!raw;
    } else if (field.type === "date") {
      values[field.name] = raw ? inputDate(raw as string) : "";
    } else if (field.type === "datetime") {
      values[field.name] = raw ? inputDateTime(raw as string) : "";
    } else if (raw === null || raw === undefined) {
      values[field.name] = "";
    } else {
      values[field.name] = String(raw);
    }
  }
  // Carry defaults that aren't part of the visible field set (e.g. leadId).
  for (const [key, value] of Object.entries(defaults ?? {})) {
    if (!(key in values)) values[key] = value as never;
  }
  return values;
}

function booleanDefault(field: Field) {
  return ["billable", "business", "active", "taxable", "allDay"].includes(field.name);
}

export function EntityForm({
  entity,
  record,
  defaults,
  onDone,
  onCancel,
}: {
  entity: EntityName;
  record?: Record<string, unknown> | null;
  defaults?: Values;
  onDone?: (id: string) => void;
  onCancel?: () => void;
}) {
  const spec = ENTITIES[entity];
  const app = useApp();
  const router = useRouter();
  const [values, setValues] = useState<Values>(() =>
    initialValues(spec.fields as Field[], record, {
      ...smartDefaults(entity, app.settings),
      ...defaults,
    }),
  );
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pending, startTransition] = useTransition();

  const id = (record?.id as string) ?? null;
  const basic = (spec.fields as Field[]).filter((f) => !f.advanced);
  const advanced = (spec.fields as Field[]).filter((f) => f.advanced);

  const set = (name: string, value: unknown) =>
    setValues((v) => ({ ...v, [name]: value }));

  function submit() {
    const missing = (spec.fields as Field[]).find(
      (f) => f.required && !String(values[f.name] ?? "").trim(),
    );
    if (missing) {
      setError(`${missing.label} is required`);
      return;
    }
    setError(null);
    startTransition(async () => {
      const result = await saveEntity(spec.model, id, values);
      if (!result.ok) {
        setError(result.error ?? "Could not save");
        return;
      }
      router.refresh();
      onDone?.(result.id!);
    });
  }

  function remove() {
    startTransition(async () => {
      const result = await deleteEntity(spec.model, id!);
      if (!result.ok) {
        setError(result.error ?? "Could not delete");
        setConfirmDelete(false);
        return;
      }
      router.refresh();
      onDone?.(id!);
    });
  }

  return (
    <div>
      <div className="grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-2">
        {basic.map((field) => (
          <FieldInput
            key={field.name}
            field={field}
            value={values[field.name]}
            values={values}
            onChange={set}
          />
        ))}
      </div>

      {advanced.length > 0 && (
        <>
          <button
            type="button"
            onClick={() => setShowAdvanced((s) => !s)}
            className="mt-4 text-xs font-semibold text-[var(--accent-text)] hover:underline"
          >
            {showAdvanced ? "− Fewer options" : `+ More options (${advanced.length})`}
          </button>
          {showAdvanced && (
            <div className="mt-3 grid grid-cols-1 gap-x-4 gap-y-3 border-t border-[var(--border)] pt-4 sm:grid-cols-2">
              {advanced.map((field) => (
                <FieldInput
                  key={field.name}
                  field={field}
                  value={values[field.name]}
                  values={values}
                  onChange={set}
                />
              ))}
            </div>
          )}
        </>
      )}

      {error && (
        <p className="mt-3 rounded-md bg-[var(--red-soft)] px-3 py-2 text-xs text-[var(--red)]">
          {error}
        </p>
      )}

      <div className="mt-5 flex items-center justify-between gap-2 border-t border-[var(--border)] pt-4">
        <div>
          {id && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setConfirmDelete(true)}
              disabled={pending}
            >
              <Trash2 size={14} /> Delete
            </button>
          )}
        </div>
        <div className="flex items-center gap-2">
          {onCancel && (
            <button className="btn btn-ghost" onClick={onCancel} disabled={pending}>
              Cancel
            </button>
          )}
          <button className="btn btn-primary" onClick={submit} disabled={pending}>
            {pending ? "Saving…" : id ? "Save changes" : `Create ${spec.label.toLowerCase()}`}
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={remove}
        title={`Delete this ${spec.label.toLowerCase()}?`}
        body="Related records that depend on it will be removed too."
        pending={pending}
      />
    </div>
  );
}

/** Sensible starting values so most records need only a name to save. */
function smartDefaults(entity: EntityName, settings: { defaultHourlyRate: number }) {
  const today = new Date().toISOString();
  switch (entity) {
    case "project":
      return { startDate: today, hourlyRate: settings.defaultHourlyRate, billingType: "Hourly" };
    case "timeEntry":
      return { date: today, billable: true };
    case "payment":
    case "expense":
    case "communication":
      return { date: today };
    case "changeRequest":
      return { requestedDate: today };
    case "recurringService":
      return { startDate: today, active: true };
    case "calendarEvent":
      return { start: today };
    default:
      return {};
  }
}

// ---------------------------------------------------------------------------

function FieldInput({
  field,
  value,
  values,
  onChange,
}: {
  field: Field;
  value: unknown;
  values: Values;
  onChange: (name: string, value: unknown) => void;
}) {
  const app = useApp();
  const wide = field.wide || field.type === "textarea";

  const relationOptions = useMemo(() => {
    if (!field.relation) return null;
    const all = app.options[field.relation] ?? [];
    // Narrow child pickers by the parent already chosen on the form.
    if (field.relation === "project" && values.clientId) {
      const filtered = all.filter(
        (o) => !("parent" in o) || o.parent === values.clientId,
      );
      return filtered.length ? filtered : all;
    }
    if (field.relation === "task" && values.projectId) {
      return all.filter((o) => !("parent" in o) || o.parent === values.projectId);
    }
    if (field.relation === "invoice" && values.clientId) {
      const filtered = all.filter(
        (o) => !("parent" in o) || o.parent === values.clientId,
      );
      return filtered.length ? filtered : all;
    }
    return all;
  }, [field.relation, app.options, values.clientId, values.projectId]);

  function handleRelationChange(next: string) {
    if (next === "__new__") {
      const entity = field.relation as EntityName;
      app.openEntity(entity, {
        defaults:
          entity === "project" && values.clientId
            ? { clientId: values.clientId }
            : undefined,
        onSaved: (id) => onChange(field.name, id),
      });
      return;
    }
    onChange(field.name, next);
    // Selecting a service fills in its default price.
    if (field.relation === "service" && next) {
      const option = app.options.service.find((o) => o.value === next);
      const rate = Number(option?.meta ?? 0);
      if (rate) {
        if (values.billingType === "Fixed") onChange("fixedPrice", rate);
        else onChange("hourlyRate", rate);
      }
    }
  }

  const label = (
    <label className="label" htmlFor={`f-${field.name}`}>
      {field.label}
      {field.required && <span className="ml-0.5 text-[var(--red)]">*</span>}
    </label>
  );

  let control: React.ReactNode;

  if (field.relation) {
    control = (
      <select
        id={`f-${field.name}`}
        className="input"
        value={String(value ?? "")}
        onChange={(e) => handleRelationChange(e.target.value)}
      >
        <option value="">{field.required ? "Select…" : "None"}</option>
        {relationOptions?.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
        {["client", "project", "service", "task"].includes(field.relation) && (
          <option value="__new__">＋ Create new…</option>
        )}
      </select>
    );
  } else if (field.type === "select") {
    control = (
      <select
        id={`f-${field.name}`}
        className="input"
        value={String(value ?? "")}
        onChange={(e) => onChange(field.name, e.target.value)}
      >
        {!field.required && <option value="">—</option>}
        {field.options?.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    );
  } else if (field.type === "textarea") {
    control = (
      <textarea
        id={`f-${field.name}`}
        className="input"
        placeholder={field.placeholder}
        value={String(value ?? "")}
        onChange={(e) => onChange(field.name, e.target.value)}
      />
    );
  } else if (field.type === "boolean") {
    return (
      <label className="flex cursor-pointer items-center gap-2.5 self-end rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-2.5">
        <input
          type="checkbox"
          className="h-4 w-4 accent-[var(--accent)]"
          checked={!!value}
          onChange={(e) => onChange(field.name, e.target.checked)}
        />
        <span className="text-sm text-[var(--text)]">{field.label}</span>
        {field.help && (
          <span className="ml-auto text-[0.68rem] text-[var(--text-faint)]">
            {field.help}
          </span>
        )}
      </label>
    );
  } else if (field.type === "file") {
    control = (
      <FileField
        value={String(value ?? "")}
        onChange={(url) => onChange(field.name, url)}
      />
    );
  } else {
    const inputType =
      field.type === "date"
        ? "date"
        : field.type === "datetime"
          ? "datetime-local"
          : ["number", "money", "percent", "hours"].includes(field.type)
            ? "number"
            : field.type === "email"
              ? "email"
              : field.type === "tel"
                ? "tel"
                : field.type === "url"
                  ? "url"
                  : "text";

    control = (
      <div className="relative">
        {field.type === "money" && (
          <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-[var(--text-faint)]">
            $
          </span>
        )}
        <input
          id={`f-${field.name}`}
          type={inputType}
          inputMode={
            ["number", "money", "percent", "hours"].includes(field.type)
              ? "decimal"
              : undefined
          }
          step={field.step ?? (field.type === "money" ? 0.01 : field.type === "hours" ? 0.25 : undefined)}
          min={field.min}
          max={field.max}
          className={`input ${field.type === "money" ? "pl-6" : ""} ${
            ["number", "money", "percent", "hours"].includes(field.type) ? "tnum" : ""
          }`}
          placeholder={field.placeholder}
          value={String(value ?? "")}
          onChange={(e) => onChange(field.name, e.target.value)}
        />
        {field.type === "percent" && (
          <span className="pointer-events-none absolute right-8 top-1/2 -translate-y-1/2 text-xs text-[var(--text-faint)]">
            %
          </span>
        )}
      </div>
    );
  }

  return (
    <div className={wide ? "sm:col-span-2" : ""}>
      {label}
      {control}
      {field.help && field.type !== "boolean" && (
        <p className="mt-1 text-[0.68rem] text-[var(--text-faint)]">{field.help}</p>
      )}
    </div>
  );
}

function FileField({
  value,
  onChange,
}: {
  value: string;
  onChange: (url: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState("");

  async function upload(file: File) {
    setBusy(true);
    try {
      const body = new FormData();
      body.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body });
      const json = await res.json();
      if (json.url) {
        onChange(json.url);
        setName(file.name);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex items-center gap-2">
      <label className="btn btn-subtle btn-sm cursor-pointer">
        <Upload size={14} />
        {busy ? "Uploading…" : "Choose file"}
        <input
          type="file"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) upload(file);
          }}
        />
      </label>
      {value && (
        <a
          href={value}
          target="_blank"
          rel="noreferrer"
          className="truncate text-xs text-[var(--accent-text)] hover:underline"
        >
          {name || value.split("/").pop()}
        </a>
      )}
      {value && (
        <button
          type="button"
          className="text-xs text-[var(--text-faint)] hover:text-[var(--red)]"
          onClick={() => onChange("")}
        >
          Remove
        </button>
      )}
    </div>
  );
}

/** Convenience button that opens the shared form modal. */
export function NewButton({
  entity,
  label,
  defaults,
  className = "btn btn-primary",
  icon = true,
}: {
  entity: EntityName;
  label?: string;
  defaults?: Values;
  className?: string;
  icon?: boolean;
}) {
  const app = useApp();
  return (
    <button
      className={className}
      onClick={() => app.openEntity(entity, { defaults })}
    >
      {icon && <Plus size={15} />}
      {label ?? `New ${ENTITIES[entity].label.toLowerCase()}`}
    </button>
  );
}

export function EditButton({
  entity,
  record,
  label = "Edit",
  className = "btn btn-ghost btn-sm",
  children,
}: {
  entity: EntityName;
  record: Record<string, unknown>;
  label?: string;
  className?: string;
  children?: React.ReactNode;
}) {
  const app = useApp();
  return (
    <button className={className} onClick={() => app.openEntity(entity, { record })}>
      {children ?? label}
    </button>
  );
}
