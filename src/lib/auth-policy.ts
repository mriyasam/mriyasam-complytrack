export const BCS_TENANT_ID = "6fc14e02-a90a-45d5-9d29-00c87b36f94a";
export const DEMO_EMAIL = "demo_user@mriyas.com";
export const SUPERADMIN_EMAIL = "m@mriyas.com";
export const BCS_SUPERADMIN_EMAIL = "mohamed@bridgewayconnections.ca";
export type IdentityProvider = "email" | "google";
export type AppRole = "super_admin" | "admin" | "manager" | "staff" | "viewer";
export const ROLES: AppRole[] = [
  "super_admin",
  "admin",
  "manager",
  "staff",
  "viewer",
];
export function isEligibleIdentity(email: string, provider: string): boolean {
  const normalized = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+$/.test(normalized)) return false;
  return provider === "email"
    ? normalized.endsWith("@bridgewayconnections.ca") || normalized === SUPERADMIN_EMAIL || normalized === DEMO_EMAIL
    : provider === "google" && normalized === SUPERADMIN_EMAIL;
}
/** Input must come from auth.getUser()/getClaims(), never browser or user_metadata. */
export function verifiedIdentity(
  user: {
    email?: string;
    email_confirmed_at?: string;
    app_metadata: { provider?: string };
    identities?: {
      provider: string;
      identity_data?: Record<string, unknown>;
    }[];
  },
  claims: { sub?: string; amr?: ({ method: string } | string)[] },
  userId: string,
) {
  const passwordSignIn = claims.amr?.some((a) => typeof a === "object" && a.method === "password");
  const provider = passwordSignIn ? "email" : user.app_metadata.provider;
  if (
    claims.sub !== userId ||
    (!passwordSignIn && !claims.amr?.some((a) => typeof a === "object" && a.method === "oauth")) ||
    !user.email ||
    !user.email_confirmed_at ||
    !provider ||
    !isEligibleIdentity(user.email, provider)
  )
    return null;
  const email = user.email.toLowerCase();
  // Confirmed email, signed password AMR and active provisioned membership are
  // required. A previously linked OAuth identity need not be the primary one.
  if (provider === "email") return { email, provider: "email" as const };
  const identity = user.identities?.find((i) => i.provider === provider);
  const data = identity?.identity_data;
  if (
    !data ||
    data.email_verified !== true ||
    String(data.email).toLowerCase() !== email
  )
    return null;
  if (
    provider === "azure" &&
    data.iss !== `https://login.microsoftonline.com/${BCS_TENANT_ID}/v2.0`
  )
    return null;
  if (
    provider === "google" &&
    !["https://accounts.google.com", "accounts.google.com"].includes(
      String(data.iss),
    )
  )
    return null;
  return { email, provider: provider as IdentityProvider };
}
export function canProvision(actor: string, email: string, role: AppRole) {
  if (email.trim().toLowerCase() === DEMO_EMAIL) return actor === "super_admin" && role === "admin";
  if (actor === "admin")
    return (
      ROLES.includes(role) &&
      role !== "super_admin" &&
      isEligibleIdentity(email, "email") && email.trim().toLowerCase() !== SUPERADMIN_EMAIL &&
      email.trim().toLowerCase() !== BCS_SUPERADMIN_EMAIL
    );
  return (
    actor === "super_admin" &&
    ROLES.includes(role) &&
    (email.toLowerCase() === SUPERADMIN_EMAIL
      ? role === "super_admin"
      : isEligibleIdentity(email, "email") &&
        (role !== "super_admin" ||
          email.trim().toLowerCase() === BCS_SUPERADMIN_EMAIL))
  );
}
