create or replace function private.can_access_page(target_page text) returns boolean language plpgsql stable security definer set search_path='' as $$
declare actor uuid:=auth.uid(); actor_role text; actor_email text; override_value boolean;
begin
 select a.role,a.email into actor_role,actor_email from private.current_app_access() a;
 if actor is null or actor_role is null then return false;end if;
 if actor_role='super_admin' then return true;end if;
 if target_page='users' and actor_role<>'admin' then return false;end if;
 select (p.menu_access->>target_page)::boolean into override_value from private.app_user_display_profiles p where p.email=actor_email;
 if override_value is not null then return override_value;end if;
 select allowed into override_value from public.user_page_permissions where user_id=actor and page_key=target_page;
 return coalesce(override_value,case when actor_role='admin' then true when actor_role='manager' then target_page in ('dashboard','employees','documents','reports','templates','cohorts','reminders') else target_page in ('dashboard','reports') end);
end $$;
create or replace function private.list_app_user_details() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare result jsonb; actor_role text;
begin
 select a.role into actor_role from private.current_app_access() a;
 if actor_role not in ('super_admin','admin') or not private.can_access_page('users') then raise exception 'User list denied' using errcode='42501';end if;
 select coalesce(jsonb_agg(jsonb_build_object('email',g.email,'role',g.role,'active',g.active,'menu_access',p.menu_access,
 'first_name',coalesce(nullif(p.first_name,''),u.raw_user_meta_data->>'given_name',split_part(coalesce(u.raw_user_meta_data->>'full_name',u.raw_user_meta_data->>'name',split_part(g.email,'@',1)),' ',1)),
 'last_name',coalesce(nullif(p.last_name,''),u.raw_user_meta_data->>'family_name',regexp_replace(coalesce(u.raw_user_meta_data->>'full_name',u.raw_user_meta_data->>'name',''),'^[^ ]+ *',''))
 ) order by g.email),'[]'::jsonb) into result from public.app_access_grants g left join auth.users u on lower(u.email)=g.email left join private.app_user_display_profiles p on p.email=g.email where g.email<>'m@mriyas.com' and (actor_role='super_admin' or g.role<>'super_admin');
 return result;
end $$;
