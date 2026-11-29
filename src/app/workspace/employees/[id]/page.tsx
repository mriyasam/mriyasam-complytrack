import Link from "next/link";
import { requireAccess } from "@/lib/access";
import { notFound, redirect } from "next/navigation";
import { pageAccess } from "@/lib/dashboard-data";
import { supabaseServer } from "@/lib/supabase/server";
import { AccessDenied } from "@/components/compliance/app-shell";
import {
  DataGrid,
  StatusBadge,
  type GridColumn,
} from "@/components/compliance/data-grid";
import {
  parseFilters,
  safeReturnPath,
  displayDate,
  type SearchParams,
  type DataRow,
} from "@/lib/dashboard-model";
const columns: GridColumn[] = [
  { key: "document_name", label: "Requirement" },
  { key: "category_name", label: "Category", sortable: false },
  { key: "required_input", label: "Input", sortable: false },
  { key: "status_code", label: "Status", type: "status", sortable: false },
  { key: "current_due_on", label: "Due date", type: "date" },
  { key: "received_on", label: "Received", type: "date", sortable: false },
  { key: "signed_on", label: "Signed", type: "date", sortable: false },
  { key: "rule_status", label: "Rule", type: "status", sortable: false },
];
export default async function EmployeeDetail({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const account = await requireAccess();
  const access = await pageAccess();
  if (!access.employees && !access.reports) return <AccessDenied />;
  const { id } = await params;
  if (
    !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(id)
  )
    notFound();
  const query = await searchParams;
  const f = parseFilters(query);
  const back = safeReturnPath(
    typeof query.from === "string" ? query.from : undefined,
  );
  const client = await supabaseServer();
  const { data: e, error } = await client
    .from("employee_compliance_summary")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error("Employee details are unavailable");
  if (!e) notFound();
  const docQuery = e.is_synthetic
    ? client
        .from("employee_obligation_status")
        .select("*", { count: "exact" })
        .eq("employee_id", id)
        .eq("is_current", true)
    : client
        .from("workbook_item_status")
        .select("*", { count: "exact" })
        .eq("employee_id", id);
  if (f.state === "outstanding")
    docQuery.in("status_code", [
      "expired",
      "overdue",
      "missing",
      "awaiting_signature",
    ]);
  else if (f.state !== "all") docQuery.eq("status_code", f.state);
  const order =
    f.sort === "document_name"
      ? "document_name"
      : f.sort === "current_due_on"
        ? "current_due_on"
        : "category_name";
  const [docs, credentials, memberships] = await Promise.all([
    docQuery
      .order(order, { ascending: !f.desc, nullsFirst: false })
      .order("id")
      .range(f.page * f.size, (f.page + 1) * f.size - 1),
    client
      .from("employee_credentials")
      .select("credential_type,credential_name,school_name")
      .eq("employee_id", id),
    client
      .from("cohort_memberships")
      .select("cohorts(label)")
      .eq("employee_id", id)
      .is("left_on", null),
  ]);
  if (docs.error || credentials.error || memberships.error)
    throw new Error("Employee requirements are unavailable");
  const lastPage = Math.max(0, Math.ceil((docs.count ?? 0) / f.size) - 1);
  if (f.page > lastPage) {
    const next = new URLSearchParams({
      from: back,
      state: f.state,
      page: String(lastPage),
      size: String(f.size),
      sort: f.sort,
      desc: String(f.desc),
    });
    redirect(`/workspace/employees/${id}?${next}`);
  }
  const details: [string, React.ReactNode][] = [
    ["Employee ID", e.employee_code],
    [
      "Status",
      <StatusBadge
        key="status"
        value={e.employment_status ?? "not_assessed"}
      />,
    ],
    [
      "Compliance",
      e.compliance_percent === null
        ? "Not assessed"
        : `${e.compliance_percent}%${e.percentage_method === "sample" ? " (sample)" : e.percentage_method === "workbook" ? " (workbook)" : ""}`,
    ],
    ["Hire category", e.hire_category ?? "—"],
    ["Start date", displayDate(e.start_date)],
    ["Work email", e.work_email ?? "—"],
    ["Role", e.job_title ?? "—"],
    ["Employment type", e.employment_type ?? "—"],
    [
      "Cohorts",
      memberships.data
        .map((x) => x.cohorts?.label)
        .filter(Boolean)
        .join(" · ") || "—",
    ],
    [
      "Education",
      credentials.data
        .map(
          (x) =>
            `${x.credential_name}${x.school_name ? " · " + x.school_name : ""}`,
        )
        .join("; ") || "—",
    ],
  ];
  return (
    <>
      <div className="page-heading">
        <div>
          <Link className="back-link" href={back}>
            ← Back to previous list
          </Link>
          <h1>
            {e.first_name} {e.last_name}
          </h1>
          <p>Employee compliance and document follow-up</p>
        </div>
        {access.employees &&
          ["super_admin", "admin", "manager"].includes(account.role) && (
            <Link
              className="small-action"
              href={`/workspace/employees/${id}/edit`}
            >
              Edit employee
            </Link>
          )}
      </div>
      <div className="employee-detail-layout">
        <section className="data-panel">
          <h2>Employee documents</h2>
          <p className="panel-description">
            Review received marks and dates from the source workbook. Formal
            rule and signature assessment remains pending.
          </p>
          <form method="get" className="detail-filters">
            <input type="hidden" name="from" value={back} />
            <label>
              Document status
              <select name="state" defaultValue={f.state}>
                <option value="all">All statuses</option>
                <option value="needs_review">Needs review</option>
                <option value="not_applicable">Not applicable</option>
                <option value="complete">Complete</option>
                <option value="overdue">Overdue</option>
                <option value="due_soon">Due soon</option>
              </select>
            </label>
            <button type="submit" className="small-action">
              Apply
            </button>
          </form>
          <DataGrid
            data={{
              items: docs.data as DataRow[],
              total: docs.count ?? 0,
              page: f.page,
              page_size: f.size,
            }}
            filters={f}
            columns={columns}
            label="Employee documents"
          />
        </section>
        <aside className="detail-sidebar">
          <section className="data-panel">
            <h2>Employee details</h2>
            <dl className="employee-details">
              {details.map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          </section>
          <section className="data-panel">
            <h2>Assessment status</h2>
            <p className="panel-description">
              {e.review_count} document items require rule review.
            </p>
            <p>
              Workbook dates and received marks are source records, not verified
              signatures or approved compliance rules. Blank received cells are
              shown as missing; unknown marks require review.
            </p>
          </section>
        </aside>
      </div>
    </>
  );
}
