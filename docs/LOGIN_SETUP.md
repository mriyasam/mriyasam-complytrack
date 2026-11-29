# Demo login: email/password and Google

Email/password replaces Microsoft OAuth. No public registration or automatic membership is enabled. Access requires a confirmed, approved, active account and a valid server-side session. Existing roles, hidden backup superadmin, scopes and RLS remain in force. Company-domain accounts and the designated backup account can use password sign-in. Google remains restricted to the designated backup superadmin.

## Deployment prerequisites

1. Apply `20261120120000_password_and_google_login.sql` with this app release. Microsoft OAuth sessions will be rejected.
2. In Supabase Authentication, enable email/password. Keep Google configured. Set the production Site URL and allow `https://bcs-complytrack.netlify.app/auth/callback` and `https://bcs-complytrack.netlify.app/auth/recovery`. Recovery uses PKCE; open the email link in the browser that requested it.
3. Keep `APP_ORIGIN` and the existing publishable Supabase configuration. Set `GOOGLE_LOGIN_ENABLED=true`. Remove the obsolete `MICROSOFT_LOGIN_ENABLED` flag and disable Azure after release validation.
4. Existing OAuth-only users must use **Set or reset password**, then choose their own password. No shared password is committed. Reset requests give a generic response and use Supabase rate limits. Email delivery must be configured and verified by an authorized account holder.
5. Verify password sign-in, incorrect password denial, unapproved/disabled account denial, Google, recovery, sign-out and responsive layouts before calling the demo ready. Netlify team-login protection remains unchanged.

The grant provider column retains legacy azure/google provisioning classifications to preserve existing account constraints and provisioning functions; it no longer selects password sign-in. This migration creates no users or privileges.
