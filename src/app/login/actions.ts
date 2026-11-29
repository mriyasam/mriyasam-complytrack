"use server";
import { redirect } from "next/navigation";
import { authConfigured, supabaseServer } from "@/lib/supabase/server";
import { currentAccess } from "@/lib/access";
import { isEligibleIdentity } from "@/lib/auth-policy";
export async function signIn(form: FormData) {
  const provider = form.get("provider");
  if (provider !== "email" && provider !== "google")
    redirect("/login?error=access");
  if (
    !authConfigured() ||
    !process.env.APP_ORIGIN ||
    (provider === "google" && process.env.GOOGLE_LOGIN_ENABLED !== "true")
  )
    redirect("/login?error=signin");
  const client = await supabaseServer();
  if (provider === "email") {
    const email = String(form.get("email") ?? "").trim().toLowerCase();
    const password = form.get("password");
    if (!isEligibleIdentity(email, "email") || typeof password !== "string" || !password || password.length > 4096)
      redirect("/login?error=credentials");
    const { error } = await client.auth.signInWithPassword({ email, password });
    if (error) redirect("/login?error=credentials");
    if (!(await currentAccess())) {
      await client.auth.signOut({ scope: "local" });
      redirect("/login?error=access");
    }
    redirect("/workspace");
  }
  const { data, error } = await client.auth.signInWithOAuth({
    provider,
    options: {
      redirectTo: new URL("/auth/callback", process.env.APP_ORIGIN).href,
      queryParams: { prompt: "select_account" },
    },
  });
  if (error || !data.url) redirect("/login?error=signin");
  redirect(data.url);
}
