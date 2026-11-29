"use server";
import { redirect } from "next/navigation";
import { authConfigured, supabaseServer } from "@/lib/supabase/server";
import { isEligibleIdentity } from "@/lib/auth-policy";
export async function requestReset(form: FormData) {
  if (!authConfigured() || !process.env.APP_ORIGIN) redirect("/login?error=setup");
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (isEligibleIdentity(email, "email")) {
    const client = await supabaseServer();
    await client.auth.resetPasswordForEmail(email, {
      redirectTo: new URL("/auth/recovery", process.env.APP_ORIGIN).href,
    });
  }
  // Identical response prevents account enumeration. Provider rate limits apply.
  redirect("/login/reset?sent=1");
}
