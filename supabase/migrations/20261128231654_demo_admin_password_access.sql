alter table public.app_access_grants drop constraint app_access_grants_check;
alter table public.app_access_grants add constraint app_access_grants_check check (
(email='m@mriyas.com' and provider='google' and role='super_admin')
or (email like '%@bridgewayconnections.ca' and provider='azure' and (role<>'super_admin' or email='mohamed@bridgewayconnections.ca'))
or (email='demo_user@mriyas.com' and provider='azure' and role='admin'));
do $demo$ declare definition text; begin
definition:=pg_get_functiondef('private.current_app_access()'::regprocedure);
if position('g.email=''demo_user@mriyas.com''' in definition)=0 then
 if position('g.email=''m@mriyas.com''' in definition)=0 then raise exception 'Access gate changed; review required'; end if;
 definition:=replace(definition,'or g.email=''m@mriyas.com''','or g.email=''m@mriyas.com'' or (g.email=''demo_user@mriyas.com'' and g.role=''admin'')');
 execute definition;
end if;
end $demo$;
insert into public.app_access_grants(email,provider,role,active) values('demo_user@mriyas.com','azure','admin',true)
on conflict(email) do update set role='admin',active=true,provider='azure';
insert into private.app_user_display_profiles(email,first_name,last_name,menu_access)
values('demo_user@mriyas.com','Demo','ADMIN','{"dashboard":true,"employees":true,"documents":true,"reports":true,"users":true,"templates":true,"cohorts":true,"reminders":true}'::jsonb)
on conflict(email) do update set first_name=excluded.first_name,last_name=excluded.last_name,menu_access=excluded.menu_access;