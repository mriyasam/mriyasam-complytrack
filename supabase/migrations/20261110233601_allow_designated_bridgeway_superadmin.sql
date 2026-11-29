-- User-approved second superadmin; all other external identities remain forbidden.
alter table public.app_access_grants drop constraint app_access_grants_check;
alter table public.app_access_grants add constraint app_access_grants_check check (
 (email='m@mriyas.com' and provider='google' and role='super_admin') or
 (email like '%@bridgewayconnections.ca' and provider='azure'
  and (role<>'super_admin' or email='mohamed@bridgewayconnections.ca'))
);
do $$
declare promoted_id uuid;
begin
 select u.id into promoted_id from auth.users u
 join auth.identities i on i.user_id=u.id and i.provider='azure'
 where lower(u.email)='mohamed@bridgewayconnections.ca' and u.email_confirmed_at is not null
 and lower(i.identity_data->>'email')=lower(u.email)
 and i.identity_data->'email_verified'='true'::jsonb
 and i.identity_data->>'iss'='https://login.microsoftonline.com/6fc14e02-a90a-45d5-9d29-00c87b36f94a/v2.0';
 if promoted_id is null then raise exception 'Verified Bridgeway identity required'; end if;
 update public.app_access_grants set role='super_admin',updated_at=now()
 where email='mohamed@bridgewayconnections.ca' and provider='azure' and active;
 if not found then raise exception 'Existing active provisioned account required'; end if;
 insert into public.access_audit_log(actor_id,target_email,action,details)
 values(promoted_id,'mohamed@bridgewayconnections.ca','superadmin_promotion_authorized',
 '{"source":"Explicit user approval in chat","previous_role":"admin","role":"super_admin","provider":"azure"}');
end $$;

