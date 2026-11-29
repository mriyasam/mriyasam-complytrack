"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAccess } from "@/lib/access";
import { pageAccess } from "@/lib/dashboard-data";
import { supabaseServer } from "@/lib/supabase/server";
export async function createDocument(f: FormData) {
  const a = await requireAccess();
  if (
    !["super_admin", "admin"].includes(a.role) ||
    !(await pageAccess()).documents
  )
    redirect("/workspace/documents");
  const input = String(f.get("input") ?? "");
  if (!["", "sign", "submit"].includes(input))
    redirect("/workspace/documents/new?error=invalid");
  const { data, error } = await (
    await supabaseServer()
  ).rpc("create_document_definition", {
    p_name: String(f.get("name") ?? "").trim(),
    p_category: String(f.get("category") ?? ""),
    p_input: input || undefined,
  });
  if (error || !data) redirect("/workspace/documents/new?error=save");
  revalidatePath("/workspace", "layout");
  redirect("/workspace/documents/" + data);
}
