import { requireAccess } from "@/lib/access";
import { pageAccess } from "@/lib/dashboard-data";
import { supabaseServer } from "@/lib/supabase/server";
import { parseFilters } from "@/lib/dashboard-model";
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  await requireAccess();
  const access = await pageAccess();
  if (!access.employees && !access.reports)
    return Response.json({ error: "Access denied" }, { status: 403 });
  const { id } = await params;
  if (!/^[a-f0-9-]{36}$/i.test(id))
    return Response.json({ error: "Not found" }, { status: 404 });
  const f = parseFilters(Object.fromEntries(new URL(request.url).searchParams)),
    db = await supabaseServer();
  const e = await db
    .from("employees")
    .select("id,is_synthetic")
    .eq("id", id)
    .maybeSingle();
  if (e.error)
    return Response.json({ error: "Documents unavailable" }, { status: 503 });
  if (!e.data) return Response.json({ error: "Not found" }, { status: 404 });
  const query = e.data.is_synthetic
    ? db
        .from("employee_obligation_status")
        .select(
          "id,document_name,category_name,category_code,required_input,status_code,current_due_on,received_on,rule_status",
          { count: "exact" },
        )
        .eq("employee_id", id)
        .eq("is_current", true)
    : db
        .from("workbook_item_status")
        .select(
          "id,document_name,category_name,category_code,required_input,status_code,current_due_on,received_on,rule_status",
          { count: "exact" },
        )
        .eq("employee_id", id);
  if (f.category) query.eq("category_code", f.category);
  if (f.state !== "all") query.eq("status_code", f.state);
  const input = new URL(request.url).searchParams.get("input");
  if (input === "sign" || input === "submit") query.eq("required_input", input);
  const result = await query
    .order(f.sort === "current_due_on" ? "current_due_on" : "document_name", {
      ascending: !f.desc,
      nullsFirst: false,
    })
    .order("id")
    .range(f.page * f.size, (f.page + 1) * f.size - 1);
  const categories = await db
    .from("document_categories")
    .select("code,label")
    .order("sort_order");
  if (result.error || categories.error)
    return Response.json({ error: "Documents unavailable" }, { status: 503 });
  return Response.json(
    {
      items: result.data,
      total: result.count ?? 0,
      page: f.page,
      page_size: f.size,
      categories: categories.data,
    },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
