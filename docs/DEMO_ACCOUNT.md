# Demo Admin account

Login identifier: `demo_user@mriyas.com`. No real mailbox is required. Use email/password sign-in; Google sign-in is unavailable for this identity. Role: Admin, never Super Admin. The existing 285 records are demo data, confirmed by the owner.

The password is provisioned outside GitHub and is never committed. Auth credentials are stored hashed in Supabase Auth. The checked-in migration grants only the exact demo address and preserves active-membership and live-session checks. The legacy grant provider value `azure` is a provisioning classification, not the selected sign-in provider.

Validation: SQL assertions verify Admin access, Users page access, rejection of Super Admin elevation and denial of Google OAuth. Unit tests verify the exact address and role boundaries. Account recovery requires an administrator because the login identifier has no mailbox.
