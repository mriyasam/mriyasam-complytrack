import Link from "next/link";
import { requestReset } from "./actions";
export default async function Reset({ searchParams }: { searchParams: Promise<{ sent?: string }> }) {
  const { sent } = await searchParams;
  return <main className="login-main"><section className="login-card">
    <h1>Set or reset password</h1>
    <p>Enter your approved account email. Open the email link in this browser.</p>
    {sent ? <p role="status">If your account is eligible, a password reset email will arrive shortly. Check your spam folder too.</p> :
      <form action={requestReset} className="password-login">
        <label htmlFor="email">Email</label><input id="email" name="email" type="email" required autoComplete="email" maxLength={254} />
        <button className="login-button primary">Send password reset link</button>
      </form>}
    <p><Link href="/login">Back to sign in</Link></p>
  </section></main>;
}
