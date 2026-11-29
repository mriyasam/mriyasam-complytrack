-- Applied to Bridgeway work Supabase development database (US East)
-- Supabase migration: 20261110203402_initial_app_membership_access
-- Synthetic-data-only environment; do not use with employee records.
create table if not exists public.app_memberships (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  role text not null check (role in ('super_admin','admin','manager','staff','viewer')),
  active boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.app_memberships enable row level security;
revoke all on public.app_memberships from anon;
revoke insert, update, delete on public.app_memberships from authenticated;
grant select on public.app_memberships to authenticated;
drop policy if exists "read own active membership" on public.app_memberships;
create policy "read own active membership" on public.app_memberships
 for select to authenticated
 using (user_id = (select auth.uid()) and active = true);
-- Provisioning only through separately audited trusted administrative pathway.

