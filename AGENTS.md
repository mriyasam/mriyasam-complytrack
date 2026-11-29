# Current ownership and authentication (supersedes older baseline notes below)

Canonical private repository: `mriyasam/mriyasam-complytrack`. Owner: `m@mriyas.com`. Google sign-in is restricted to that identity as Super Admin. The demo user uses email/password as Admin. All existing 285 records are demo data, confirmed by the owner. Supabase remains project `faqbxtqmuyrcprjtcfde`; do not copy or replace its database. The owner authorized Vercel deployment in their personal account. Do not assume that the historical Netlify connection deploys pushes from this new repository.

# ComplyTrack — Development Agent Instructions

## Mission
Build and maintain the Bridgeway Connection Services Ltd. employee-document compliance web application, using the approved **BCS ComplyTrack UI prototype v1.5** as the visual and interaction reference and the Bridgeway Web App Business & Technical Reference as the business specification.

Do not assume the v1.5 source/screens are in the repository. If absent, report the gap and implement only grounded features; never claim a page matches the prototype without visual comparison.

## Strict account and project boundaries
- **Work-only** GitHub repository: `mriyasam/mriyasam-complytrack` (private).
- Work Supabase organization: `Bridgeway`; project: `bcs-complytrack` (development region currently US East).
- Work Netlify team slug: `mriyasam-bcs`; site: `bcs-complytrack`.
- Authorized infrastructure owner identity: `mohamed@bridgewayconnections.ca`.
- The owner explicitly authorized this personal repository migration. Work only on ComplyTrack; do not access unrelated projects. Never make the repository public or delete projects without explicit authorization.
- Prototype data must be synthetic; no real employee or sensitive HR records/files until organizational privacy and production approvals.

## Application and security standards
- Next.js App Router, React, TypeScript, Tailwind CSS, shadcn/ui, TanStack Table, Supabase PostgreSQL/Auth, Netlify.
- App end-user login: Microsoft Entra ID **only** for provisioned `@bridgewayconnections.ca` employees, restricted to the approved tenant; Google **only** for expressly provisioned verified `@mriyas.com` developer identities. Deny all other domains. Provider choice, JWT claims, confirmed email, tenant ID and server-side membership must all be checked.
- Authentication is not authorization. Deny by default, enforce role/scope-aware RLS, audit administrative operations, and never expose service-role secrets to the browser.
- The current `app_memberships` table/RLS migration is an initial scaffold, not proof that OAuth works. Do not silently create privileged users or auto-enroll authenticated identities.
- Do not enable production employee data in the US region without explicit approval and appropriate compliance review.

## UI and domain rules
- Maintain the approved v1.5 UI look and feel; consistent compact grids, sorting/filtering/pagination, responsive layouts, account menu, version/footer, employee drilldown, Reports, Admin > Users/Templates/Cohorts/Reminders.
- Implement normalized/versioned compliance rules, document applicability, initial due/warnings, renewals, signed items, compliance percentages, due-soon/overdue status, cohort membership, secure reminders and audit trails.
- Do not modify existing approved screens without agreement, except as part of a clearly specified change.
- Use shared reusable components and avoid parallel/doubled screen implementations.

## Engineering workflow
1. Inspect repository, open issues, existing Supabase migrations and Netlify deploys before making changes.
2. Select the smallest coherent feature slice; declare acceptance criteria and any environmental prerequisites.
3. Use a feature branch and PR when feasible. Never force push to main or make destructive database changes without approval.
4. Run dependency installation, typecheck, lint, unit tests, build, and relevant E2E tests. Clearly distinguish executed checks from unexecuted checks.
5. Commit source and migration files; make the deployment status auditable. Do not assert deployed until Netlify reports success.
6. Keep the Google Doc *Bridgeway Compliance Portal | Web Application Business & Technical Reference* current after **implemented or finally approved** changes, including a timestamped revision entry before its table of contents. Preserve its formatting: compact revision-history content, vertically centered cells. Do not record speculative/intermediate comparisons as final decisions.
7. Report issues immediately, with cause, correction and verification; request user input only for credentials, administrator approval, irreversible actions, or design decisions.

## Visible progress / no surprises
Use concise, observable milestone reporting:
- `[STARTED] <feature>`
- `[DONE] <file/page/table> — committed and tested`
- `[ISSUE] <failure> — cause and impact`
- `[FIXED] <resolution> — verification`
- `[DEPLOYED] <URL> — Netlify deploy and commit`
- `[NEEDS INPUT] <specific user action>`

Do not fabricate activity or imply continuous unattended execution if no task is running. Distinguish `coded`, `DB applied`, `tests passed`, and `live`. Share GitHub PR and Netlify preview links for each reviewable milestone.

## Current baseline (10 November 2026)
- GitHub application starter committed and initial Netlify production-branch deploy succeeded.
- Supabase `app_memberships` table and initial RLS policy applied/verified (migration name `initial_app_membership_access`).
- Authentication providers, full v1.5 screens, business tables, compliance engine, reports and end-to-end tests remain pending.
- Live starter URL: https://bcs-complytrack.netlify.app/
- Technical documentation: https://docs.google.com/document/d/1SF4UBo2As7L_PdfJ9xq7cGqzDX4z_KYEDGRjYQczsfg/edit
- Excel source specification: https://docs.google.com/document/d/1nheS-znEo27gLech4DO6p2zUBNTcGI8mP19fuczGIcs/edit

## Initial agent tasks
1. Verify existing source builds cleanly, inspect latest Netlify deploy and identify missing test/lockfile infrastructure.
2. Obtain approved v1.5 prototype assets before making claims of visual fidelity.
3. Plan provider configuration for Entra + Google with restricted users and redirects; test a deny-by-default sign-in gate.
4. Model employee/requirement/document/compliance entities and RLS with synthetic fixtures and tests.
5. Implement UI feature slices, report progress per screen and avoid unauthorized redesign.


<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
