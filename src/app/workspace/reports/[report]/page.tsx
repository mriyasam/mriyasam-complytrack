import { notFound } from "next/navigation";
import { AccessDenied } from "@/components/compliance/app-shell";
import { FiltersBar } from "@/components/compliance/filters";
import { EmployeeList } from "@/components/compliance/employee-list";
import { DataGrid, type GridColumn } from "@/components/compliance/data-grid";
import {
  pageAccess,
  filterOptions,
  complianceRows,
} from "@/lib/dashboard-data";
import {
  parseFilters,
  filterQuery,
  type SearchParams,
} from "@/lib/dashboard-model";
const reports: Record<
  string,
  {
    title: string;
    description: string;
    kind: "employees" | "follow_up" | "renewals";
  }
> = {
  "employee-compliance": {
    title: "Employee Compliance",
    description:
      "Review compliance by employee and open their document requirements.",
    kind: "employees",
  },
  "document-follow-up": {
    title: "Document Follow-up",
    description:
      "Find missing, overdue and unassessed requirements. Each row is a document item.",
    kind: "follow_up",
  },
  "renewal-forecast": {
    title: "Renewal Forecast",
    description:
      "Review upcoming renewals measured from the start of their warning window.",
    kind: "renewals",
  },
};
const columns: GridColumn[] = [
  { key: "first_name", label: "First name", type: "employee" },
  { key: "last_name", label: "Last name", type: "employee" },
  { key: "document_name", label: "Document" },
  { key: "category_name", label: "Category", sortable: false },
  { key: "required_input", label: "Input", sortable: false },
  { key: "status_code", label: "Status", type: "status", sortable: false },
  { key: "current_due_on", label: "Due date", type: "date" },
  { key: "rule_status", label: "Rule", type: "status", sortable: false },
];
export default async function Report({
  params,
  searchParams,
}: {
  params: Promise<{ report: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const { report } = await params;
  const config = reports[report];
  if (!config) notFound();
  if (!(await pageAccess()).reports) return <AccessDenied />;
  const f = parseFilters(await searchParams);
  const [options, data] = await Promise.all([
    filterOptions(),
    complianceRows(f, config.kind),
  ]);
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>{config.title}</h1>
          <p>{config.description}</p>
        </div>
        <a
          className="small-action"
          href={`/workspace/reports/${report}/export?${filterQuery(f)}`}
        >
          Export results
        </a>
        <span className="view-chip">
          {data.total} matching{" "}
          {config.kind === "employees" ? "employees" : "items"}
        </span>
      </div>
      <FiltersBar
        filters={f}
        {...options}
        items={config.kind !== "employees"}
      />
      {config.kind === "employees" ? (
        <EmployeeList data={data} filters={f} />
      ) : (
        <section className="data-panel">
          <h2>
            {config.kind === "renewals"
              ? "Upcoming renewal requirements"
              : "Obligations to follow up"}
          </h2>
          <p className="panel-description">
            “Needs review” means applicability or a rule has not yet been
            approved.
          </p>
          <DataGrid
            data={data}
            filters={f}
            columns={columns}
            label={config.title}
            empty={
              config.kind === "renewals"
                ? "No approved renewal dates fall in this risk window. Draft rules do not produce an operational forecast."
                : undefined
            }
          />
        </section>
      )}
    </>
  );
}
