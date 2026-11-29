-- Email/password replaces Microsoft OAuth. Existing grant provider values are
-- retained as legacy provisioning classifications; they do not select sign-in.
create or replace function private.current_app_access() returns table(email text, role text)
language sql stable security definer set search_path = '' as $$
 select g.email,g.role
 from auth.users u
 join public.app_access_grants g on g.email=lower(u.email)
 where u.id=(select auth.uid()) and g.active
 and exists(select 1 from auth.sessions s where s.user_id=u.id and s.id::text=(select auth.jwt())->>'session_id' and (s.not_after is null or s.not_after>now()))
 and u.email_confirmed_at is not null
 and (u.banned_until is null or u.banned_until < now())
 and (
  ((select auth.jwt())->'amr' @> '[{"method":"password"}]'::jsonb
   and (g.email like '%@bridgewayconnections.ca' or g.email='m@mriyas.com'))
  or
  ((select auth.jwt())->'amr' @> '[{"method":"oauth"}]'::jsonb
   and (select auth.jwt())->'app_metadata'->>'provider'='google'
   and g.provider='google' and g.email='m@mriyas.com'
   and exists(select 1 from auth.identities i where i.user_id=u.id and i.provider='google'
    and lower(i.identity_data->>'email')=g.email
    and i.identity_data->'email_verified'='true'::jsonb
    and i.identity_data->>'iss' in ('https://accounts.google.com','accounts.google.com')))
 )
$$;
