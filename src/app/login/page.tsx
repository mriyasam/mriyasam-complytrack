import Image from "next/image";
import { signIn } from "./actions";
const messages: Record<string, string> = {
  access:
    "Access is restricted to approved accounts. Contact your administrator if you need access.",
  signin: "We could not complete sign-in. Please try again.",
  credentials: "Unable to sign in. Check your email and password, or contact your administrator.",
};
export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; updated?: string }>;
}) {
  const { error, updated } = await searchParams;
  return (
    <div className="login-shell">
      <header className="login-header">
        <Image src="/complytrack-logo.svg" alt="ComplyTrack logo" width={42} height={42} unoptimized priority />
        <strong>ComplyTrack</strong>
      </header>
      <main className="login-main">
        <section className="login-card" aria-labelledby="login-title">
          <div className="eyebrow">ComplyTrack</div>
          <h1 id="login-title">Welcome back</h1>
          <p className="muted">Sign in to your compliance portal.</p>
          {updated && <p role="status">Password saved. Sign in with your email and new password.</p>}
          {error && error !== "setup" && (
            <p className="login-alert" role="alert">
              {messages[error] ?? messages.signin}
            </p>
          )}
          <form action={signIn} className="password-login">
            <label htmlFor="email">Email</label>
            <input id="email" name="email" type="email" autoComplete="username" required maxLength={254} />
            <label htmlFor="password">Password</label>
            <input id="password" name="password" type="password" autoComplete="current-password" required maxLength={4096} />
            <button
              className="login-button primary"
              name="provider"
              value="email"
            >
              Sign in
            </button>
          </form>
          <div className="login-divider">or</div>
          <form action={signIn}>
            <button className="login-button" name="provider" value="google">
              Continue with Google
            </button>
          </form>
          <p className="login-hint">
            For the designated super administrator only.
          </p>
        </section>
      </main>
      <footer className="login-footer">
        © 2026 ComplyTrack{" "}
        <span>ComplyTrack v0.4.1</span>
      </footer>
    </div>
  );
}
