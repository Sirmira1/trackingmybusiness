"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Check, Database, Download, Upload } from "lucide-react";
import {
  CURRENCIES,
  PROJECT_STATUSES,
  TASK_STATUSES,
} from "@/lib/constants";
import { clearAllData, saveSettings } from "@/lib/actions";
import { Card, PageHeader } from "@/components/ui";
import { Tabs } from "@/components/tabs";
import { Modal } from "@/components/modal";

type Settings = Record<string, string | number | boolean>;

const EXPORTS: { type: string; label: string }[] = [
  { type: "clients", label: "Clients" },
  { type: "leads", label: "Leads" },
  { type: "projects", label: "Projects (with profitability)" },
  { type: "tasks", label: "Tasks" },
  { type: "time", label: "Time entries" },
  { type: "quotes", label: "Quotes" },
  { type: "invoices", label: "Invoices" },
  { type: "payments", label: "Payments" },
  { type: "expenses", label: "Expenses" },
  { type: "services", label: "Services" },
  { type: "recurring", label: "Recurring work" },
  { type: "communications", label: "Communications" },
  { type: "changeRequests", label: "Change requests" },
  { type: "documents", label: "Documents" },
];

export function SettingsView({ settings }: { settings: Settings }) {
  const router = useRouter();
  const [values, setValues] = useState<Settings>(settings);
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();

  const set = (key: string, value: string | number | boolean) =>
    setValues((v) => ({ ...v, [key]: value }));

  function save() {
    startTransition(async () => {
      await saveSettings(values);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
      router.refresh();
    });
  }

  async function uploadLogo(file: File) {
    const body = new FormData();
    body.append("file", file);
    const res = await fetch("/api/upload", { method: "POST", body });
    const json = await res.json();
    if (json.url) set("logoUrl", json.url);
  }

  return (
    <div>
      <PageHeader
        title="Settings"
        subtitle="Your business details, rates, taxes and document defaults"
        actions={
          <button className="btn btn-primary" onClick={save} disabled={pending}>
            {saved ? (
              <>
                <Check size={14} /> Saved
              </>
            ) : pending ? (
              "Saving…"
            ) : (
              "Save changes"
            )}
          </button>
        }
      />

      <Tabs
        tabs={[
          {
            id: "business",
            label: "Business",
            content: (
              <div className="grid gap-4 lg:grid-cols-2">
                <Card>
                  <h3 className="section-title mb-3">Identity</h3>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <TextField label="Your name" name="ownerName" values={values} set={set} />
                    <TextField label="Business name" name="businessName" values={values} set={set} />
                    <TextField label="Email" name="email" values={values} set={set} />
                    <TextField label="Phone" name="phone" values={values} set={set} />
                    <TextField label="Website" name="website" values={values} set={set} wide />
                    <AreaField label="Address" name="address" values={values} set={set} />
                    <TextField
                      label="Business / tax number"
                      name="businessNumber"
                      values={values}
                      set={set}
                      help="Appears on invoices and quotes — e.g. your GST/HST number"
                    />
                  </div>
                </Card>

                <Card>
                  <h3 className="section-title mb-3">Logo</h3>
                  <div className="flex items-center gap-4">
                    {values.logoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={String(values.logoUrl)}
                        alt="Logo"
                        className="max-h-16 rounded-lg border border-[var(--border)] bg-white p-1"
                      />
                    ) : (
                      <div className="flex h-16 w-16 items-center justify-center rounded-lg border border-dashed border-[var(--border)] text-xs text-[var(--text-faint)]">
                        None
                      </div>
                    )}
                    <div className="flex gap-2">
                      <label className="btn btn-subtle btn-sm cursor-pointer">
                        <Upload size={13} /> Upload
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) uploadLogo(file);
                          }}
                        />
                      </label>
                      {values.logoUrl ? (
                        <button
                          className="btn btn-ghost btn-sm"
                          onClick={() => set("logoUrl", "")}
                        >
                          Remove
                        </button>
                      ) : null}
                    </div>
                  </div>
                  <p className="mt-3 text-xs text-[var(--text-faint)]">
                    Shown on the printable quote and invoice documents.
                  </p>
                </Card>
              </div>
            ),
          },
          {
            id: "money",
            label: "Rates & tax",
            content: (
              <div className="grid gap-4 lg:grid-cols-2">
                <Card>
                  <h3 className="section-title mb-3">Money</h3>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <SelectField
                      label="Currency"
                      name="currency"
                      options={CURRENCIES}
                      values={values}
                      set={set}
                    />
                    <SelectField
                      label="Number / date locale"
                      name="locale"
                      options={["en-CA", "fr-CA", "en-US", "en-GB"]}
                      values={values}
                      set={set}
                    />
                    <NumberField
                      label="Default hourly rate"
                      name="defaultHourlyRate"
                      values={values}
                      set={set}
                      step={1}
                    />
                  </div>
                </Card>

                <Card>
                  <h3 className="section-title mb-3">Tax</h3>
                  <label className="mb-3 flex cursor-pointer items-center gap-2.5 text-sm">
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-[var(--accent)]"
                      checked={!!values.taxEnabled}
                      onChange={(e) => set("taxEnabled", e.target.checked)}
                    />
                    Charge tax on new quotes and invoices
                  </label>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <TextField
                      label="Tax name"
                      name="taxName"
                      values={values}
                      set={set}
                      help="HST, GST, GST+PST, VAT…"
                    />
                    <NumberField label="Tax rate %" name="taxRate" values={values} set={set} step={0.01} />
                  </div>
                  <p className="mt-3 text-xs text-[var(--text-faint)]">
                    Nothing is hardcoded — set whichever rate applies to your province or
                    country. Existing documents keep the rate they were created with.
                  </p>
                </Card>
              </div>
            ),
          },
          {
            id: "documents",
            label: "Invoices & quotes",
            content: (
              <div className="grid gap-4 lg:grid-cols-2">
                <Card>
                  <h3 className="section-title mb-3">Invoices</h3>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <TextField label="Number prefix" name="invoicePrefix" values={values} set={set} />
                    <NumberField
                      label="Next number"
                      name="invoiceNextNumber"
                      values={values}
                      set={set}
                      step={1}
                    />
                    <NumberField
                      label="Zero padding"
                      name="invoicePadding"
                      values={values}
                      set={set}
                      step={1}
                      help={`Preview: ${String(values.invoicePrefix ?? "")}${String(
                        values.invoiceNextNumber ?? 1,
                      ).padStart(Number(values.invoicePadding) || 1, "0")}`}
                    />
                    <NumberField
                      label="Payment terms (days)"
                      name="invoiceDueDays"
                      values={values}
                      set={set}
                      step={1}
                    />
                    <AreaField label="Default notes" name="invoiceNotes" values={values} set={set} />
                    <AreaField
                      label="Payment instructions"
                      name="paymentInstructions"
                      values={values}
                      set={set}
                    />
                  </div>
                </Card>

                <Card>
                  <h3 className="section-title mb-3">Quotes</h3>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <TextField label="Number prefix" name="quotePrefix" values={values} set={set} />
                    <NumberField
                      label="Next number"
                      name="quoteNextNumber"
                      values={values}
                      set={set}
                      step={1}
                    />
                    <NumberField
                      label="Zero padding"
                      name="quotePadding"
                      values={values}
                      set={set}
                      step={1}
                      help={`Preview: ${String(values.quotePrefix ?? "")}${String(
                        values.quoteNextNumber ?? 1,
                      ).padStart(Number(values.quotePadding) || 1, "0")}`}
                    />
                    <NumberField
                      label="Valid for (days)"
                      name="quoteValidDays"
                      values={values}
                      set={set}
                      step={1}
                    />
                    <AreaField label="Default terms" name="quoteTerms" values={values} set={set} />
                  </div>
                </Card>

                <Card>
                  <h3 className="section-title mb-3">Workflow defaults</h3>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <SelectField
                      label="Default project status"
                      name="defaultProjectStatus"
                      options={PROJECT_STATUSES}
                      values={values}
                      set={set}
                    />
                    <SelectField
                      label="Default task status"
                      name="defaultTaskStatus"
                      options={TASK_STATUSES}
                      values={values}
                      set={set}
                    />
                  </div>
                </Card>
              </div>
            ),
          },
          {
            id: "data",
            label: "Data & backup",
            content: (
              <div className="grid gap-4 lg:grid-cols-2">
                <Card>
                  <h3 className="section-title mb-1">Full backup</h3>
                  <p className="mb-3 text-xs text-[var(--text-muted)]">
                    One JSON file containing every record — clients, projects, time,
                    invoices, payments, expenses and settings.
                  </p>
                  <a className="btn btn-primary" href="/api/export?type=all&format=json">
                    <Database size={14} /> Export all data (JSON)
                  </a>
                </Card>

                <Card>
                  <h3 className="section-title mb-1">Spreadsheet exports</h3>
                  <p className="mb-3 text-xs text-[var(--text-muted)]">
                    CSV files you can open in Excel, Numbers or Google Sheets — handy at
                    tax time.
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {EXPORTS.map((item) => (
                      <a
                        key={item.type}
                        className="btn btn-ghost btn-sm justify-start"
                        href={`/api/export?type=${item.type}&format=csv`}
                      >
                        <Download size={13} /> {item.label}
                      </a>
                    ))}
                  </div>
                </Card>

                <Card className="lg:col-span-2">
                  <h3 className="section-title mb-1">Where your data lives</h3>
                  <p className="text-xs text-[var(--text-muted)]">
                    Everything is in a single SQLite file at{" "}
                    <code className="rounded bg-[var(--surface-2)] px-1 py-0.5">
                      prisma/dev.db
                    </code>
                    . Copy that file and you have a complete backup. Nothing is sent
                    anywhere — there is no cloud account behind this app.
                  </p>
                </Card>

                <DangerZone />

                <Card className="lg:col-span-2">
                  <h3 className="section-title mb-1">PDF documents</h3>
                  <p className="text-xs text-[var(--text-muted)]">
                    Open any invoice or quote and use <strong>Print / PDF</strong>. The
                    print stylesheet strips the app chrome so you get a clean,
                    professional document with your business details, logo and payment
                    instructions — save it as PDF from the print dialog.
                  </p>
                </Card>
              </div>
            ),
          },
        ]}
      />
    </div>
  );
}

