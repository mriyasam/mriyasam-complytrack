import Link from "next/link";
import { requireAccess } from "@/lib/access";
import { pageAccess } from "@/lib/dashboard-data";
import { supabaseServer } from "@/lib/supabase/server";
import { AccessDenied } from "@/components/compliance/app-shell";
import { DataGrid, type GridColumn } from "@/components/compliance/data-grid";
import { parseFilters, type SearchParams } from "@/lib/dashboard-model";
const columns: GridColumn[] = [
  { key: "document_name", label: "Document", type: "document" },
  { key: "category_name", label: "Document type" },
  { key: "input_kind", label: "Input", type: "status" },
  { key: "inclusion_label", label: "Compliance calculation", sortable: false },
  { key: "rule_versions", label: "Rule versions", sortable: false },
];
export default async function Documents({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const access = await pageAccess();
  if (!access.documents) return <AccessDenied />;
  const a = await requireAccess(),
    p = await searchParams,
    f = parseFilters(p),
    v = (k: string) => (typeof p[k] === "string" ? (p[k] as string) : ""),
    client = await supabaseServer();
  const [docs, categories] = await Promise.all([
    client
      .from("document_definitions")
      .select(
        "id,code,display_name,input_kind,active,counts_toward_compliance,document_categories(code,label),document_rule_versions(version,approval_status)",
      )
      .order("display_name"),
    client.from("document_categories").select("code,label").order("sort_order"),
  ]);
  if (docs.error || categories.error)
    throw new Error("Document catalog unavailable");
  const q = v("q").toLowerCase().trim(),
    category = v("category"),
    input = v("input"),
    active = v("active") || "active",
    sort = ["document_name", "category_name", "input_kind"].includes(v("sort"))
      ? v("sort")
      : "document_name";
  const rows = docs.data
    .filter(
      (d) =>
        (!q || d.display_name.toLowerCase().includes(q)) &&
        (!category || d.document_categories?.code === category) &&
        (!input || d.input_kind === input) &&
        (active === "all" || d.active === (active === "active")),
    )
    .map((d) => ({
      id: d.id,
      document_name: d.display_name,
      category_name: d.document_categories?.label ?? "—",
      input_kind: d.input_kind ?? "needs_review",
      inclusion_label: d.counts_toward_compliance ? "Included" : "Excluded",
      rule_versions: d.document_rule_versions
        .map((r) => `v${r.version} · ${r.approval_status}`)
        .join(", "),
    }))
    .sort(
      (a, b) =>
        String(a[sort as keyof typeof a]).localeCompare(
          String(b[sort as keyof typeof b]),
        ) * (f.desc ? -1 : 1),
    );
  const page = Math.min(
    f.page,
    Math.max(0, Math.ceil(rows.length / f.size) - 1),
  );
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Documents</h1>
          <p>Define document rules, templates and compliance requirements.</p>
        </div>
        <div className="user-filter-actions">
          {access.templates && (
            <Link className="report-link" href="/admin/templates">
              Templates
            </Link>
          )}
          {["super_admin", "admin"].includes(a.role) && (
            <Link className="small-action" href="/workspace/documents/new">
              Add document
            </Link>
          )}
        </div>
      </div>
      <form method="get" className="filter-panel">
        <label className="search-filter">
          Search documents
          <input
            type="search"
            name="q"
            defaultValue={v("q")}
            placeholder="Document name"
          />
        </label>
        <label>
          Document type
          <select name="category" defaultValue={category}>
            <option value="">All categories</option>
            {categories.data.map((c) => (
              <option key={c.code} value={c.code}>
                {c.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Employee input
          <select name="input" defaultValue={input}>
            <option value="">Sign or submit</option>
            <option value="sign">Sign</option>
            <option value="submit">Submit</option>
          </select>
        </label>
        <label>
          Rule status
          <select name="active" defaultValue={active}>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="all">All</option>
          </select>
        </label>
        <input type="hidden" name="size" value={f.size} />
        <input type="hidden" name="sort" value={sort} />
        <input type="hidden" name="desc" value={String(f.desc)} />
        <div className="filter-actions">
          <button className="small-action">Apply filters</button>
          <Link href="/workspace/documents">Reset filters</Link>
        </div>
      </form>
      <section className="data-panel">
        <h2>Document definitions</h2>
        <p className="panel-description">
          Select a document to edit rules, input classification and inclusion in
          the compliance calculation.
        </p>
        <DataGrid
          data={{
            items: rows.slice(page * f.size, (page + 1) * f.size),
            total: rows.length,
            page,
            page_size: f.size,
          }}
          filters={{ ...f, sort, page }}
          columns={columns}
          label="Document definitions"
        />
      </section>
    </>
  );
}
