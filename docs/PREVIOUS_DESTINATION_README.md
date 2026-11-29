# BCS ComplyTrack

Bridgeway Connection Services Ltd. employee compliance web application.

## Status
Development bootstrap. Approved UI reference: **BCS ComplyTrack v1.5 prototype**.
Use **synthetic data only** until organizational approval. This repository must remain **private**.

## Selected stack
- Next.js App Router + TypeScript
- React, Tailwind CSS, shadcn/ui and TanStack Table
- Supabase PostgreSQL and Supabase Auth
- Netlify Free for the proof of concept
- GitHub for source control and reviewed deployments

## Application sign-in policy
- `bridgewayconnections.ca`: Microsoft Entra ID (organization tenant only, provisioned and role-authorized users).
- `mriyas.com`: Google authentication (verified email and explicit authorization).
- All other email domains: deny access.
- Infrastructure consoles are accessible only to the designated developer, not application users.

Identity provider sign-in is not permission to access data. All exposed database tables require appropriately scoped Row Level Security policies. Never use untrusted user metadata for roles. No service keys in client bundles.

## Engineering conventions
- Match the v1.5 UI reference; keep pages compact yet readable.
- Preserve existing business rules and report definitions from the Web App technical reference.
- Version SQL migrations, schema changes, and business-rule tests.
- Separate development and production environments. Never include real employee data in fixtures or repository history.
- Use pull requests/automated checks before production releases.
- Record confirmed design and implementation decisions in the project's Google Docs reference and revision history.

## Initial setup still required
- Obtain the actual v1.5 UI prototype source or full exported screens for accurate implementation.
- Connect a Netlify site to this private repository.
- Confirm Supabase organization for the dedicated development project.
- Configure Entra tenant/provider and Google OAuth settings after administrative approvals.

No deployment, identity integration, database project, or production use is asserted by this README.
