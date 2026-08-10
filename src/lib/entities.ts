import {
  BILLING_TYPES,
  CHANGE_REQUEST_STATUSES,
  CLIENT_STATUSES,
  COMMUNICATION_TYPES,
  CONTACT_METHODS,
  DOCUMENT_CATEGORIES,
  EVENT_TYPES,
  EXPENSE_CATEGORIES,
  FREQUENCIES,
  INVOICE_STATUSES,
  LEAD_STATUSES,
  PAYMENT_METHODS,
  PRICING_TYPES,
  PRIORITIES,
  PROJECT_STATUSES,
  QUOTE_STATUSES,
  REQUIREMENT_CATEGORIES,
  TASK_STATUSES,
} from "./constants";

export type FieldType =
  | "text"
  | "textarea"
  | "number"
  | "money"
  | "percent"
  | "hours"
  | "date"
  | "datetime"
  | "select"
  | "boolean"
  | "tags"
  | "url"
  | "email"
  | "tel"
  | "file";

export type RelationName =
  | "client"
  | "project"
  | "task"
  | "service"
  | "invoice"
  | "lead";

export type Field = {
  name: string;
  label: string;
  type: FieldType;
  options?: readonly string[];
  /** Renders a searchable picker fed by the matching option list. */
  relation?: RelationName;
  required?: boolean;
  placeholder?: string;
  help?: string;
  /** Full-width in the two column grid. */
  wide?: boolean;
  /** Tucked behind "More options" so the common path stays short. */
  advanced?: boolean;
  step?: number;
  min?: number;
  max?: number;
};

export type EntitySpec = {
  /** Prisma model name, also the key used by the generic server action. */
  model: string;
  label: string;
  plural: string;
  titleField: string;
  fields: Field[];
};

