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
do $$declare actor uuid;sid uuid;begin
 select u.id,s.id into actor,sid from auth.users u join auth.sessions s on s.user_id=u.id where lower(u.email)='mohamed@bridgewayconnections.ca' order by s.created_at desc limit 1;
 if actor is null then raise exception 'Owner session required for test';end if;
 perform set_config('request.jwt.claims',jsonb_build_object('sub',actor,'session_id',sid,'role','authenticated','app_metadata',jsonb_build_object('provider','azure'),'amr',jsonb_build_array(jsonb_build_object('method','oauth')))::text,true);
end $$;
set local role authenticated;
do $$declare rows jsonb;begin
 perform public.provision_user_settings(auth.uid(),'synthetic-domain-'||current_setting('test.actor')||'@bridgewayconnections.ca','viewer',true,'Test','Viewer','{"dashboard":true,"employees":false,"documents":false,"reports":false,"users":false,"templates":false,"cohorts":false,"reminders":false}'::jsonb);
 rows:=public.list_app_user_details();
 if exists(select 1 from jsonb_array_elements(rows) r where r->>'email'='m@mriyas.com') then raise exception 'Hidden identity leaked';end if;
 if not exists(select 1 from jsonb_array_elements(rows) r where r->>'email'='synthetic-domain-'||current_setting('test.actor')||'@bridgewayconnections.ca' and r->>'first_name'='Test') then raise exception 'User display name not stored';end if;
end $$;
reset role;
select set_config('request.jwt.claims',jsonb_build_object('sub',current_setting('test.actor'),'session_id',current_setting('test.session'),'role','authenticated','app_metadata',jsonb_build_object('provider','azure'),'amr',jsonb_build_array(jsonb_build_object('method','oauth')))::text,true);
set local role authenticated;
do $$declare perms jsonb;begin
 perms:=public.get_page_access();
 if not (perms->>'dashboard')::boolean or (perms->>'reports')::boolean then raise exception 'Menu override not enforced';end if;
 begin perform public.list_app_user_details();raise exception 'Viewer read user directory';exception when insufficient_privilege then null;end;
 begin perform private.save_user_menu_settings('synthetic-domain-'||current_setting('test.actor')||'@bridgewayconnections.ca','{}');raise exception 'Viewer changed menu access';exception when insufficient_privilege then null;end;
end $$;
reset role;
do $$begin if not exists(select 1 from public.access_audit_log where target_email='synthetic-domain-'||current_setting('test.actor')||'@bridgewayconnections.ca' and action='set_menu_access' and details->'new'->'reports'='false'::jsonb) then raise exception 'Menu change not audited';end if;end $$;
rollback;
