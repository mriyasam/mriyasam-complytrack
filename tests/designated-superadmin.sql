begin;
do $test$
declare fixture_email text;
begin
 if not exists(select 1 from public.app_access_grants where email='mohamed@bridgewayconnections.ca' and role='super_admin' and provider='azure' and active)
 then raise exception 'Designated Bridgeway superadmin missing'; end if;
 if not exists(select 1 from public.app_access_grants where email='m@mriyas.com' and role='super_admin' and provider='google' and active)
 then raise exception 'Existing Google superadmin changed'; end if;
 fixture_email:='synthetic-'||gen_random_uuid()||'@bridgewayconnections.ca';
 begin
  insert into public.app_access_grants(email,provider,role) values(fixture_email,'azure','super_admin');
  raise exception 'Unexpected additional superadmin allowed';
 exception when check_violation then null; end;
 begin
  insert into public.app_access_grants(email,provider,role) values('synthetic-'||gen_random_uuid()||'@mriyas.com','google','super_admin');
  raise exception 'Unexpected external account allowed';
 exception when check_violation then null; end;
 begin
  update public.app_access_grants set provider='google' where email='mohamed@bridgewayconnections.ca';
  raise exception 'Wrong provider allowed';
 exception when check_violation then null; end;
 if not exists(select 1 from public.access_audit_log where target_email='mohamed@bridgewayconnections.ca' and action='superadmin_promotion_authorized')
 then raise exception 'Promotion audit missing'; end if;
end $test$;
rollback;
