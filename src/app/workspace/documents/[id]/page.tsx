import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAccess } from "@/lib/access";
import { pageAccess } from "@/lib/dashboard-data";
import { supabaseServer } from "@/lib/supabase/server";
import { AccessDenied } from "@/components/compliance/app-shell";
import { saveDocumentSettings } from "./actions";
import { RuleEditor } from "./rule-editor";
export default async function DocumentDetail({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  if (!(await pageAccess()).documents) return <AccessDenied />;
  const a = await requireAccess(),
    { id } = await params,
    p = await searchParams;
  if (!/^[a-f0-9-]{36}$/i.test(id)) notFound();
  const db = await supabaseServer();
  const { data: d, error } = await db
    .from("document_definitions")
    .select(
      "id,code,display_name,input_kind,counts_toward_compliance,document_categories(label),document_rule_versions(version,approval_status,initial_quantity,initial_unit,calendar_basis,effective_from,initial_due_mode,initial_warning_mode,initial_warning_quantity,initial_warning_unit,renewal_mode,renewal_quantity,renewal_unit,renewal_warning_mode,renewal_warning_quantity,renewal_warning_unit)",
    )
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error("Document details unavailable");
  if (!d) notFound();
  const canEdit = ["super_admin", "admin"].includes(a.role),
    excluded = d.code === "continuing_education";
  return (
    <>
      <Link className="back-link" href="/workspace/documents">
        ← All documents
      </Link>
      <div className="page-heading">
        <div>
          <h1>{d.display_name}</h1>
          <p>
            {d.document_categories?.label} · {d.code}
          </p>
        </div>
      </div>
      {p.saved && (
        <p role="status">
          {p.saved === "rule"
            ? "Rule draft saved. Earlier versions are retained."
            : "Document settings saved. Compliance percentages recalculate from current records."}
        </p>
      )}
      {p.error && <p role="alert">Document settings could not be saved.</p>}
      <div className="employee-detail-layout">
        <section className="data-panel">
          <h2>Document details</h2>
          <form action={saveDocumentSettings} className="admin-form">
            <input type="hidden" name="id" value={d.id} />
            <label>
              Employee input
              <select
                name="input"
                defaultValue={d.input_kind ?? ""}
                disabled={!canEdit}
              >
                <option value="">Needs classification</option>
                <option value="sign">Sign</option>
                <option value="submit">Submit</option>
              </select>
            </label>
            <label className="check-label">
              <input
                name="included"
                type="checkbox"
                defaultChecked={d.counts_toward_compliance}
                disabled={!canEdit || excluded}
              />{" "}
              Include in compliance calculation
            </label>
            {excluded && (
              <p className="full-field">
                Continuing Education is excluded for now. This setting is
                locked.
              </p>
            )}
            <p className="full-field">
              N/A excludes this requirement only for that employee. Expired,
              unknown and Flag0 requirements stay in the denominator as
              incomplete. Turning off this setting excludes the document from
              percentages for every employee; follow-up records remain
              available.
            </p>
            {canEdit && (
              <button className="small-action">Save document settings</button>
            )}
          </form>
        </section>
        <section className="data-panel">
          <h2>Rule versions</h2>
          <p className="panel-description">
            Due dates and warnings are versioned independently of compliance
            inclusion.
          </p>
          {d.document_rule_versions.map((r) => (
            <div key={r.version}>
              <h3>
                Version {r.version} · {r.approval_status}
              </h3>
              <p>
                Initial due: {r.initial_due_mode.replaceAll("_", " ")}. Initial
                warning:{" "}
                {r.initial_warning_mode === "offset"
                  ? `${r.initial_warning_quantity} ${r.initial_warning_unit}`
                  : r.initial_warning_mode}
                .
              </p>
              <p>
                Renewal: {r.renewal_mode.replaceAll("_", " ")}. Renewal warning:{" "}
                {r.renewal_warning_mode === "offset"
                  ? `${r.renewal_warning_quantity} ${r.renewal_warning_unit}`
                  : r.renewal_warning_mode}
                .
              </p>
            </div>
          ))}
        </section>
      </div>
      {canEdit && (
        <RuleEditor
          id={d.id}
          rule={
            [...d.document_rule_versions].sort(
              (a, b) => b.version - a.version,
            )[0]
          }
        />
      )}
    </>
  );
}
