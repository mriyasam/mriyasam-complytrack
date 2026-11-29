create function private.provision_ordinary_user_settings(p_actor uuid,p_email text,p_role text,p_active boolean,p_first text,p_last text,p_pages jsonb) returns void language plpgsql security definer set search_path='' as $$
declare actor record; existing record; previous_pages jsonb; protected boolean;
begin
 select * into actor from private.current_app_access();
 if actor.role is distinct from 'admin' or p_actor is distinct from auth.uid() or not private.can_access_page('users') then raise exception 'User access change denied' using errcode='42501';end if;
 p_email:=lower(trim(p_email));
 if p_role not in ('admin','manager','staff','viewer') or p_email !~ '^[^[:space:]@]+@bridgewayconnections\.ca$' or length(p_first)>150 or length(p_last)>250 or p_active is null then raise exception 'User access change denied' using errcode='42501';end if;
 if jsonb_typeof(p_pages)<>'object' or (select count(*) from jsonb_each(p_pages))<>8 or exists(select 1 from jsonb_each(p_pages) v where v.key not in ('dashboard','employees','documents','reports','users','templates','cohorts','reminders') or jsonb_typeof(v.value)<>'boolean') then raise exception 'Invalid menu access';end if;
 perform pg_advisory_xact_lock(hashtextextended(p_email,0));
 select * into existing from public.app_access_grants where email=p_email for update;
 if existing.role='super_admin' then raise exception 'User access change denied' using errcode='42501';end if;
 protected:=coalesce(existing.role='admin' or p_email=actor.email,false);
 if protected and (p_role is distinct from existing.role or p_active is distinct from existing.active) then raise exception 'Protected administrator access cannot be changed' using errcode='42501';end if;
 if not protected then
  insert into public.app_access_grants(email,provider,role,active) values(p_email,'azure',p_role,p_active)
  on conflict(email) do update set role=excluded.role,active=excluded.active;
 end if;
 select menu_access into previous_pages from private.app_user_display_profiles where email=p_email;
 insert into private.app_user_display_profiles(email,first_name,last_name,menu_access) values(p_email,trim(p_first),trim(p_last),case when protected then previous_pages else p_pages end)
 on conflict(email) do update set first_name=excluded.first_name,last_name=excluded.last_name,menu_access=case when protected then private.app_user_display_profiles.menu_access else excluded.menu_access end;
 insert into public.access_audit_log(actor_id,target_email,action,details) values(auth.uid(),p_email,'admin_manage_ordinary_user',jsonb_build_object('previous_role',existing.role,'new_role',p_role,'active',p_active,'protected_access_unchanged',protected,'old_menu_access',previous_pages,'new_menu_access',case when protected then previous_pages else p_pages end));
end $$;
revoke all on function private.provision_ordinary_user_settings(uuid,text,text,boolean,text,text,jsonb) from public,anon;
grant execute on function private.provision_ordinary_user_settings(uuid,text,text,boolean,text,text,jsonb) to authenticated;
create or replace function public.provision_user_settings(actor_id uuid,target_email text,target_role text,target_active boolean,p_first text,p_last text,pages jsonb) returns void language plpgsql security invoker set search_path='' as $$
begin
 if private.app_role()='super_admin' then
  perform public.provision_named_user(actor_id,target_email,target_role,target_active,p_first,p_last);
  perform private.save_user_menu_settings(target_email,pages);
 else
  perform private.provision_ordinary_user_settings(actor_id,target_email,target_role,target_active,p_first,p_last,pages);
 end if;
end $$;
