import { Suspense } from "react";
import { requireAccess } from "@/lib/access";
import { pageAccess } from "@/lib/dashboard-data";
import { AppShell } from "@/components/compliance/app-shell";
export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const account = await requireAccess();
  const access = await pageAccess();
  return (
    <AppShell
      email={account.email}
      role={account.role}
      access={access}
      firstName={account.firstName}
      provider={account.provider}
    >
      <Suspense fallback={<p role="status">Loading…</p>}>{children}</Suspense>
    </AppShell>
  );
}
