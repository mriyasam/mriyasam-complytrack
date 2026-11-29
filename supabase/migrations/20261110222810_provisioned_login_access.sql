-- Synthetic-data-only development environment. Explicit user authorization: m@mriyas.com.
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create table public.app_access_grants (
 email text primary key check (email = lower(email) and email ~ '^[^[:space:]@]+@[^[:space:]@]+$'),
 provider text not null check (provider in ('azure','google')),
 role text not null check (role in ('super_admin','admin','manager','staff','viewer')),
 active boolean not null default true,
 updated_at timestamptz not null default now(),
 check ((email = 'm@mriyas.com' and provider = 'google' and role = 'super_admin') or
        (email like '%@bridgewayconnections.ca' and provider = 'azure' and role <> 'super_admin'))
);
alter table public.app_access_grants enable row level security;
revoke all on public.app_access_grants from anon, authenticated;
grant select, insert, update on public.app_access_grants to service_role;

create table public.access_audit_log (
 id bigint generated always as identity primary key,
 actor_id uuid,
 target_email text not null,
 action text not null,
 details jsonb not null,
 created_at timestamptz not null default now()
);
alter table public.access_audit_log enable row level security;
revoke all on public.access_audit_log from anon, authenticated;
grant select, insert on public.access_audit_log to service_role;
grant usage on sequence public.access_audit_log_id_seq to service_role;

-- Only verified provider identities; user-editable raw_user_meta_data is never read.
create function private.current_app_access() returns table(email text, role text)
language sql stable security definer set search_path = '' as $$
 select g.email,g.role
 from auth.users u
 join auth.identities i on i.user_id=u.id
 join public.app_access_grants g on g.email=lower(u.email) and g.provider=i.provider
 where u.id=(select auth.uid()) and g.active and u.email_confirmed_at is not null
 and (u.banned_until is null or u.banned_until < now())
 and (select auth.jwt())->'app_metadata'->>'provider'=i.provider
 and (select auth.jwt())->'amr' @> '[{"method":"oauth"}]'::jsonb
 and lower(i.identity_data->>'email')=g.email
 and i.identity_data->'email_verified'='true'::jsonb
 and ((i.provider='azure' and g.email like '%@bridgewayconnections.ca'
       and i.identity_data->>'iss'='https://login.microsoftonline.com/6fc14e02-a90a-45d5-9d29-00c87b36f94a/v2.0')
   or (i.provider='google' and g.email='m@mriyas.com'
       and i.identity_data->>'iss' in ('https://accounts.google.com','accounts.google.com')))
$$;
revoke all on function private.current_app_access() from public,anon;
grant execute on function private.current_app_access() to authenticated;
create function public.current_app_access() returns table(email text,role text)
language sql stable security invoker set search_path='' as $$
 select * from private.current_app_access()
$$;
revoke all on function public.current_app_access() from public,anon;
grant execute on function public.current_app_access() to authenticated;

-- Server-only service-role RPC. Transaction couples every change to its audit entry.
create function public.provision_app_access(actor_id uuid,target_email text,target_role text,target_active boolean)
returns void language plpgsql security invoker set search_path='' as $$
begin
 if not exists (
  select 1 from auth.users u join public.app_access_grants g on g.email=lower(u.email)
  where u.id=actor_id and g.email='m@mriyas.com' and g.role='super_admin' and g.active
 ) then raise exception 'Provisioning denied'; end if;
 if target_email='m@mriyas.com' and (not target_active or target_role <> 'super_admin')
 then raise exception 'Cannot disable designated super administrator'; end if;
 insert into public.app_access_grants(email,provider,role,active)
 values(target_email,case when target_email='m@mriyas.com' then 'google' else 'azure' end,target_role,target_active)
 on conflict(email) do update set role=excluded.role,active=excluded.active,updated_at=now();
 insert into public.access_audit_log(actor_id,target_email,action,details)
 values(actor_id,target_email,'access_saved',jsonb_build_object('role',target_role,'active',target_active));
end $$;
revoke all on function public.provision_app_access(uuid,text,text,boolean) from public,anon,authenticated;
grant execute on function public.provision_app_access(uuid,text,text,boolean) to service_role;

-- Explicitly approved bootstrap grant; no auth user or verified identity is fabricated.
insert into public.app_access_grants(email,provider,role) values('m@mriyas.com','google','super_admin');
insert into public.access_audit_log(target_email,action,details)
values('m@mriyas.com','bootstrap_authorized','{"source":"User explicitly designated m@mriyas.com as sole external superadmin"}');

-- Retain scaffold rows, but close its old provider-independent read policy.
alter policy "read own active membership" on public.app_memberships
 using (user_id=(select auth.uid()) and active and exists(select 1 from private.current_app_access()));

