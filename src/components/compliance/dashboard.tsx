import Link from "next/link";
import {
  ArrowUpRight,
  Users,
  CheckCircle2,
  ClipboardList,
  PenLine,
  CalendarClock,
} from "lucide-react";
import {
  type Overview,
  type Filters,
  type RowPage,
  filterQuery,
  displayDate,
} from "@/lib/dashboard-model";
import { DataGrid, type GridColumn } from "./data-grid";
const employeeColumns: GridColumn[] = [
  { key: "first_name", label: "First name", type: "employee" },
  { key: "last_name", label: "Last name", type: "employee" },
  { key: "compliance_percent", label: "Compliance %", type: "score" },
  { key: "hire_category", label: "Hire category", sortable: false },
  {
    key: "employment_status",
    label: "Status",
    type: "status",
    sortable: false,
  },
];
export function Dashboard({
  data: d,
  filters: f,
  priority,
  canDrill,
}: {
  data: Overview;
  filters: Filters;
  priority: RowPage;
  canDrill: boolean;
}) {
  const employeeBase = "/workspace/reports/employee-compliance?",
    followBase = "/workspace/reports/document-follow-up?",
    renewalBase = "/workspace/reports/renewal-forecast?";
  const reportHref = (
    base: string,
    patch: Partial<Record<keyof Filters, string | number | boolean>> = {},
  ) => (canDrill ? base + filterQuery(f, { page: 0, ...patch }) : "#");
  const cards = [
    {
      label: "Employees",
      value: d.totals.employees,
      detail: "In the current filter scope",
      icon: Users,
      href: reportHref(employeeBase),
    },
    {
      label: "Fully compliant",
      value: d.totals.fully_compliant,
      detail: "100% of applicable, included requirements complete",
      icon: CheckCircle2,
      href: reportHref(employeeBase, { band: "100" }),
    },
    {
      label: "Missing documents",
      value: d.totals.outstanding_obligations,
      detail: "Missing or overdue",
      icon: ClipboardList,
      href: reportHref(followBase, { state: "outstanding" }),
    },
    {
      label: "Signatures required",
      value: d.totals.signatures_needed,
      detail:
        d.data_mode === "workbook_records"
          ? "Signature classification pending"
          : "Recorded signature obligations",
      icon: PenLine,
      href: reportHref(followBase, { state: "awaiting_signature" }),
    },
    {
      label:
        d.data_mode === "workbook_records"
          ? "Employees due soon"
          : "Employees at risk",
      value: d.totals.employees_at_risk,
      detail: `Due within ${f.risk} days · source dates`,
      icon: CalendarClock,
      href: reportHref(renewalBase),
    },
  ];
  const bands = [
    ["0–24%", "0", "#b53648"],
    ["25–49%", "1", "#2674a2"],
    ["50–74%", "2", "#7950a7"],
    ["75–99%", "3", "#b36a15"],
    ["100%", "100", "#197553"],
    ["not_assessed", "unknown", "#87979c"],
  ];
  const maxBand = Math.max(1, ...d.compliance_bars.map((b) => b.value));
  return (
    <>
      <div className="kpi-grid">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <Link
              key={c.label}
              className="kpi-card"
              href={c.href}
              aria-disabled={!canDrill}
            >
              <div>
                <span>{c.label}</span>
                <Icon size={17} />
              </div>
              <strong>{c.value.toLocaleString()}</strong>
              <p>{c.detail}</p>
            </Link>
          );
        })}
      </div>
      <div className="dashboard-bottom">
        <section className="data-panel">
          <div className="panel-title-row">
            <div>
              <h2>Employee compliance</h2>
              <p className="panel-description">
                Expand an employee to review their documents.
              </p>
            </div>
            {canDrill && (
              <Link className="text-link" href={reportHref(employeeBase)}>
                View all <ArrowUpRight size={15} />
              </Link>
            )}
          </div>
          {canDrill ? (
            <DataGrid
              data={priority}
              filters={f}
              columns={employeeColumns}
              expandEmployees
              label="Employee compliance"
              empty="No follow-up items match the current filters."
            />
          ) : (
            <p className="empty-message">
              Your page permissions allow summary charts only. Ask your
              administrator for report access to open employee details.
            </p>
          )}
        </section>
        <div className="dashboard-sidebar">
          <section className="data-panel distribution-panel">
            <h2>Compliance distribution</h2>
            <p className="panel-description">
              Select a bar to view matching employees.
            </p>
            <div className="band-chart">
              {bands
                .filter(
                  ([label]) =>
                    label !== "not_assessed" || d.totals.not_assessed > 0,
                )
                .map(([label, band, color]) => {
                  const n =
                    d.compliance_bars.find((x) => x.label === label)?.value ??
                    0;
                  const displayLabel =
                    label === "not_assessed"
                      ? "Not assessed"
                      : (({
                          "0–24%": "0% to <25%",
                          "25–49%": "25% to <50%",
                          "50–74%": "50% to <75%",
                          "75–99%": "75% to <100%",
                        } as Record<string,string>)[label] ?? label);
                  return (
                    <div className="band-row" key={band}>
                      <span>{displayLabel}</span>
                      <div className="bar-track">
                        {n > 0 ? (
                          <Link
                            className="band-fill"
                            aria-label={`${displayLabel}: ${n} employees`}
                            href={reportHref(employeeBase, { band })}
                            style={{
                              width: `${(n / maxBand) * 100}%`,
                              background: color,
                            }}
                          >
                            <strong>{n}</strong>
                          </Link>
                        ) : (
                          <span className="empty-band-count">0</span>
                        )}
                      </div>
                    </div>
                  );
                })}
            </div>
          </section>
          <section className="data-panel">
            <h2>Open a report</h2>
            <p className="panel-description">
              Carry applicable filters into any of the three reports.
            </p>
            {[
              ["Employee Compliance", employeeBase],
              ["Document Follow-up", followBase],
              ["Renewal Forecast", renewalBase],
            ].map(([label, base]) => (
              <Link key={label} className="report-link" href={reportHref(base)}>
                {label}
                <ArrowUpRight size={16} />
              </Link>
            ))}
          </section>
        </div>
      </div>
      <p className="snapshot-note">
        Compliance percentages recalculate from current records and document
        inclusion settings. N/A is excluded; expired, unknown and Flag0 items
        count as incomplete.
        {d.totals.obligations_needing_review.toLocaleString()} document items
        need rule review and are not counted as missing.
        {d.totals.sample_percentages > 0
          ? `${d.totals.sample_percentages} employee percentages are sample snapshots. `
          : ""}
        Totals are calculated from the records visible to your account. View
        date: {displayDate(d.as_of_date)}.
      </p>
    </>
  );
}
