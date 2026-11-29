"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAccess } from "@/lib/access";
import { pageAccess } from "@/lib/dashboard-data";
import { supabaseServer } from "@/lib/supabase/server";
export async function saveEmployee(f: FormData) {
  const a = await requireAccess();
  const id = String(f.get("id") ?? "");
  if (
    !/^[a-f0-9-]{36}$/i.test(id) ||
    !(await pageAccess()).employees ||
    !["super_admin", "admin", "manager"].includes(a.role)
  )
    redirect("/workspace/employees");
  const val = (k: string) => String(f.get(k) ?? "").trim();
  const { error } = await (
    await supabaseServer()
  ).rpc("update_employee_profile", {
    p_id: id,
    p_first: val("first"),
    p_last: val("last").toUpperCase(),
    p_job: val("job"),
    p_start: val("start") || (null as unknown as string),
    p_credential_id: val("credential") || undefined,
    p_degree: val("degree"),
    p_school: val("school"),
  });
  if (error) redirect(`/workspace/employees/${id}/edit?error=save`);
  revalidatePath("/workspace");
  revalidatePath("/workspace/employees");
  revalidatePath(`/workspace/employees/${id}`);
  redirect(`/workspace/employees/${id}?saved=1`);
}