// ---------------------------------------------------------------------------

/** Wipes every business record, keeping the account and these settings. */
function DangerZone() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function wipe() {
    setError(null);
    startTransition(async () => {
      const result = await clearAllData(confirmation);
      if (!result.ok) {
        setError(result.error ?? "Could not clear the data");
        return;
      }
      setOpen(false);
      setConfirmation("");
      router.push("/");
      router.refresh();
    });
  }

  return (
    <Card className="lg:col-span-2 border-[var(--red)]/40">
      <h3 className="section-title mb-1 flex items-center gap-1.5 text-[var(--red)]">
        <AlertTriangle size={13} /> Danger zone
      </h3>
      <p className="mb-3 text-xs text-[var(--text-muted)]">
        Deletes every client, lead, project, task, time entry, quote, invoice,
        payment, expense, document and note. Your business details above are kept,
        and invoice and quote numbering restarts at 1. Export a backup first if you
        might want any of it back.
      </p>
      <button className="btn btn-danger btn-sm" onClick={() => setOpen(true)}>
        Delete all business data
      </button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Delete all business data?"
        size="sm"
        footer={
          <>
            <button
              className="btn btn-ghost"
              onClick={() => setOpen(false)}
              disabled={pending}
            >
              Cancel
            </button>
            <button
              className="btn btn-danger"
              onClick={wipe}
              disabled={pending || confirmation !== "DELETE"}
            >
              {pending ? "Deleting…" : "Delete everything"}
            </button>
          </>
        }
      >
        <p className="text-sm text-[var(--text-muted)]">
          This cannot be undone. Type <strong className="text-[var(--text)]">DELETE</strong>{" "}
          to confirm.
        </p>
        <input
          className="input mt-3"
          value={confirmation}
          onChange={(e) => setConfirmation(e.target.value)}
          placeholder="DELETE"
          autoFocus
        />
        {error && <p className="mt-2 text-xs text-[var(--red)]">{error}</p>}
      </Modal>
    </Card>
  );
}

