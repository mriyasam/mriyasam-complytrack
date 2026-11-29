import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { authConfigured, supabaseServer } from "./supabase/server";
import { verifiedIdentity } from "./auth-policy";
export const currentAccess = cache(async function currentAccess() {
  if (!authConfigured()) return null;
  const client = await supabaseServer();
  const {
    data: { user },
    error,
  } = await client.auth.getUser();
  if (error || !user) return null;
  const { data, error: claimError } = await client.auth.getClaims();
  if (claimError || !data || !verifiedIdentity(user, data.claims, user.id))
    return null;
  const { data: membership, error: accessError } = await client
    .rpc("current_app_access")
    .maybeSingle();
  if (accessError || !membership) return null;
  // Provider profile text is for display only; authorization uses the verified gate above.
  const profile = user.user_metadata ?? {};
  const displayName = String(
    profile.given_name ||
      profile.first_name ||
      profile.full_name ||
      profile.name ||
      membership.email.split("@")[0].split(/[._-]/)[0],
  ).trim();
  const firstName = displayName.split(/\s+/)[0].slice(0, 80);
  return {
    ...membership,
    userId: user.id,
    firstName,
    displayName,
    provider: verifiedIdentity(user, data.claims, user.id)!.provider,
  };
});
export async function requireAccess(superadmin = false) {
  const access = await currentAccess();
  if (!access || (superadmin && access.role !== "super_admin"))
    redirect("/login?error=access");
  return access;
}
