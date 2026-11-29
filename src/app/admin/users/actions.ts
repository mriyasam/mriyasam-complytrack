"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAccess } from "@/lib/access";
import {
  canProvision,
  SUPERADMIN_EMAIL,
  type AppRole,
} from "@/lib/auth-policy";
import { supabaseServer } from "@/lib/supabase/server";
export async function saveUser(form: FormData) {
  const actor = await requireAccess();
  if (!["super_admin", "admin"].includes(actor.role))
    redirect("/login?error=access");
  const email = String(form.get("email") ?? "")
    .trim()
    .toLowerCase();
  const role = String(form.get("role") ?? "") as AppRole;
  const active = form.get("active") === "on";
  if (
    !canProvision(actor.role, email, role) ||
    (email === SUPERADMIN_EMAIL && !active)
  )
    redirect("/admin/users?error=invalid");
  const { error } = await (
    await supabaseServer()
  ).rpc("provision_user_settings", {
    actor_id: actor.userId,
    target_email: email,
    target_role: role,
    target_active: active,
    pages: Object.fromEntries(
      [
        "dashboard",
        "employees",
        "documents",
        "reports",
        "users",
        "templates",
        "cohorts",
        "reminders",
      ].map((k) => [k, form.get("access_" + k) === "true"]),
    ),
    p_first: String(form.get("first") ?? "").trim(),
    p_last: String(form.get("last") ?? "").trim(),
  });
  if (error) redirect("/admin/users?error=save");
  revalidatePath("/admin/users");
  redirect("/admin/users?saved=1");
}