type FieldProps = {
  label: string;
  name: string;
  values: Settings;
  set: (key: string, value: string | number | boolean) => void;
  help?: string;
  wide?: boolean;
};

function Wrapper({
  label,
  help,
  wide,
  children,
}: FieldProps & { children: React.ReactNode }) {
  return (
    <div className={wide ? "sm:col-span-2" : ""}>
      <label className="label">{label}</label>
      {children}
      {help && <p className="mt-1 text-[0.68rem] text-[var(--text-faint)]">{help}</p>}
    </div>
  );
}

function TextField(props: FieldProps) {
  return (
    <Wrapper {...props}>
      <input
        className="input"
        value={String(props.values[props.name] ?? "")}
        onChange={(e) => props.set(props.name, e.target.value)}
      />
    </Wrapper>
  );
}

function AreaField(props: FieldProps) {
  return (
    <Wrapper {...props} wide>
      <textarea
        className="input"
        value={String(props.values[props.name] ?? "")}
        onChange={(e) => props.set(props.name, e.target.value)}
      />
    </Wrapper>
  );
}

function NumberField(props: FieldProps & { step?: number }) {
  return (
    <Wrapper {...props}>
      <input
        type="number"
        step={props.step ?? 0.01}
        className="input tnum"
        value={String(props.values[props.name] ?? 0)}
        onChange={(e) => props.set(props.name, Number(e.target.value) || 0)}
      />
    </Wrapper>
  );
}

function SelectField(props: FieldProps & { options: readonly string[] }) {
  return (
    <Wrapper {...props}>
      <select
        className="input"
        value={String(props.values[props.name] ?? "")}
        onChange={(e) => props.set(props.name, e.target.value)}
      >
        {props.options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </Wrapper>
  );
}
