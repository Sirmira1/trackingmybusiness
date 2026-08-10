/** Shared vocabulary: every status, category and colour lives here. */

export type Tone =
  | "gray"
  | "blue"
  | "green"
  | "amber"
  | "red"
  | "violet"
  | "cyan"
  | "pink";

export const CLIENT_STATUSES = [
  "Lead",
  "Potential Client",
  "Active",
  "Completed",
  "Inactive",
] as const;

export const CLIENT_STATUS_TONE: Record<string, Tone> = {
  Lead: "violet",
  "Potential Client": "cyan",
  Active: "green",
  Completed: "blue",
  Inactive: "gray",
};

export const LEAD_STATUSES = [
  "New",
  "Contacted",
  "Discussion",
  "Proposal Sent",
  "Negotiating",
  "Won",
  "Lost",
] as const;

export const LEAD_STATUS_TONE: Record<string, Tone> = {
  New: "gray",
  Contacted: "cyan",
  Discussion: "blue",
  "Proposal Sent": "violet",
  Negotiating: "amber",
  Won: "green",
  Lost: "red",
};

export const PROJECT_STATUSES = [
  "Planning",
  "Quoted",
  "Active",
  "Waiting on Client",
  "Paused",
  "Completed",
  "Cancelled",
] as const;

export const PROJECT_STATUS_TONE: Record<string, Tone> = {
  Planning: "gray",
  Quoted: "violet",
  Active: "green",
  "Waiting on Client": "amber",
  Paused: "cyan",
  Completed: "blue",
  Cancelled: "red",
};

/** Statuses that represent work still on the books. */
export const OPEN_PROJECT_STATUSES = [
  "Planning",
  "Quoted",
  "Active",
  "Waiting on Client",
  "Paused",
];

export const PRIORITIES = ["Low", "Medium", "High", "Urgent"] as const;

export const PRIORITY_TONE: Record<string, Tone> = {
  Low: "gray",
  Medium: "blue",
  High: "amber",
  Urgent: "red",
};

export const TASK_STATUSES = [
  "Backlog",
  "To Do",
  "In Progress",
  "Blocked",
  "Review",
  "Done",
] as const;

export const TASK_STATUS_TONE: Record<string, Tone> = {
  Backlog: "gray",
  "To Do": "cyan",
  "In Progress": "blue",
  Blocked: "red",
  Review: "violet",
  Done: "green",
};

export const QUOTE_STATUSES = [
  "Draft",
  "Sent",
  "Viewed",
  "Accepted",
  "Rejected",
  "Expired",
] as const;

export const QUOTE_STATUS_TONE: Record<string, Tone> = {
  Draft: "gray",
  Sent: "blue",
  Viewed: "cyan",
  Accepted: "green",
  Rejected: "red",
  Expired: "amber",
};

export const INVOICE_STATUSES = [
  "Draft",
  "Sent",
  "Partially Paid",
  "Paid",
  "Overdue",
  "Cancelled",
] as const;

export const INVOICE_STATUS_TONE: Record<string, Tone> = {
  Draft: "gray",
  Sent: "blue",
  "Partially Paid": "amber",
  Paid: "green",
  Overdue: "red",
  Cancelled: "gray",
};

export const PAYMENT_METHODS = [
  "Cash",
  "E-transfer",
  "Bank transfer",
  "Credit card",
  "Debit",
  "PayPal",
  "Other",
] as const;

export const EXPENSE_CATEGORIES = [
  "Software",
  "Hosting",
  "Domains",
  "Hardware",
  "Office",
  "Transportation",
  "Advertising",
  "Contractor",
  "Banking/Payment Fees",
  "Education",
  "Other",
] as const;

export const PRICING_TYPES = ["Hourly", "Fixed", "Monthly", "Custom"] as const;
export const BILLING_TYPES = ["Hourly", "Fixed", "Monthly"] as const;
export const FREQUENCIES = ["Weekly", "Monthly", "Quarterly", "Yearly"] as const;

export const COMMUNICATION_TYPES = [
  "Email",
  "Call",
  "Meeting",
  "Message",
  "Other",
] as const;

export const CONTACT_METHODS = [
  "Email",
  "Phone",
  "Text",
  "Meeting",
  "Other",
] as const;

export const EVENT_TYPES = [
  "Meeting",
  "Call",
  "Deadline",
  "Follow-up",
  "Reminder",
  "Other",
] as const;

export const EVENT_TYPE_TONE: Record<string, Tone> = {
  Meeting: "violet",
  Call: "cyan",
  Deadline: "red",
  "Follow-up": "amber",
  Reminder: "blue",
  Other: "gray",
};

export const DOCUMENT_CATEGORIES = [
  "Contract",
  "Agreement",
  "Requirements",
  "Design",
  "Image",
  "PDF",
  "Receipt",
  "Other",
] as const;

export const REQUIREMENT_CATEGORIES = [
  "Goal",
  "Feature",
  "Requirement",
  "Design",
  "Technical",
  "Deliverable",
  "Acceptance Criteria",
  "Out of Scope",
  "Note",
] as const;

export const REQUIREMENT_TONE: Record<string, Tone> = {
  Goal: "violet",
  Feature: "blue",
  Requirement: "cyan",
  Design: "pink",
  Technical: "amber",
  Deliverable: "green",
  "Acceptance Criteria": "green",
  "Out of Scope": "red",
  Note: "gray",
};

export const CHANGE_REQUEST_STATUSES = [
  "Requested",
  "Estimated",
  "Awaiting Approval",
  "Approved",
  "Rejected",
  "Completed",
] as const;

export const CHANGE_REQUEST_TONE: Record<string, Tone> = {
  Requested: "gray",
  Estimated: "cyan",
  "Awaiting Approval": "amber",
  Approved: "green",
  Rejected: "red",
  Completed: "blue",
};

export const CURRENCIES = ["CAD", "USD", "EUR", "GBP", "AUD"] as const;

export const UNITS = ["hours", "fixed", "months", "units", "days"] as const;

/** Chart palette — readable on both themes, referenced by every chart. */
export const CHART_COLORS = [
  "#6366f1",
  "#22d3ee",
  "#34d399",
  "#fbbf24",
  "#f472b6",
  "#a78bfa",
  "#fb923c",
  "#60a5fa",
];
