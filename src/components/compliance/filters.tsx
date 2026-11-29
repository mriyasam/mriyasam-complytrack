"use client";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { type Filters } from "@/lib/dashboard-model";
export function FiltersBar({
  filters: f,
  hires,
  cohorts,
  categories,
  employees = [],
  activeOnly = false,
  items = false,
  resetPath,
}: {
  filters: Filters;
  hires: { code: string; label: string }[];
  cohorts: { code: string; label: string }[];
  categories: { code: string; label: string }[];
  employees?: {
    id: string;
    first_name: string;
    last_name: string;
    employee_code: string;
    employment_status?: string;
  }[];
  activeOnly?: boolean;
  items?: boolean;
  resetPath?: string;
}) {
  const path = usePathname();
  return (
    <form
      key={JSON.stringify(f)}
      method="get"
      action={path}
      className="filter-panel"
      aria-label="Filter current view"
    >
      <label>
        Employee status
        <select name="status" defaultValue={f.status}>
          {!activeOnly && <option value="all">All employees</option>}
          <option value="active">Active</option>
          {!activeOnly && <option value="terminated">Terminated</option>}
          {!activeOnly && <option value="on_leave">On leave</option>}
        </select>
      </label>
      <label>
        Hire category
        <select name="hire" defaultValue={f.hire}>
          <option value="">All hire categories</option>
          {hires.map((x) => (
            <option key={x.code} value={x.code}>
              {x.label}
            </option>
          ))}
        </select>
      </label>
      <label>
        Cohort
        <select name="cohort" defaultValue={f.cohort}>
          <option value="">All cohorts</option>
          {cohorts.map((x) => (
            <option key={x.code} value={x.code}>
              {x.label}
            </option>
          ))}
        </select>
      </label>
      <label>
        Compliance %
        <select name="band" defaultValue={f.band}>
          <option value="all">All percentages</option>
          <option value="100">100%</option>
          <option value="below">Below 100%</option>
          <option value="0">0% to &lt;25%</option>
          <option value="1">25% to &lt;50%</option>
          <option value="2">50% to &lt;75%</option>
          <option value="3">75% to &lt;100%</option>
          <option value="unknown">Not assessed</option>
        </select>
      </label>
      <label>
        Risk window (days)
        <select name="risk" defaultValue={String(f.risk)}>
          {Array.from(new Set([7, 14, 30, 60, 90, f.risk]))
            .sort((a, b) => a - b)
            .map((n) => (
              <option key={n} value={n}>
                {n} days
              </option>
            ))}
        </select>
      </label>
      <label className="search-filter">
        Employee name or ID
        <input
          list="employee-options"
          name="q"
          type="search"
          defaultValue={f.q}
          maxLength={100}
          placeholder="Search name or ID"
        />
      </label>
      <datalist id="employee-options">
        {employees
          .filter(
            (e) =>
              !e.employment_status ||
              f.status === "all" ||
              e.employment_status === f.status,
          )
          .map((e) => (
            <option key={e.id} value={`${e.first_name} ${e.last_name}`}>
              {e.employee_code}
            </option>
          ))}
      </datalist>
      {items && (
        <>
          <label>
            Document status
            <select name="state" defaultValue={f.state}>
              <option value="all">All follow-up items</option>
              <option value="needs_review">Needs review</option>
              <option value="outstanding">Missing or overdue</option>
              <option value="due_soon">Due soon</option>
              <option value="awaiting_signature">Awaiting signature</option>
              <option value="expired">Expired</option>
            </select>
          </label>
          <label>
            Document category
            <select name="category" defaultValue={f.category}>
              <option value="">All categories</option>
              {categories.map((x) => (
                <option key={x.code} value={x.code}>
                  {x.label}
                </option>
              ))}
            </select>
          </label>
        </>
      )}
      <input type="hidden" name="size" value={f.size} />
      <input type="hidden" name="sort" value={f.sort} />
      <input type="hidden" name="desc" value={String(f.desc)} />
      <div className="filter-actions">
        <Button type="submit" size="sm">
          Apply filters
        </Button>
        <a href={resetPath ?? path}>Reset filters</a>
      </div>
    </form>
  );
}