export const ENTITIES = {
  client: {
    model: "client",
    label: "Client",
    plural: "Clients",
    titleField: "name",
    fields: [
      { name: "name", label: "Client name", type: "text", required: true, placeholder: "Jane Doe" },
      { name: "company", label: "Company", type: "text", placeholder: "Acme Inc." },
      { name: "email", label: "Email", type: "email" },
      { name: "phone", label: "Phone", type: "tel" },
      { name: "status", label: "Status", type: "select", options: CLIENT_STATUSES },
      { name: "preferredContact", label: "Preferred contact", type: "select", options: CONTACT_METHODS },
      { name: "tags", label: "Tags", type: "tags", wide: true, placeholder: "retainer, saas, referral" },
      { name: "nextFollowUp", label: "Next follow-up", type: "date" },
      { name: "website", label: "Website", type: "url", advanced: true },
      { name: "address", label: "Address", type: "textarea", wide: true, advanced: true },
      { name: "notes", label: "Notes", type: "textarea", wide: true, advanced: true },
    ],
  },

  lead: {
    model: "lead",
    label: "Lead",
    plural: "Leads",
    titleField: "name",
    fields: [
      { name: "name", label: "Name", type: "text", required: true },
      { name: "company", label: "Company", type: "text" },
      { name: "status", label: "Status", type: "select", options: LEAD_STATUSES },
      { name: "estimatedValue", label: "Estimated value", type: "money" },
      { name: "probability", label: "Probability", type: "percent", min: 0, max: 100 },
      { name: "expectedCloseDate", label: "Expected close", type: "date" },
      { name: "need", label: "What they need", type: "textarea", wide: true, placeholder: "Marketing site + booking flow" },
      { name: "source", label: "Where I found them", type: "text", placeholder: "Referral, Upwork, LinkedIn…" },
      { name: "nextFollowUp", label: "Next follow-up", type: "date" },
      { name: "email", label: "Email", type: "email", advanced: true },
      { name: "phone", label: "Phone", type: "tel", advanced: true },
      { name: "website", label: "Website", type: "url", advanced: true },
      { name: "lostReason", label: "Lost reason", type: "text", advanced: true },
      { name: "notes", label: "Notes", type: "textarea", wide: true, advanced: true },
    ],
  },

  project: {
    model: "project",
    label: "Project",
    plural: "Projects",
    titleField: "name",
    fields: [
      { name: "name", label: "Project name", type: "text", required: true, placeholder: "Storefront rebuild" },
      { name: "clientId", label: "Client", type: "select", relation: "client", required: true },
      { name: "status", label: "Status", type: "select", options: PROJECT_STATUSES },
      { name: "priority", label: "Priority", type: "select", options: PRIORITIES },
      { name: "billingType", label: "Billing", type: "select", options: BILLING_TYPES },
      { name: "serviceId", label: "Service", type: "select", relation: "service", help: "Fills the rate from your service catalogue" },
      { name: "hourlyRate", label: "Hourly rate", type: "money" },
      { name: "fixedPrice", label: "Fixed price", type: "money" },
      { name: "estimatedHours", label: "Estimated hours", type: "hours" },
      { name: "estimatedExpenses", label: "Estimated expenses", type: "money" },
      { name: "startDate", label: "Start date", type: "date" },
      { name: "targetDate", label: "Target completion", type: "date" },
      { name: "description", label: "Description", type: "textarea", wide: true },
      { name: "technologies", label: "Technologies", type: "tags", wide: true, placeholder: "Next.js, Postgres, Stripe" },
      { name: "progress", label: "Progress %", type: "percent", min: 0, max: 100, advanced: true, help: "Leave at 0 to derive from tasks/hours" },
      { name: "completedDate", label: "Actual completion", type: "date", advanced: true },
      { name: "repoUrl", label: "Repository URL", type: "url", advanced: true },
      { name: "productionUrl", label: "Production URL", type: "url", advanced: true },
      { name: "stagingUrl", label: "Staging URL", type: "url", advanced: true },
      { name: "projectUrl", label: "Other project URL", type: "url", advanced: true },
      { name: "notes", label: "Notes", type: "textarea", wide: true, advanced: true },
    ],
  },

  task: {
    model: "task",
    label: "Task",
    plural: "Tasks",
    titleField: "name",
    fields: [
      { name: "name", label: "Task", type: "text", required: true, placeholder: "Wire up checkout webhook" },
      { name: "projectId", label: "Project", type: "select", relation: "project" },
      { name: "status", label: "Status", type: "select", options: TASK_STATUSES },
      { name: "priority", label: "Priority", type: "select", options: PRIORITIES },
      { name: "dueDate", label: "Due date", type: "date" },
      { name: "estimatedHours", label: "Estimated hours", type: "hours" },
      { name: "description", label: "Description", type: "textarea", wide: true },
      { name: "notes", label: "Notes", type: "textarea", wide: true, advanced: true },
    ],
  },

  timeEntry: {
    model: "timeEntry",
    label: "Time entry",
    plural: "Time entries",
    titleField: "description",
    fields: [
      { name: "projectId", label: "Project", type: "select", relation: "project", required: true },
      { name: "taskId", label: "Task", type: "select", relation: "task" },
      { name: "date", label: "Date", type: "date" },
      { name: "minutes", label: "Duration", type: "number", help: "Minutes — or type 2h 30m in the quick bar" },
      { name: "description", label: "What did you work on?", type: "textarea", wide: true },
      { name: "billable", label: "Billable", type: "boolean" },
      { name: "rate", label: "Rate override", type: "money", advanced: true },
      { name: "startedAt", label: "Start time", type: "datetime", advanced: true },
      { name: "endedAt", label: "End time", type: "datetime", advanced: true },
      { name: "invoiced", label: "Already invoiced", type: "boolean", advanced: true },
    ],
  },

  service: {
    model: "service",
    label: "Service",
    plural: "Services",
    titleField: "name",
    fields: [
      { name: "name", label: "Service", type: "text", required: true, placeholder: "Web application development" },
      { name: "pricingType", label: "Pricing type", type: "select", options: PRICING_TYPES },
      { name: "defaultRate", label: "Default price", type: "money" },
      { name: "active", label: "Active", type: "boolean" },
      { name: "taxable", label: "Taxable", type: "boolean" },
      { name: "description", label: "Description", type: "textarea", wide: true },
      { name: "notes", label: "Notes", type: "textarea", wide: true, advanced: true },
    ],
  },

  payment: {
    model: "payment",
    label: "Payment",
    plural: "Payments",
    titleField: "reference",
    fields: [
      { name: "clientId", label: "Client", type: "select", relation: "client", required: true },
      { name: "invoiceId", label: "Invoice", type: "select", relation: "invoice", help: "Balances update automatically" },
      { name: "projectId", label: "Project", type: "select", relation: "project" },
      { name: "amount", label: "Amount", type: "money", required: true },
      { name: "date", label: "Date received", type: "date" },
      { name: "method", label: "Method", type: "select", options: PAYMENT_METHODS },
      { name: "reference", label: "Reference #", type: "text", advanced: true },
      { name: "notes", label: "Notes", type: "textarea", wide: true, advanced: true },
    ],
  },

  expense: {
    model: "expense",
    label: "Expense",
    plural: "Expenses",
    titleField: "description",
    fields: [
      { name: "description", label: "Description", type: "text", required: true, placeholder: "Vercel Pro" },
      { name: "amount", label: "Amount", type: "money", required: true },
      { name: "tax", label: "Tax", type: "money" },
      { name: "category", label: "Category", type: "select", options: EXPENSE_CATEGORIES },
      { name: "date", label: "Date", type: "date" },
      { name: "method", label: "Payment method", type: "select", options: PAYMENT_METHODS },
      { name: "clientId", label: "Client", type: "select", relation: "client" },
      { name: "projectId", label: "Project", type: "select", relation: "project" },
      { name: "business", label: "Business expense", type: "boolean" },
      { name: "billable", label: "Rebill to client", type: "boolean" },
      { name: "recurring", label: "Recurring", type: "boolean", advanced: true },
      { name: "receiptUrl", label: "Receipt", type: "file", wide: true, advanced: true },
      { name: "notes", label: "Notes", type: "textarea", wide: true, advanced: true },
    ],
  },

  recurringService: {
    model: "recurringService",
    label: "Recurring service",
    plural: "Recurring",
    titleField: "name",
    fields: [
      { name: "name", label: "Name", type: "text", required: true, placeholder: "Website maintenance" },
      { name: "clientId", label: "Client", type: "select", relation: "client", required: true },
      { name: "amount", label: "Amount", type: "money", required: true },
      { name: "frequency", label: "Frequency", type: "select", options: FREQUENCIES },
      { name: "startDate", label: "Start date", type: "date" },
      { name: "nextBillingDate", label: "Next billing", type: "date" },
      { name: "active", label: "Active", type: "boolean" },
      { name: "projectId", label: "Project", type: "select", relation: "project", advanced: true },
      { name: "serviceId", label: "Service", type: "select", relation: "service", advanced: true },
      { name: "endDate", label: "End date", type: "date", advanced: true },
      { name: "notes", label: "Notes", type: "textarea", wide: true, advanced: true },
    ],
  },

  calendarEvent: {
    model: "calendarEvent",
    label: "Event",
    plural: "Events",
    titleField: "title",
    fields: [
      { name: "title", label: "Title", type: "text", required: true },
      { name: "type", label: "Type", type: "select", options: EVENT_TYPES },
      { name: "start", label: "Starts", type: "datetime", required: true },
      { name: "end", label: "Ends", type: "datetime" },
      { name: "allDay", label: "All day", type: "boolean" },
      { name: "clientId", label: "Client", type: "select", relation: "client" },
      { name: "projectId", label: "Project", type: "select", relation: "project" },
      { name: "location", label: "Location", type: "text", advanced: true },
      { name: "notes", label: "Notes", type: "textarea", wide: true, advanced: true },
    ],
  },

  communication: {
    model: "communication",
    label: "Interaction",
    plural: "Communications",
    titleField: "summary",
    fields: [
      { name: "clientId", label: "Client", type: "select", relation: "client" },
      { name: "type", label: "Type", type: "select", options: COMMUNICATION_TYPES },
      { name: "date", label: "Date", type: "date" },
      { name: "direction", label: "Direction", type: "select", options: ["Outgoing", "Incoming"] },
      { name: "summary", label: "Summary", type: "text", required: true, wide: true, placeholder: "Scoped phase 2 over a call" },
      { name: "followUpDate", label: "Follow up on", type: "date" },
      { name: "followUpDone", label: "Follow-up done", type: "boolean" },
      { name: "projectId", label: "Project", type: "select", relation: "project", advanced: true },
      { name: "notes", label: "Notes", type: "textarea", wide: true, advanced: true },
    ],
  },

  document: {
    model: "document",
    label: "Document",
    plural: "Documents",
    titleField: "name",
    fields: [
      { name: "name", label: "Name", type: "text", required: true },
      { name: "category", label: "Category", type: "select", options: DOCUMENT_CATEGORIES },
      { name: "clientId", label: "Client", type: "select", relation: "client" },
      { name: "projectId", label: "Project", type: "select", relation: "project" },
      { name: "fileUrl", label: "File", type: "file", wide: true },
      { name: "notes", label: "Notes", type: "textarea", wide: true, advanced: true },
    ],
  },

  changeRequest: {
    model: "changeRequest",
    label: "Change request",
    plural: "Change requests",
    titleField: "title",
    fields: [
      { name: "title", label: "Title", type: "text", required: true, placeholder: "Add multi-language support" },
      { name: "projectId", label: "Project", type: "select", relation: "project", required: true },
      { name: "status", label: "Status", type: "select", options: CHANGE_REQUEST_STATUSES },
      { name: "requestedDate", label: "Requested", type: "date" },
      { name: "additionalHours", label: "Additional hours", type: "hours" },
      { name: "additionalCost", label: "Additional cost", type: "money" },
      { name: "clientApproved", label: "Client approved", type: "boolean" },
      { name: "appliedToProject", label: "Add to project budget", type: "boolean", help: "Rolls hours + cost into the project totals" },
      { name: "description", label: "Description", type: "textarea", wide: true },
      { name: "notes", label: "Notes", type: "textarea", wide: true, advanced: true },
    ],
  },

  projectRequirement: {
    model: "projectRequirement",
    label: "Requirement",
    plural: "Requirements",
    titleField: "title",
    fields: [
      { name: "title", label: "Requirement", type: "text", required: true, wide: true },
      { name: "category", label: "Category", type: "select", options: REQUIREMENT_CATEGORIES },
      { name: "done", label: "Delivered", type: "boolean" },
      { name: "detail", label: "Detail", type: "textarea", wide: true },
    ],
  },

  invoice: {
    model: "invoice",
    label: "Invoice",
    plural: "Invoices",
    titleField: "number",
    fields: [
      { name: "clientId", label: "Client", type: "select", relation: "client", required: true },
      { name: "projectId", label: "Project", type: "select", relation: "project" },
      { name: "status", label: "Status", type: "select", options: INVOICE_STATUSES },
      { name: "issueDate", label: "Issue date", type: "date" },
      { name: "dueDate", label: "Due date", type: "date" },
      { name: "title", label: "Title", type: "text", wide: true },
    ],
  },

  quote: {
    model: "quote",
    label: "Quote",
    plural: "Quotes",
    titleField: "number",
    fields: [
      { name: "clientId", label: "Client", type: "select", relation: "client" },
      { name: "projectId", label: "Project", type: "select", relation: "project" },
      { name: "status", label: "Status", type: "select", options: QUOTE_STATUSES },
      { name: "issueDate", label: "Issue date", type: "date" },
      { name: "expiryDate", label: "Expires", type: "date" },
      { name: "title", label: "Title", type: "text", wide: true },
    ],
  },
} satisfies Record<string, EntitySpec>;

export type EntityName = keyof typeof ENTITIES;

export function getSpec(name: EntityName): EntitySpec {
  return ENTITIES[name];
}

/** Field names that hold dates, used by the action layer to coerce input. */
export const DATE_FIELDS = new Set([
  "date",
  "startDate",
  "endDate",
  "targetDate",
  "completedDate",
  "issueDate",
  "dueDate",
  "expiryDate",
  "nextFollowUp",
  "nextBillingDate",
  "expectedCloseDate",
  "requestedDate",
  "approvedDate",
  "followUpDate",
  "start",
  "end",
  "startedAt",
  "endedAt",
  "sentAt",
  "viewedAt",
  "respondedAt",
  "convertedAt",
]);
