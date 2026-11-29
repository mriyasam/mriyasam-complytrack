"use server";
import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import { isEligibleIdentity } from "@/lib/auth-policy";
export async function savePassword(form: FormData) {
  const client = await supabaseServer();
  const { data: { user }, error } = await client.auth.getUser();
  if (error || !user?.email_confirmed_at || !user.email || !isEligibleIdentity(user.email, "email")) redirect("/login?error=access");
  const password = form.get("password");
  if (typeof password !== "string" || password.length < 12 || password.length > 128 || password !== form.get("confirm")) redirect("/login/password?error=validation");
  const { error: updateError } = await client.auth.updateUser({ password });
  if (updateError) redirect("/login/password?error=save");
  await client.auth.signOut({ scope: "local" });
  redirect("/login?updated=1");
}
