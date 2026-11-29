alter table private.app_user_display_profiles add column menu_access jsonb check(menu_access is null or jsonb_typeof(menu_access)='object');
create function private.save_user_menu_settings(target_email text,pages jsonb) returns void language plpgsql security definer set search_path='' as $$
begin
 if not exists(select 1 from private.current_app_access() a where a.role='super_admin') or lower(trim(target_email))='m@mriyas.com' then raise exception 'Menu access edit denied' using errcode='42501';end if;
 if jsonb_typeof(pages)<>'object' or (select count(*) from jsonb_each(pages))<>8 or exists(select 1 from jsonb_each(pages) v where v.key not in ('dashboard','employees','documents','reports','users','templates','cohorts','reminders') or jsonb_typeof(v.value)<>'boolean') then raise exception 'Invalid menu access';end if;
 update private.app_user_display_profiles set menu_access=pages where email=lower(trim(target_email));
end $$;
revoke all on function private.save_user_menu_settings(text,jsonb) from public,anon;
grant execute on function private.save_user_menu_settings(text,jsonb) to authenticated;
create function public.provision_user_settings(actor_id uuid,target_email text,target_role text,target_active boolean,p_first text,p_last text,pages jsonb) returns void language plpgsql security invoker set search_path='' as $$
begin
 perform public.provision_named_user(actor_id,target_email,target_role,target_active,p_first,p_last);
 perform private.save_user_menu_settings(target_email,pages);
end $$;
revoke all on function public.provision_user_settings(uuid,text,text,boolean,text,text,jsonb) from public,anon;
grant execute on function public.provision_user_settings(uuid,text,text,boolean,text,text,jsonb) to authenticated;
create or replace function private.can_access_page(target_page text) returns boolean language plpgsql stable security definer set search_path='' as $$
declare actor uuid:=auth.uid(); actor_role text; actor_email text; override_value boolean;
begin
 select a.role,a.email into actor_role,actor_email from private.current_app_access() a;
 if actor is null or actor_role is null then return false;end if;
 if actor_role='super_admin' then return true;end if;
 if target_page='users' then return false;end if;
 select (p.menu_access->>target_page)::boolean into override_value from private.app_user_display_profiles p where p.email=actor_email;
 if override_value is not null then return override_value;end if;
 select allowed into override_value from public.user_page_permissions where user_id=actor and page_key=target_page;
 return coalesce(override_value,case when actor_role='admin' then true when actor_role='manager' then target_page in ('dashboard','employees','documents','reports','templates','cohorts','reminders') else target_page in ('dashboard','reports') end);
end $$;
create or replace function private.list_app_user_details() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare result jsonb;
begin
 if not exists(select 1 from private.current_app_access() a where a.role='super_admin') then raise exception 'User list denied' using errcode='42501';end if;
 select coalesce(jsonb_agg(jsonb_build_object('email',g.email,'role',g.role,'active',g.active,'menu_access',p.menu_access,
 'first_name',coalesce(nullif(p.first_name,''),u.raw_user_meta_data->>'given_name',split_part(coalesce(u.raw_user_meta_data->>'full_name',u.raw_user_meta_data->>'name',split_part(g.email,'@',1)),' ',1)),
 'last_name',coalesce(nullif(p.last_name,''),u.raw_user_meta_data->>'family_name',regexp_replace(coalesce(u.raw_user_meta_data->>'full_name',u.raw_user_meta_data->>'name',''),'^[^ ]+ *',''))
 ) order by g.email),'[]'::jsonb) into result from public.app_access_grants g left join auth.users u on lower(u.email)=g.email left join private.app_user_display_profiles p on p.email=g.email where g.email<>'m@mriyas.com';
 return result;
end $$;
