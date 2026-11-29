-- Resolve the verified OAuth/session and allowed employee IDs once per statement.
create or replace function private.readable_employee_ids() returns uuid[]
language plpgsql stable security definer set search_path='' as $$
declare actor uuid := auth.uid(); actor_role text; result uuid[];
begin
 select a.role into actor_role from private.current_app_access() a;
 if actor is null or actor_role is null then return '{}'::uuid[]; end if;
 if actor_role in ('super_admin','admin') then
  select coalesce(array_agg(id),'{}'::uuid[]) into result from public.employees;
 else
  select coalesce(array_agg(distinct e.id),'{}'::uuid[]) into result
  from public.employees e join public.employee_scope_grants s on s.user_id=actor
  and (s.expires_at is null or s.expires_at>now())
  and (s.employee_id=e.id or exists(select 1 from public.cohort_memberships c
   where c.cohort_id=s.cohort_id and c.employee_id=e.id
   and c.joined_on<=(now() at time zone 'America/Edmonton')::date
   and (c.left_on is null or c.left_on>(now() at time zone 'America/Edmonton')::date)));
 end if;
 return result;
end $$;
revoke all on function private.readable_employee_ids() from public,anon;
grant execute on function private.readable_employee_ids() to authenticated;
do $$ declare t text; begin
 foreach t in array array['employees','employee_credentials','cohort_memberships','employee_obligations','compliance_snapshots'] loop
  execute format('alter policy read_scoped_employee on public.%I using (%I = any((select private.readable_employee_ids())::uuid[]))',t,case when t='employees' then 'id' else 'employee_id' end);
 end loop;
end $$;
-- Keep the external recovery identity out of the returned user-management data.
create or replace function private.list_app_users()
returns table(email text,role text,active boolean) language plpgsql stable security definer set search_path='' as $$
begin
 if (select auth.uid()) is null or not exists(select 1 from private.current_app_access() a where a.role='super_admin') then raise exception 'User list denied'; end if;
 return query select g.email,g.role,g.active from public.app_access_grants g where g.email<>'m@mriyas.com' order by g.email;
end $$;
