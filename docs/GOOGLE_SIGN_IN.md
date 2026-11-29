# Google sign-in

Google login is restricted to `m@mriyas.com`, with Super Admin access. `demo_user@mriyas.com` retains email/password sign-in with Admin access. No additional Admin user is created.

Production settings: `GOOGLE_LOGIN_ENABLED=true`; `APP_ORIGIN=https://mriyasam-complytrack.netlify.app`. Supabase Google OAuth must allow `https://mriyasam-complytrack.netlify.app/auth/callback`. The Google client redirects to the existing Supabase Auth callback. Never commit client secrets.

The login page omits configuration-status text, password instructions, the reset-password link and account-provisioning help. Real setup failures still fail closed with a generic sign-in error; stale `error=setup` links show the clean login form. Password reset routes remain available by direct URL.
