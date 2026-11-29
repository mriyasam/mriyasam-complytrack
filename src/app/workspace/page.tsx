import { Dashboard } from "@/components/compliance/dashboard";
import { AccessDenied } from "@/components/compliance/app-shell";
import { FiltersBar } from "@/components/compliance/filters";
import {
  dashboardData,
  complianceRows,
  filterOptions,
  pageAccess,
} from "@/lib/dashboard-data";
import { parseFilters, type SearchParams } from "@/lib/dashboard-model";
export default async function Workspace({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const access = await pageAccess();
  if (!access.dashboard) return <AccessDenied />;
  const f = { ...parseFilters(await searchParams), status: "active" };
  const [data, options, priority] = await Promise.all([
    dashboardData(f),
    filterOptions(),
    access.reports
      ? complianceRows(f, "employees")
      : Promise.resolve({ total: 0, page: 0, page_size: 10, items: [] }),
  ]);
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Compliance overview</h1>
          <p>
            See the overall picture and go directly to the employees who need
            attention.
          </p>
        </div>
        <span className="view-chip">Workbook records</span>
      </div>
      <FiltersBar filters={f} {...options} activeOnly />
      <Dashboard
        data={data}
        filters={f}
        priority={priority}
        canDrill={access.reports}
      />
    </>
  );
}
