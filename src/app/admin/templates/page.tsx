import { pageAccess } from "@/lib/dashboard-data";
import { requireAccess } from "@/lib/access";
import { supabaseServer } from "@/lib/supabase/server";
import { AccessDenied } from "@/components/compliance/app-shell";
import { saveTemplate } from "../actions";
export default async function Templates({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string; error?: string; saved?: string }>;
}) {
  if (!(await pageAccess()).templates) return <AccessDenied />;
  const a = await requireAccess(),
    p = await searchParams,
    db = await supabaseServer();
  const [templates, documents, versions] = await Promise.all([
    db
      .from("document_templates")
      .select(
        "id,label,active,document_definitions(display_name,input_kind,document_categories(label))",
      )
      .order("label"),
    db
      .from("document_definitions")
      .select("id,display_name")
      .eq("active", true)
      .order("display_name"),
    db
      .from("template_versions")
      .select("template_id,version,body_text")
      .order("version", { ascending: false }),
  ]);
  if (templates.error || documents.error || versions.error)
    throw new Error("Template data unavailable");
  const edit = templates.data.find((t) => t.id === p.edit),
    current = versions.data.find((v) => v.template_id === edit?.id),
    canEdit = ["super_admin", "admin"].includes(a.role);
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Template management</h1>
          <p>Create and edit document templates.</p>
        </div>
      </div>
      {p.error && (
        <p role="alert">
          The template could not be saved. Check the fields and try again.
        </p>
      )}
      {p.saved && <p role="status">Template saved as a new version.</p>}
      <section className="data-panel">
        <h2>Templates</h2>
        <div className="table-scroll">
          <table className="catalog-table">
            <thead>
              <tr>
                <th>Template</th>
                <th>Category</th>
                <th>Input</th>
                <th>Version</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {templates.data.map((t) => (
                <tr key={t.id}>
                  <td>{t.label}</td>
                  <td>{t.document_definitions?.document_categories?.label}</td>
                  <td>
                    {t.document_definitions?.input_kind ?? "Needs review"}
                  </td>
                  <td>
                    {versions.data.find((v) => v.template_id === t.id)
                      ?.version ?? "—"}
                  </td>
                  <td>
                    {canEdit && (
                      <a className="text-link" href={"?edit=" + t.id}>
                        Edit
                      </a>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!templates.data.length && (
          <p className="empty-message">
            No templates yet. Add the first template below.
          </p>
        )}
      </section>
      {canEdit && (
        <section className="data-panel admin-editor">
          <h2>{edit ? "Edit template" : "Add template"}</h2>
          <form action={saveTemplate} className="admin-form">
            <input type="hidden" name="id" value={edit?.id ?? ""} />
            <label>
              Template name
              <input
                name="label"
                required
                maxLength={250}
                defaultValue={edit?.label}
              />
            </label>
            <label>
              Document
              <select
                name="document"
                required
                defaultValue={
                  edit?.document_definitions
                    ? documents.data.find(
                        (d) =>
                          d.display_name ===
                          edit.document_definitions?.display_name,
                      )?.id
                    : undefined
                }
              >
                {documents.data.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.display_name}
                  </option>
                ))}
              </select>
            </label>
            <label className="full-field">
              Template text
              <textarea
                name="body"
                rows={8}
                maxLength={100000}
                defaultValue={current?.body_text ?? ""}
              />
            </label>
            <p>Saving creates a new version and retains previous versions.</p>
            <div>
              <button className="small-action" type="submit">
                Save template
              </button>{" "}
              <a href="/admin/templates">Cancel</a>
            </div>
          </form>
        </section>
      )}
    </>
  );
}
