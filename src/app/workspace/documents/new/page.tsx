import Link from "next/link";
import { requireAccess } from "@/lib/access";
import { pageAccess } from "@/lib/dashboard-data";
import { supabaseServer } from "@/lib/supabase/server";
import { AccessDenied } from "@/components/compliance/app-shell";
import { createDocument } from "../actions";
export default async function NewDocument({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const a = await requireAccess();
  if (
    !["super_admin", "admin"].includes(a.role) ||
    !(await pageAccess()).documents
  )
    return <AccessDenied />;
  const p = await searchParams,
    { data, error } = await (
      await supabaseServer()
    )
      .from("document_categories")
      .select("id,label")
      .order("sort_order");
  if (error) throw new Error("Document categories unavailable");
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Add document</h1>
          <p>Define a document requirement and then configure its rules.</p>
        </div>
      </div>
      {p.error && (
        <p role="alert">
          The document could not be created. Check its name and category;
          duplicate names are not allowed.
        </p>
      )}
      <section className="data-panel">
        <form action={createDocument} className="admin-form">
          <label>
            Document name
            <input name="name" required maxLength={250} />
          </label>
          <label>
            Document category
            <select name="category" required>
              {data.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
          <label>
            Employee input
            <select name="input">
              <option value="">Needs classification</option>
              <option value="sign">Sign</option>
              <option value="submit">Submit</option>
            </select>
          </label>
          <p className="full-field">
            New requirements start in Needs review for existing employees and
            are included in compliance until excluded or marked N/A for an
            employee.
          </p>
          <div>
            <button className="small-action">Create document</button>{" "}
            <Link href="/workspace/documents">Cancel</Link>
          </div>
        </form>
      </section>
    </>
  );
}
