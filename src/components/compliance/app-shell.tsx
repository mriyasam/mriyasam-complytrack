import Link from "next/link";
import { MenuController } from "./menu-controller";
import Image from "next/image";
import { UserRound, LogOut, ChevronDown } from "lucide-react";
import { signOut } from "@/app/auth/signout/actions";
import { Navigation } from "./navigation";
export function AppShell({
  email,
  role,
  access,
  children,
  firstName,
  provider,
}: {
  email: string;
  role: string;
  access: Record<string, boolean>;
  children: React.ReactNode;
  firstName: string;
  provider: string;
}) {
  return (
    <div className="portal">
      <MenuController />
      <header className="portal-header">
        <Link
          href="/workspace"
          className="portal-brand"
          aria-label="ComplyTrack dashboard"
        >
          <span className="portal-logo">
            <Image
              src="/complytrack-logo.svg"
              alt="ComplyTrack logo"
              width={64}
              height={64}
              unoptimized
              priority
            />
          </span>
          <strong>ComplyTrack</strong>
        </Link>
        <Navigation access={access} />
        <div className="portal-account">
          <span className="portal-welcome">Welcome, {firstName}!</span>
          <details name="portal-menu">
            <summary aria-label="My account">
              <UserRound size={24} />
              <span>My account</span>
              <ChevronDown size={12} />
            </summary>
            <div className="account-popover">
              <strong>{email}</strong>
              <span>{role.replaceAll("_", " ")}</span>
              <Link href="/workspace/profile">My profile</Link>
              <a
                href={
                  provider === "google"
                    ? "https://myaccount.google.com/security"
                    : "/login/password"
                }
                target="_blank"
                rel="noopener noreferrer"
              >
                Reset password ↗
              </a>
              <span>Manage your password securely.</span>
            </div>
          </details>
          <form action={signOut}>
            <button className="signout" aria-label="Sign out" title="Sign out">
              <LogOut size={24} />
            </button>
          </form>
        </div>
      </header>
      <div className="preview-label">
        Development workspace · Workbook records · Rules pending approval
      </div>
      <main className="portal-main">{children}</main>
      <footer className="portal-footer">
        <span>© 2026 ComplyTrack</span>
        <span className="portal-version">ComplyTrack v0.4.1</span>
      </footer>
    </div>
  );
}
export function AccessDenied() {
  return (
    <section className="data-panel">
      <h1>Access isn’t enabled for this screen</h1>
      <p>Ask your super administrator to review your page access.</p>
      <Link href="/workspace">Return to Dashboard</Link>
    </section>
  );
}
