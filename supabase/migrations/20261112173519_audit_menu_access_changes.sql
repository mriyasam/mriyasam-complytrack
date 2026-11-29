create or replace function private.save_user_menu_settings(target_email text,pages jsonb) returns void language plpgsql security definer set search_path='' as $$
declare old_pages jsonb;
begin
 if not exists(select 1 from private.current_app_access() a where a.role='super_admin') or lower(trim(target_email))='m@mriyas.com' then raise exception 'Menu access edit denied' using errcode='42501';end if;
 if jsonb_typeof(pages)<>'object' or (select count(*) from jsonb_each(pages))<>8 or exists(select 1 from jsonb_each(pages) v where v.key not in ('dashboard','employees','documents','reports','users','templates','cohorts','reminders') or jsonb_typeof(v.value)<>'boolean') then raise exception 'Invalid menu access';end if;
 select menu_access into old_pages from private.app_user_display_profiles where email=lower(trim(target_email)) for update;
 update private.app_user_display_profiles set menu_access=pages where email=lower(trim(target_email));
 insert into public.access_audit_log(actor_id,target_email,action,details) values(auth.uid(),lower(trim(target_email)),'set_menu_access',jsonb_build_object('old',old_pages,'new',pages));
end $$;
