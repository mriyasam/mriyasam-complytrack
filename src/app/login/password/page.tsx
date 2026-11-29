import { redirect } from "next/navigation";
import { authConfigured, supabaseServer } from "@/lib/supabase/server";
import { savePassword } from "./actions";
import { isEligibleIdentity } from "@/lib/auth-policy";
export default async function Password({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (!authConfigured()) redirect("/login?error=setup");
  const client = await supabaseServer();
  const { data: { user }, error: authError } = await client.auth.getUser();
  if (authError || !user?.email_confirmed_at || !user.email || !isEligibleIdentity(user.email, "email")) redirect("/login/reset");
  const { error } = await searchParams;
  return <main className="login-main"><section className="login-card"><h1>Choose your password</h1>
    <p>Use 12–128 characters.</p>
    {error && <p role="alert">{error === "validation" ? "Passwords must match and use 12–128 characters." : "Unable to save. Try a different password or request a new reset link."}</p>}
    <form action={savePassword} className="password-login">
      <label htmlFor="password">New password</label><input id="password" name="password" type="password" autoComplete="new-password" required minLength={12} maxLength={128} />
      <label htmlFor="confirm">Confirm password</label><input id="confirm" name="confirm" type="password" autoComplete="new-password" required minLength={12} maxLength={128} />
      <button className="login-button primary">Save password</button>
    </form></section></main>;
}
