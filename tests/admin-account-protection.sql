begin;
-- All users, grants, scope changes, receipts and audit entries created here roll back.
select set_config('test.actor',gen_random_uuid()::text,true);
select set_config('test.session',gen_random_uuid()::text,true);
insert into auth.users(id,email,email_confirmed_at,raw_app_meta_data)
values(current_setting('test.actor')::uuid,'synthetic-domain-'||current_setting('test.actor')||'@bridgewayconnections.ca',now(),'{"provider":"azure","providers":["azure"]}');
insert into auth.identities(user_id,provider_id,provider,identity_data)
select id,id::text,'azure',jsonb_build_object('sub',id,'email',email,'email_verified',true,'iss','https://login.microsoftonline.com/6fc14e02-a90a-45d5-9d29-00c87b36f94a/v2.0') from auth.users where id=current_setting('test.actor')::uuid;
insert into auth.sessions(id,user_id,created_at) values(current_setting('test.session')::uuid,current_setting('test.actor')::uuid,now());
insert into public.app_access_grants(email,provider,role) select email,'azure','manager' from auth.users where id=current_setting('test.actor')::uuid;
select set_config('request.jwt.claims',jsonb_build_object('sub',current_setting('test.actor'),'session_id',current_setting('test.session'),'role','authenticated','app_metadata',jsonb_build_object('provider','azure'),'amr',jsonb_build_array(jsonb_build_object('method','oauth')))::text,true);
update public.app_access_grants set role='admin' where email='synthetic-domain-'||current_setting('test.actor')||'@bridgewayconnections.ca';
insert into public.app_access_grants(email,provider,role,active) values('synthetic-peer-'||current_setting('test.actor')||'@bridgewayconnections.ca','azure','admin',true);
set local role authenticated;
do $$declare pages jsonb:='{"dashboard":true,"employees":false,"documents":false,"reports":true,"users":false,"templates":false,"cohorts":false,"reminders":false}'::jsonb; own_email text:='synthetic-domain-'||current_setting('test.actor')||'@bridgewayconnections.ca'; peer_email text:='synthetic-peer-'||current_setting('test.actor')||'@bridgewayconnections.ca'; ordinary_email text:='synthetic-ordinary-'||current_setting('test.actor')||'@bridgewayconnections.ca'; payload jsonb;begin
 payload:=public.list_app_user_details();
 if exists(select 1 from jsonb_array_elements(payload) v where v->>'role'='super_admin') then raise exception 'Admin can view Super Admin';end if;
 begin perform public.provision_user_settings(auth.uid(),'synthetic-super-'||current_setting('test.actor')||'@bridgewayconnections.ca','super_admin',true,'Test','Super',pages);raise exception 'Admin created Super Admin';exception when insufficient_privilege then null;end;
 begin perform public.provision_user_settings(auth.uid(),'mohamed@bridgewayconnections.ca','viewer',false,'Test','User',pages);raise exception 'Admin changed protected Super Admin';exception when insufficient_privilege then null;end;
 begin perform public.provision_user_settings(auth.uid(),own_email,'admin',false,'Test','Admin',pages);raise exception 'Admin disabled own account';exception when insufficient_privilege then null;end;
 begin perform public.provision_user_settings(auth.uid(),peer_email,'viewer',true,'Test','Admin',pages);raise exception 'Admin demoted peer to bypass disable protection';exception when insufficient_privilege then null;end;
 begin perform public.provision_user_settings(auth.uid(),peer_email,'admin',false,'Test','Admin',pages);raise exception 'Admin disabled peer';exception when insufficient_privilege then null;end;
 perform public.provision_user_settings(auth.uid(),ordinary_email,'viewer',true,'Test','Ordinary',pages);
 perform public.provision_user_settings(auth.uid(),ordinary_email,'viewer',false,'Test','Ordinary',pages);
 payload:=public.list_app_user_details();
 if not exists(select 1 from jsonb_array_elements(payload) v where v->>'email'=ordinary_email and v->>'active'='false') then raise exception 'Admin cannot manage ordinary user';end if;
 begin delete from public.app_access_grants where email=peer_email;raise exception 'Direct account deletion permitted';exception when insufficient_privilege then null;end;
end $$;
reset role;
rollback;
