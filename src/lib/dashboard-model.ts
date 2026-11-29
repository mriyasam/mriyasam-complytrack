import { z } from "zod";
export type SearchParams = Record<string, string | string[] | undefined>;
export const PAGE_SIZES = [10, 25, 50, 100] as const;
export const BANDS = [
  "all",
  "100",
  "below",
  "unknown",
  "0",
  "1",
  "2",
  "3",
] as const;
export const SORT_KEYS = [
  "first_name",
  "last_name",
  "employee_code",
  "compliance_percent",
  "start_date",
  "document_name",
  "current_due_on",
] as const;
const statuses = ["active", "terminated", "on_leave", "all"];
export const ITEM_STATES = [
  "all",
  "outstanding",
  "needs_review",
  "expired",
  "overdue",
  "missing",
  "awaiting_signature",
  "due_soon",
  "complete",
  "not_applicable",
] as const;
const first = (v: string | string[] | undefined) =>
  Array.isArray(v) ? v[0] : v;
export function parseFilters(input: SearchParams) {
  const val = (k: string) => first(input[k]) ?? "";
  const safeCode = (k: string) =>
    /^[a-z0-9_]{1,80}$/.test(val(k)) ? val(k) : "";
  const page = Number(val("page") || 0),
    size = Number(val("size") || 10),
    risk = Number(val("risk") || 30);
  return {
    status: statuses.includes(val("status")) ? val("status") : "active",
    hire: safeCode("hire"),
    cohort: safeCode("cohort"),
    band: BANDS.includes(val("band") as (typeof BANDS)[number])
      ? val("band")
      : "all",
    q: val("q").trim().slice(0, 100),
    risk: Number.isInteger(risk) && risk >= 0 && risk <= 365 ? risk : 30,
    page: Number.isSafeInteger(page) && page >= 0 ? Math.min(page, 100000) : 0,
    size: PAGE_SIZES.includes(size as (typeof PAGE_SIZES)[number]) ? size : 10,
    sort: SORT_KEYS.includes(val("sort") as (typeof SORT_KEYS)[number])
      ? val("sort")
      : "last_name",
    desc: val("desc") === "true",
    state: ITEM_STATES.includes(val("state") as (typeof ITEM_STATES)[number])
      ? val("state")
      : "all",
    category: safeCode("category"),
  };
}
export type Filters = ReturnType<typeof parseFilters>;
export function filterQuery(
  f: Filters,
  patch: Partial<Record<keyof Filters, string | number | boolean>> = {},
) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries({ ...f, ...patch })) {
    if (value !== "" && value !== undefined) query.set(key, String(value));
  }
  return query.toString();
}
export function safeReturnPath(value: string | undefined) {
  if (!value || value.includes("\\")) return "/workspace/employees";
  try {
    const url = new URL(value, "https://complytrack.invalid");
    const allowed = [
      "/workspace",
      "/workspace/employees",
      "/workspace/reports/employee-compliance",
      "/workspace/reports/document-follow-up",
      "/workspace/reports/renewal-forecast",
    ];
    return url.origin === "https://complytrack.invalid" &&
      allowed.includes(url.pathname)
      ? url.pathname + url.search
      : "/workspace/employees";
  } catch {
    return "/workspace/employees";
  }
}
const Series = z.array(
  z.object({ label: z.string(), value: z.number().nonnegative() }),
);
export const OverviewSchema = z.object({
  data_mode: z.string(),
  as_of_date: z.string(),
  totals: z.object({
    employees: z.number(),
    fully_compliant: z.number(),
    not_assessed: z.number(),
    sample_percentages: z.number(),
    average_employee_percentage: z.number().nullable(),
    outstanding_obligations: z.number(),
    obligations_needing_review: z.number(),
    signatures_needed: z.number(),
    employees_at_risk: z.number(),
    upcoming_renewals: z.number(),
  }),
  compliance_pie: Series,
  compliance_bars: Series,
  employment_status_pie: Series,
  document_category_bars: z.array(
    z.object({
      category_code: z.string(),
      category_name: z.string(),
      outstanding: z.number(),
      due_soon: z.number(),
      needs_review: z.number(),
      complete: z.number(),
    }),
  ),
  renewal_week_bars: z.array(
    z.object({
      week_start: z.string(),
      obligations: z.number(),
      employees: z.number(),
    }),
  ),
});
export type Overview = z.infer<typeof OverviewSchema>;
export const RowSchema = z.record(z.string(), z.unknown());
export const RowPageSchema = z.object({
  total: z.number().nonnegative(),
  page: z.number().nonnegative(),
  page_size: z.number(),
  items: z.array(RowSchema),
});
export type DataRow = z.infer<typeof RowSchema>;
export type RowPage = z.infer<typeof RowPageSchema>;
export const statusLabels: Record<string, string> = {
  active: "Active",
  disabled: "Disabled",
  super_admin: "Super Admin",
  admin: "Admin",
  manager: "Manager",
  viewer: "User",
  staff: "Staff",
  terminated: "Terminated",
  on_leave: "On leave",
  needs_review: "Needs review",
  not_assessed: "Not assessed",
  not_applicable: "Not applicable",
  expired: "Expired",
  overdue: "Overdue",
  missing: "Missing",
  awaiting_signature: "Awaiting signature",
  due_soon: "Due soon",
  complete: "Complete",
  pending: "Pending review",
  required: "Required",
  not_required: "Not required",
  sign: "Sign",
  submit: "Submit",
  source_record: "Workbook record",
  draft: "Draft",
  approved: "Approved",
  retired: "Retired",
};
export function displayDate(value: unknown) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}/.test(value))
    return "—";
  return new Intl.DateTimeFormat("en-CA", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(value.slice(0, 10) + "T12:00:00Z"));
}
export function rowText(row: DataRow, key: string) {
  const v = row[key];
  return v === null || v === undefined || v === "" ? "—" : String(v);
}
