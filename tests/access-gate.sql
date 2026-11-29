begin;
do $test$
declare
 fixture_id uuid:=gen_random_uuid(); session_id uuid:=gen_random_uuid(); fixture_email text;
 total integer;
begin
 fixture_email:='synthetic-'||fixture_id||'@bridgewayconnections.ca';
 insert into auth.users(id,email,email_confirmed_at,raw_app_meta_data)
 values(fixture_id,fixture_email,now(),'{"provider":"azure","providers":["azure"]}');
 insert into auth.identities(user_id,provider_id,provider,identity_data)
 values(fixture_id,fixture_id::text,'azure',jsonb_build_object('sub',fixture_id,'email',fixture_email,'email_verified',true,'iss','https://login.microsoftonline.com/6fc14e02-a90a-45d5-9d29-00c87b36f94a/v2.0'));
 insert into auth.sessions(id,user_id,created_at) values(session_id,fixture_id,now());
 perform set_config('request.jwt.claims',jsonb_build_object('sub',fixture_id,'session_id',session_id,'role','authenticated','app_metadata',jsonb_build_object('provider','azure'),'amr',jsonb_build_array(jsonb_build_object('method','oauth')))::text,true);
 select count(*) into total from public.current_app_access();
 if total<>0 then raise exception 'Unprovisioned user accepted'; end if;
 insert into public.app_access_grants(email,provider,role) values(fixture_email,'azure','staff');
 select count(*) into total from public.current_app_access();
 if total<>1 then raise exception 'Provisioned verified BCS identity rejected'; end if;
 begin
  perform public.provision_app_access(fixture_id,fixture_email,'admin',true);
  raise exception 'Staff escalation accepted';
 exception when raise_exception then
  if SQLERRM <> 'Provisioning denied' then raise; end if;
 end;
 update public.app_access_grants set active=false where email=fixture_email;
 select count(*) into total from public.current_app_access();
 if total<>0 then raise exception 'Disabled grant accepted'; end if;
 update public.app_access_grants set active=true where email=fixture_email;
 update auth.identities set identity_data=jsonb_set(identity_data,'{iss}','"https://login.microsoftonline.com/wrong/v2.0"') where user_id=fixture_id;
 select count(*) into total from public.current_app_access();
 if total<>0 then raise exception 'Wrong tenant accepted'; end if;
 update auth.identities set identity_data=jsonb_set(identity_data,'{iss}','"https://login.microsoftonline.com/6fc14e02-a90a-45d5-9d29-00c87b36f94a/v2.0"') where user_id=fixture_id;
 update auth.users set raw_user_meta_data='{"role":"super_admin","email_verified":true,"provider":"google"}' where id=fixture_id;
 select count(*) into total from public.current_app_access() where role='super_admin';
 if total<>0 then raise exception 'User metadata escalation accepted'; end if;
 update auth.sessions set not_after=now()-interval '1 minute' where id=session_id;
 select count(*) into total from public.current_app_access();
 if total<>0 then raise exception 'Revoked session accepted'; end if;
 if has_table_privilege('authenticated','public.app_access_grants','UPDATE') or
 has_table_privilege('authenticated','public.access_audit_log','INSERT') or
 has_function_privilege('anon','public.current_app_access()','EXECUTE') or
 has_function_privilege('anon','public.provision_app_access(uuid,text,text,boolean)','EXECUTE')
 then raise exception 'Unexpected direct API privileges'; end if;
end $test$;
rollback;
