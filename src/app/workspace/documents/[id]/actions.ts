"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAccess } from "@/lib/access";
import { pageAccess } from "@/lib/dashboard-data";
import { supabaseServer } from "@/lib/supabase/server";
export async function saveDocumentSettings(f: FormData) {
  const a = await requireAccess(),
    id = String(f.get("id") ?? "");
  if (
    !["super_admin", "admin"].includes(a.role) ||
    !(await pageAccess()).documents ||
    !/^[a-f0-9-]{36}$/i.test(id)
  )
    redirect("/workspace/documents");
  const db = await supabaseServer(),
    d = await db
      .from("document_definitions")
      .select("code")
      .eq("id", id)
      .single();
  if (d.error) redirect("/workspace/documents");
  const input = String(f.get("input") ?? "");
  if (!["", "sign", "submit"].includes(input))
    redirect(`/workspace/documents/${id}?error=invalid`);
  const result = await db
    .from("document_definitions")
    .update({
      counts_toward_compliance:
        d.data.code === "continuing_education"
          ? false
          : f.get("included") === "on",
      input_kind: input || null,
    })
    .eq("id", id);
  if (result.error) redirect(`/workspace/documents/${id}?error=save`);
  revalidatePath("/workspace", "layout");
  revalidatePath("/admin/templates");
  redirect(`/workspace/documents/${id}?saved=1`);
}

export async function saveRuleDraft(f: FormData) {
  const a = await requireAccess(),
    id = String(f.get("id") ?? "");
  if (
    !["super_admin", "admin"].includes(a.role) ||
    !(await pageAccess()).documents ||
    !/^[a-f0-9-]{36}$/i.test(id)
  )
    redirect("/workspace/documents");
  const v = (k: string) => String(f.get(k) ?? "").trim(),
    initial = v("initial_due_mode"),
    renewal = v("renewal_mode");
  const warning = (kind: string) => {
    const unit = v(kind + "_warning_unit"),
      offset = ["days", "weeks", "months", "years"].includes(unit);
    return {
      [kind + "_warning_mode"]: offset ? "offset" : unit,
      [kind + "_warning_quantity"]: offset
        ? v(kind + "_warning_quantity")
        : null,
      [kind + "_warning_unit"]: offset ? unit : null,
    };
  };
  const values = {
    initial_due_mode: initial,
    initial_quantity:
      initial === "offset_from_start" ? v("initial_quantity") : null,
    initial_unit: initial === "offset_from_start" ? v("initial_unit") : null,
    renewal_mode: renewal,
    renewal_quantity: renewal === "interval" ? v("renewal_quantity") : null,
    renewal_unit: renewal === "interval" ? v("renewal_unit") : null,
    ...warning("initial"),
    ...warning("renewal"),
    calendar_basis: v("calendar_basis"),
    effective_from: v("effective_from") || null,
  };
  const { error } = await (
    await supabaseServer()
  ).rpc("save_document_rule_draft", { p_document: id, p_values: values });
  if (error) redirect(`/workspace/documents/${id}?error=rule`);
  revalidatePath("/workspace/documents");
  redirect(`/workspace/documents/${id}?saved=rule`);
}
