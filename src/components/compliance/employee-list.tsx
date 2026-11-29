import { DataGrid, type GridColumn } from "./data-grid";
import { type RowPage, type Filters } from "@/lib/dashboard-model";
const columns: GridColumn[] = [
  { key: "employee_code", label: "Employee ID" },
  { key: "first_name", label: "First name", type: "employee" },
  { key: "last_name", label: "Last name", type: "employee" },
  { key: "compliance_percent", label: "Compliance %", type: "score" },
  { key: "hire_category", label: "Hire category", sortable: false },
  {
    key: "employment_status",
    label: "Employment status",
    type: "status",
    sortable: false,
  },
  { key: "start_date", label: "Start date", type: "date" },
  { key: "outstanding_count", label: "Outstanding", sortable: false },
  { key: "review_count", label: "Needs review", sortable: false },
];
export function EmployeeList({
  data,
  filters,
}: {
  data: RowPage;
  filters: Filters;
}) {
  return (
    <section className="data-panel">
      <h2>Employee results</h2>
      <p className="panel-description">
        Expand a row to view documents, or select a name for the employee
        profile. Compliance percentages are calculated from current included
        requirements.
      </p>
      <DataGrid
        data={data}
        filters={filters}
        columns={columns}
        expandEmployees
        label="Employee results"
      />
    </section>
  );
}
