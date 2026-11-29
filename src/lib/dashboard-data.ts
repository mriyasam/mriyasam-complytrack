import "server-only";
import { cache } from "react";
import { requireAccess } from "./access";
import { supabaseServer } from "./supabase/server";
import { OverviewSchema, RowPageSchema, type Filters } from "./dashboard-model";
export const pageAccess = cache(async () => {
  await requireAccess();
  const client = await supabaseServer();
  const { data, error } = await client.rpc("get_page_access");
  if (error || !data || typeof data !== "object" || Array.isArray(data))
    throw new Error("Page permissions are unavailable");
  return data as Record<string, boolean>;
});
export const filterOptions = cache(async () => {
  const client = await supabaseServer();
  const results = await Promise.all([
    client.from("hire_categories").select("code,label").order("label"),
    client
      .from("cohorts")
      .select("code,label")
      .eq("active", true)
      .order("label"),
    client.from("document_categories").select("code,label").order("sort_order"),
    client
      .from("employees")
      .select("id,first_name,last_name,employee_code,employment_status")
      .order("last_name")
      .limit(1000),
  ]);
  if (results.some((r) => r.error))
    throw new Error("Filter options are unavailable");
  return {
    hires: results[0].data ?? [],
    cohorts: results[1].data ?? [],
    categories: results[2].data ?? [],
    employees: results[3].data ?? [],
  };
});
export async function dashboardData(f: Filters) {
  const client = await supabaseServer();
  const { data, error } = await client.rpc("get_dashboard_snapshot", {
    p_status: f.status,
    p_hire_code: f.hire || undefined,
    p_cohort_code: f.cohort || undefined,
    p_risk_days: f.risk,
    p_band: f.band,
    p_search: f.q,
  });
  if (error) throw new Error("Dashboard data is unavailable");
  return OverviewSchema.parse(data);
}
export async function complianceRows(
  f: Filters,
  kind: "employees" | "follow_up" | "renewals" = "employees",
) {
  const client = await supabaseServer();
  const { data, error } = await client.rpc("list_compliance_rows", {
    p_kind: kind,
    p_status: f.status,
    p_hire_code: f.hire || undefined,
    p_cohort_code: f.cohort || undefined,
    p_band: f.band,
    p_search: f.q,
    p_item_state: f.state,
    p_category: f.category || undefined,
    p_risk_days: f.risk,
    p_page: f.page,
    p_page_size: f.size,
    p_sort: f.sort,
    p_desc: f.desc,
  });
  if (error) throw new Error("The requested list is unavailable");
  return RowPageSchema.parse(data);
}
