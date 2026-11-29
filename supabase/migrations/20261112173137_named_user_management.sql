create table private.app_user_display_profiles(email text primary key references public.app_access_grants(email),first_name text not null default '',last_name text not null default '');
alter table private.app_user_display_profiles enable row level security;
revoke all on private.app_user_display_profiles from public,anon,authenticated;
create function private.save_user_display_profile(target_email text,p_first text,p_last text) returns void language plpgsql security definer set search_path='' as $$
begin
 if not exists(select 1 from private.current_app_access() a where a.role='super_admin') or lower(trim(target_email))='m@mriyas.com' then raise exception 'User profile edit denied' using errcode='42501';end if;
 if length(p_first)>150 or length(p_last)>250 then raise exception 'Invalid name';end if;
 insert into private.app_user_display_profiles(email,first_name,last_name) values(lower(trim(target_email)),trim(p_first),trim(p_last)) on conflict(email) do update set first_name=excluded.first_name,last_name=excluded.last_name;
end $$;
revoke all on function private.save_user_display_profile(text,text,text) from public,anon;
grant execute on function private.save_user_display_profile(text,text,text) to authenticated;
create function private.list_app_user_details() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare result jsonb;
begin
 if not exists(select 1 from private.current_app_access() a where a.role='super_admin') then raise exception 'User list denied' using errcode='42501';end if;
 select coalesce(jsonb_agg(jsonb_build_object('email',g.email,'role',g.role,'active',g.active,
 'first_name',coalesce(nullif(p.first_name,''),u.raw_user_meta_data->>'given_name',split_part(coalesce(u.raw_user_meta_data->>'full_name',u.raw_user_meta_data->>'name',split_part(g.email,'@',1)),' ',1)),
 'last_name',coalesce(nullif(p.last_name,''),u.raw_user_meta_data->>'family_name',regexp_replace(coalesce(u.raw_user_meta_data->>'full_name',u.raw_user_meta_data->>'name',''),'^[^ ]+ *',''))
 ) order by g.email),'[]'::jsonb) into result from public.app_access_grants g left join auth.users u on lower(u.email)=g.email left join private.app_user_display_profiles p on p.email=g.email where g.email<>'m@mriyas.com';
 return result;
end $$;
revoke all on function private.list_app_user_details() from public,anon;
grant execute on function private.list_app_user_details() to authenticated;
create function public.list_app_user_details() returns jsonb language sql stable security invoker set search_path='' as $$ select private.list_app_user_details() $$;
revoke all on function public.list_app_user_details() from public,anon;
grant execute on function public.list_app_user_details() to authenticated;
create function public.provision_named_user(actor_id uuid,target_email text,target_role text,target_active boolean,p_first text,p_last text) returns void language plpgsql security invoker set search_path='' as $$
begin
 perform public.provision_app_access(actor_id,target_email,target_role,target_active);
 perform private.save_user_display_profile(target_email,p_first,p_last);
end $$;
revoke all on function public.provision_named_user(uuid,text,text,boolean,text,text) from public,anon;
grant execute on function public.provision_named_user(uuid,text,text,boolean,text,text) to authenticated;
