import { AccessDenied } from "@/components/compliance/app-shell";
import { FiltersBar } from "@/components/compliance/filters";
import { EmployeeList } from "@/components/compliance/employee-list";
import {
  pageAccess,
  filterOptions,
  complianceRows,
} from "@/lib/dashboard-data";
import { parseFilters, type SearchParams } from "@/lib/dashboard-model";
export default async function Employees({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const access = await pageAccess();
  if (!access.employees) return <AccessDenied />;
  const f = parseFilters(await searchParams);
  const [options, data] = await Promise.all([
    filterOptions(),
    complianceRows(f),
  ]);
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Employees</h1>
          <p>Find an employee and review their compliance requirements.</p>
        </div>
        <span className="view-chip">{data.total} matching employees</span>
      </div>
      <FiltersBar filters={f} {...options} />
      <EmployeeList data={data} filters={f} />
    </>
  );
}
