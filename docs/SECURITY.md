# Authentication and authorization gate

**Not implemented yet.** Required before enabling any employee data:

1. Configure Azure/Microsoft Entra Supabase Auth with Bridgeway **tenant ID restriction** and verify the actual authenticated provider; require verified company email.
2. Configure Google Auth only for explicitly provisioned and verified `mriyas.com` identities.
3. Other domains denied; identities are never accepted from untrusted form input or user-editable JWT metadata.
4. Add application membership with active=false by default; only authorized admin provisioning may activate and assign roles.
5. Design scoped RLS for employee profiles, documents, cohorts, admin changes and audits; test cross-role denial.
6. Apply PII and data residency reviews, secure backups and retention policies before any real employee data.
7. Audit provider callbacks and production domains; avoid permissive wildcard redirect URLs.

Infrastructure account sign-in is distinct from end-user sign-in.

