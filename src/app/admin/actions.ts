"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAccess } from "@/lib/access";
import { pageAccess } from "@/lib/dashboard-data";
import { supabaseServer } from "@/lib/supabase/server";
const text = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
async function editor(page: string) {
  const a = await requireAccess();
  if (!(await pageAccess())[page] || !["super_admin", "admin"].includes(a.role))
    redirect(`/admin/${page}?error=denied`);
  return a;
}
export async function saveTemplate(f: FormData) {
  await editor("templates");
  const { error } = await (
    await supabaseServer()
  ).rpc("save_document_template", {
    p_document: text(f, "document"),
    p_label: text(f, "label"),
    p_body: text(f, "body"),
    p_template: text(f, "id") || undefined,
  });
  if (error) redirect("/admin/templates?error=save");
  revalidatePath("/admin/templates");
  redirect("/admin/templates?saved=1");
}
export async function saveCohort(f: FormData) {
  await editor("cohorts");
  const label = text(f, "label"),
    code = text(f, "code").toLowerCase();
  if (!label || label.length > 150 || !/^[a-z0-9_]{1,80}$/.test(code))
    redirect("/admin/cohorts?error=invalid");
  const { error } = await (
    await supabaseServer()
  )
    .from("cohorts")
    .insert({ label, code, description: text(f, "description") || null });
  if (error) redirect("/admin/cohorts?error=save");
  revalidatePath("/admin/cohorts");
  redirect("/admin/cohorts?saved=1");
}
export async function addCohortMember(f: FormData) {
  await editor("cohorts");
  const cohort = text(f, "cohort"),
    employee = text(f, "employee");
  const { error } = await (
    await supabaseServer()
  )
    .from("cohort_memberships")
    .insert({ cohort_id: cohort, employee_id: employee });
  if (error) redirect("/admin/cohorts?error=member");
  revalidatePath("/admin/cohorts");
  revalidatePath("/workspace");
  redirect("/admin/cohorts?cohort=" + encodeURIComponent(cohort));
}
export async function removeCohortMember(f: FormData) {
  await editor("cohorts");
  const cohort = text(f, "cohort"),
    employee = text(f, "employee");
  // Close membership history instead of deleting it.
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Edmonton",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  const { error } = await (
    await supabaseServer()
  )
    .from("cohort_memberships")
    .update({ left_on: today })
    .eq("cohort_id", cohort)
    .eq("employee_id", employee)
    .is("left_on", null);
  if (error) redirect("/admin/cohorts?error=member");
  revalidatePath("/admin/cohorts");
  revalidatePath("/workspace");
  redirect("/admin/cohorts?cohort=" + encodeURIComponent(cohort));
}
export async function saveReminders(f: FormData) {
  const a = await requireAccess();
  if (!(await pageAccess()).reminders) redirect("/workspace");
  const due = text(f, "due"),
    lookahead = text(f, "lookahead"),
    weekday = Number(text(f, "weekday")),
    time = text(f, "time");
  if (
    !["off", "individual", "daily"].includes(due) ||
    !["2_weeks", "1_month", "2_months", "3_months"].includes(lookahead) ||
    !Number.isInteger(weekday) ||
    weekday < 0 ||
    weekday > 6 ||
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)
  )
    redirect("/admin/reminders?error=invalid");
  const { error } = await (
    await supabaseServer()
  )
    .from("reminder_preferences")
    .upsert(
      {
        user_id: a.userId,
        due_delivery: due,
        browser_enabled: f.get("browser") === "on",
        digest_enabled: f.get("digest") === "on",
        digest_weekday: weekday,
        digest_local_time: time,
        digest_lookahead: lookahead,
        include_overdue: f.get("overdue") === "on",
      },
      { onConflict: "user_id" },
    );
  if (error) redirect("/admin/reminders?error=save");
  revalidatePath("/admin/reminders");
  redirect("/admin/reminders?saved=1");
}
