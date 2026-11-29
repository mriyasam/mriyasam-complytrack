"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
export function Navigation({ access }: { access: Record<string, boolean> }) {
  const path = usePathname();
  return (
    <nav className="portal-nav" aria-label="Main navigation">
      {access.dashboard && (
        <Link
          href="/workspace"
          aria-current={path === "/workspace" ? "page" : undefined}
        >
          Dashboard
        </Link>
      )}
      {access.employees && (
        <Link
          href="/workspace/employees"
          aria-current={
            path.startsWith("/workspace/employees") ? "page" : undefined
          }
        >
          Employees
        </Link>
      )}
      {access.documents && (
        <Link
          href="/workspace/documents"
          aria-current={path === "/workspace/documents" ? "page" : undefined}
        >
          Documents
        </Link>
      )}
      {access.reports && (
        <details
          name="portal-menu"
          className={path.includes("/reports/") ? "selected" : ""}
        >
          <summary title="Open compliance reports">Reports ▾</summary>
          <div className="nav-popover">
            <Link href="/workspace/reports/employee-compliance">
              Employee Compliance
            </Link>
            <Link href="/workspace/reports/document-follow-up">
              Document Follow-up
            </Link>
            <Link href="/workspace/reports/renewal-forecast">
              Renewal Forecast
            </Link>
          </div>
        </details>
      )}
      {(access.users ||
        access.templates ||
        access.cohorts ||
        access.reminders) && (
        <details
          name="portal-menu"
          className={path.startsWith("/admin") ? "selected" : ""}
        >
          <summary title="Open administration pages">Admin ▾</summary>
          <div className="nav-popover">
            {access.users && <Link href="/admin/users">User management</Link>}
            {access.templates && (
              <Link href="/admin/templates">Template management</Link>
            )}
            {access.cohorts && (
              <Link href="/admin/cohorts">Manage cohorts</Link>
            )}
            {access.reminders && <Link href="/admin/reminders">Reminders</Link>}
          </div>
        </details>
      )}
    </nav>
  );
}
