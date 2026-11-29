import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAccess } from "@/lib/access";
import { pageAccess } from "@/lib/dashboard-data";
import { supabaseServer } from "@/lib/supabase/server";
import { AccessDenied } from "@/components/compliance/app-shell";
import { saveEmployee } from "./actions";
export default async function EditEmployee({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const a = await requireAccess();
  if (
    !(await pageAccess()).employees ||
    !["super_admin", "admin", "manager"].includes(a.role)
  )
    return <AccessDenied />;
  const { id } = await params,
    p = await searchParams;
  if (!/^[a-f0-9-]{36}$/i.test(id)) notFound();
  const db = await supabaseServer();
  const [employee, credentials] = await Promise.all([
    db
      .from("employees")
      .select("id,first_name,last_name,start_date,job_title")
      .eq("id", id)
      .maybeSingle(),
    db
      .from("employee_credentials")
      .select("id,credential_name,school_name")
      .eq("employee_id", id)
      .eq("credential_type", "education")
      .order("id")
      .limit(1),
  ]);
  if (employee.error || credentials.error)
    throw new Error("Employee form unavailable");
  if (!employee.data) notFound();
  const e = employee.data,
    c = credentials.data[0];
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Edit employee</h1>
          <p>Update names, employment details and education.</p>
        </div>
      </div>
      {p.error && (
        <p role="alert">
          The changes could not be saved. Check the fields and your access.
        </p>
      )}
      <section className="data-panel">
        <form action={saveEmployee} className="admin-form">
          <input type="hidden" name="id" value={e.id} />
          <input type="hidden" name="credential" value={c?.id ?? ""} />
          <label>
            First name
            <input
              name="first"
              required
              maxLength={150}
              defaultValue={e.first_name}
            />
          </label>
          <label>
            Last name
            <input
              aria-label="Last name"
              name="last"
              maxLength={250}
              defaultValue={e.last_name}
            />
            <small>Saved in uppercase.</small>
          </label>
          <label>
            Job title
            <input
              name="job"
              maxLength={500}
              defaultValue={e.job_title ?? ""}
            />
          </label>
          <label>
            Start date
            <input name="start" type="date" defaultValue={e.start_date ?? ""} />
          </label>
          <label>
            Degree or qualification
            <input
              name="degree"
              maxLength={1000}
              defaultValue={c?.credential_name ?? ""}
            />
          </label>
          <label>
            School or institution
            <input
              name="school"
              maxLength={1000}
              defaultValue={c?.school_name ?? ""}
            />
          </label>
          <div className="full-field">
            <button className="small-action">Save employee</button>{" "}
            <Link href={"/workspace/employees/" + id}>Cancel</Link>
          </div>
        </form>
      </section>
    </>
  );
}
