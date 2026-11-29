create or replace function private.current_app_access() returns table(email text, role text)
language sql stable security definer set search_path = '' as $$
 select g.email,g.role
 from auth.users u
 join auth.identities i on i.user_id=u.id
 join public.app_access_grants g on g.email=lower(u.email) and g.provider=i.provider
 where u.id=(select auth.uid()) and g.active
 and exists(select 1 from auth.sessions s where s.user_id=u.id and s.id::text=(select auth.jwt())->>'session_id' and (s.not_after is null or s.not_after>now()))
 and u.email_confirmed_at is not null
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
