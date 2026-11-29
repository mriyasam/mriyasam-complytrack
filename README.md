# ComplyTrack

Private demo employee-document compliance app. Canonical source: `mriyasam/mriyasam-complytrack`.

Stack: Next.js App Router, React, TypeScript, Supabase PostgreSQL/Auth. Run `npm ci`, `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, and `npm run test:e2e`.

Google sign-in is restricted to `m@mriyas.com` as Super Admin. The demo account uses email/password as Admin. Never commit passwords, OAuth secrets or service keys.

The owner confirmed the existing 285 records are demo data. Source was imported from `mriyasam-bcs/bcs-complytrack`; original commit and PR history remains there. See `docs/SOURCE_MIGRATION.md`.
