begin;
do $test$ declare uid uuid; sid uuid:=gen_random_uuid(); actual_role text; begin
select id into strict uid from auth.users where email='demo_user@mriyas.com';
insert into auth.sessions(id,user_id,created_at,updated_at,aal) values(sid,uid,now(),now(),'aal1');
perform set_config('request.jwt.claims',jsonb_build_object('sub',uid,'role','authenticated','session_id',sid,'amr',jsonb_build_array(jsonb_build_object('method','password')),'app_metadata',jsonb_build_object('provider','email'))::text,true);
select role into actual_role from private.current_app_access();
if actual_role is distinct from 'admin' then raise exception 'Expected Admin access'; end if;
if not private.can_access_page('users') then raise exception 'Admin Users access missing'; end if;
begin update public.app_access_grants set role='super_admin' where email='demo_user@mriyas.com';raise exception 'Demo elevated to Superadmin';exception when check_violation then null;end;
perform set_config('request.jwt.claims',jsonb_build_object('sub',uid,'role','authenticated','session_id',sid,'amr',jsonb_build_array(jsonb_build_object('method','oauth')),'app_metadata',jsonb_build_object('provider','google'))::text,true);
if exists(select 1 from private.current_app_access()) then raise exception 'Google bypass accepted';end if;
end $test$;
rollback;