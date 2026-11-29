import { pageAccess } from "@/lib/dashboard-data";
import { requireAccess } from "@/lib/access";
import { supabaseServer } from "@/lib/supabase/server";
import { AccessDenied } from "@/components/compliance/app-shell";
import { saveCohort, addCohortMember, removeCohortMember } from "../actions";
export default async function Cohorts({
  searchParams,
}: {
  searchParams: Promise<{
    cohort?: string;
    q?: string;
    error?: string;
    saved?: string;
  }>;
}) {
  if (!(await pageAccess()).cohorts) return <AccessDenied />;
  const a = await requireAccess(),
    p = await searchParams,
    db = await supabaseServer();
  const [cohorts, employees, members] = await Promise.all([
    db
      .from("cohorts")
      .select("id,label,code")
      .eq("active", true)
      .order("label"),
    db
      .from("employees")
      .select("id,first_name,last_name,employment_status")
      .order("last_name"),
    db
      .from("cohort_memberships")
      .select("employee_id,cohort_id")
      .is("left_on", null),
  ]);
  if (cohorts.error || employees.error || members.error)
    throw new Error("Cohort data unavailable");
  const selected =
      cohorts.data.find((c) => c.id === p.cohort) ?? cohorts.data[0],
    ids = new Set(
      members.data
        .filter((m) => m.cohort_id === selected?.id)
        .map((m) => m.employee_id),
    );
  const q = (p.q ?? "").toLowerCase().slice(0, 100),
    canEdit = ["super_admin", "admin"].includes(a.role);
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Manage cohorts</h1>
          <p>Create cohorts and manage their employee membership.</p>
        </div>
      </div>
      {p.error && (
        <p role="alert">
          The change could not be saved. Check for duplicate codes or
          membership.
        </p>
      )}
      {p.saved && <p role="status">Cohort created.</p>}
      <section className="data-panel">
        <form className="admin-form" method="get">
          <label>
            Cohort
            <select name="cohort" defaultValue={selected?.id}>
              {cohorts.data.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
          <label>
            Search first or last name
            <input name="q" type="search" defaultValue={p.q ?? ""} />
          </label>
          <button className="small-action">Apply filters</button>
        </form>
        <div className="table-scroll">
          <table className="catalog-table">
            <thead>
              <tr>
                <th>First name</th>
                <th>Last name</th>
                <th>Employment status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {employees.data
                .filter(
                  (e) =>
                    ids.has(e.id) &&
                    `${e.first_name} ${e.last_name}`.toLowerCase().includes(q),
                )
                .map((e) => (
                  <tr key={e.id}>
                    <td>
                      <a href={"/workspace/employees/" + e.id}>
                        {e.first_name}
                      </a>
                    </td>
                    <td>{e.last_name}</td>
                    <td>{e.employment_status}</td>
                    <td>
                      {canEdit && (
                        <form action={removeCohortMember}>
                          <input
                            type="hidden"
                            name="cohort"
                            value={selected.id}
                          />
                          <input type="hidden" name="employee" value={e.id} />
                          <button className="text-link">
                            Remove from cohort
                          </button>
                        </form>
                      )}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
        {!ids.size && (
          <p className="empty-message">No employees in this cohort.</p>
        )}
      </section>
      {canEdit && (
        <div className="dashboard-two admin-editor">
          <section className="data-panel">
            <h2>New cohort</h2>
            <form action={saveCohort} className="admin-form">
              <label>
                Cohort name
                <input name="label" required maxLength={150} />
              </label>
              <label>
                Code
                <input
                  name="code"
                  required
                  pattern="[a-z0-9_]+"
                  maxLength={80}
                />
              </label>
              <label>
                Description
                <input name="description" />
              </label>
              <button className="small-action">Create cohort</button>
            </form>
          </section>
          <section className="data-panel">
            <h2>Add employees</h2>
            {selected ? (
              <form action={addCohortMember} className="admin-form">
                <input type="hidden" name="cohort" value={selected.id} />
                <label>
                  Employee
                  <select name="employee" required>
                    {employees.data
                      .filter((e) => !ids.has(e.id))
                      .map((e) => (
                        <option key={e.id} value={e.id}>
                          {e.first_name} {e.last_name}
                        </option>
                      ))}
                  </select>
                </label>
                <button className="small-action">
                  Add to {selected.label}
                </button>
              </form>
            ) : (
              <p>Create a cohort first.</p>
            )}
          </section>
        </div>
      )}
    </>
  );
}
