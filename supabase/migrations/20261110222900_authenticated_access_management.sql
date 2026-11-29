-- Use narrow authenticated RPCs so user provisioning requires no service-role secret.
create function private.provision_app_access(actor_id uuid,target_email text,target_role text,target_active boolean)
returns void language plpgsql security definer set search_path='' as $$
begin
 if actor_id is distinct from (select auth.uid()) or not exists(
  select 1 from private.current_app_access() a where a.role='super_admin'
 ) then raise exception 'Provisioning denied'; end if;
 if target_email='m@mriyas.com' and (not target_active or target_role <> 'super_admin')
 then raise exception 'Cannot disable designated super administrator'; end if;
 insert into public.app_access_grants(email,provider,role,active)
 values(target_email,case when target_email='m@mriyas.com' then 'google' else 'azure' end,target_role,target_active)
 on conflict(email) do update set role=excluded.role,active=excluded.active,updated_at=now();
 insert into public.access_audit_log(actor_id,target_email,action,details)
 values(actor_id,target_email,'access_saved',jsonb_build_object('role',target_role,'active',target_active));
end $$;
revoke all on function private.provision_app_access(uuid,text,text,boolean) from public,anon;
grant execute on function private.provision_app_access(uuid,text,text,boolean) to authenticated;
create or replace function public.provision_app_access(actor_id uuid,target_email text,target_role text,target_active boolean)
returns void language sql security invoker set search_path='' as $$
 select private.provision_app_access(actor_id,target_email,target_role,target_active)
$$;
revoke all on function public.provision_app_access(uuid,text,text,boolean) from public,anon,service_role;
grant execute on function public.provision_app_access(uuid,text,text,boolean) to authenticated;
create function private.list_app_users() returns table(email text,role text,active boolean)
language plpgsql stable security definer set search_path='' as $$
begin
 if (select auth.uid()) is null or not exists(select 1 from private.current_app_access() a where a.role='super_admin')
 then raise exception 'User list denied'; end if;
 return query select g.email,g.role,g.active from public.app_access_grants g order by g.email;
end $$;
revoke all on function private.list_app_users() from public,anon;
grant execute on function private.list_app_users() to authenticated;
create function public.list_app_users() returns table(email text,role text,active boolean)
language sql stable security invoker set search_path='' as $$
 select * from private.list_app_users()
$$;
revoke all on function public.list_app_users() from public,anon;
grant execute on function public.list_app_users() to authenticated;

