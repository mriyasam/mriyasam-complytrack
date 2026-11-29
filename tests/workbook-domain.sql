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
select set_config('test.employee',(select id::text from public.employees where not is_synthetic and archived_at is null order by employee_code limit 1),true);
set local role authenticated;
do $$begin
 if (select count(*) from public.employees)<>0 then raise exception 'Unscoped manager can read imported employees';end if;
 if (select count(*) from public.workbook_item_status)<>0 then raise exception 'Source rows bypass employee scope';end if;
end $$;
reset role;
insert into public.employee_scope_grants(user_id,employee_id) values(current_setting('test.actor')::uuid,current_setting('test.employee')::uuid);
set local role authenticated;
do $$begin
 if (select count(*) from public.employees)<>1 then raise exception 'Imported employee scope mismatch';end if;
 if (select count(distinct employee_id) from public.workbook_item_status)<>1 then raise exception 'Workbook scope mismatch';end if;
end $$;
reset role;
update public.app_access_grants set role='admin' where email=(select email from auth.users where id=current_setting('test.actor')::uuid);
set local role authenticated;
set local statement_timeout='3s';
do $$declare payload jsonb; started timestamptz:=clock_timestamp(); target uuid; tid uuid; cid uuid; next_count integer;begin
 payload:=public.get_dashboard_snapshot();
 if (payload->'totals'->>'employees')::integer<>124 then raise exception 'Imported dashboard population mismatch';end if;
 perform set_config('test.dashboard_ms',(extract(epoch from clock_timestamp()-started)*1000)::text,true);
 if (select count(*) from public.employees where is_synthetic)<>0 then raise exception 'Archived samples visible';end if;
 if (select count(*) from public.employee_workbook_items)<>11417 then raise exception 'Workbook item count mismatch';end if;
 if (select count(*) from public.employees where last_name<>upper(last_name))<>0 then raise exception 'Name casing mismatch';end if;
 payload:=public.list_compliance_rows('employees');
 if (payload->>'total')::integer<>124 then raise exception 'List count mismatch';end if;
 select d.id into cid from public.document_definitions d join public.workbook_item_status w on w.document_id=d.id where w.employee_id=current_setting('test.employee')::uuid and d.counts_toward_compliance order by d.id limit 1;
 select applicable_count into next_count from public.workbook_employee_summary where employee_id=current_setting('test.employee')::uuid;
 update public.document_definitions set counts_toward_compliance=false where id=cid;
 if (select applicable_count from public.workbook_employee_summary where employee_id=current_setting('test.employee')::uuid)<>next_count-1 then raise exception 'Inclusion does not recalculate denominator';end if;
 update public.document_definitions set counts_toward_compliance=true where id=cid;
 if (select counts_toward_compliance from public.document_definitions where code='continuing_education') then raise exception 'Continuing Education included';end if;
 begin update public.document_definitions set counts_toward_compliance=true where code='continuing_education';raise exception 'Continuing Education lock bypassed';exception when check_violation then null;end;
 target:=current_setting('test.employee')::uuid;
 perform public.update_employee_profile(target,'Synthetic','test family','Test role',null,null,'Test degree','Test school');
 if not exists(select 1 from public.employees where id=target and first_name='Synthetic' and last_name='TEST FAMILY') then raise exception 'Profile name update failed';end if;
 if not exists(select 1 from public.employee_credentials where employee_id=target and credential_name='Test degree' and school_name='Test school') then raise exception 'Education save failed';end if;
 select id into cid from public.document_definitions order by id limit 1;
 tid:=public.save_document_template(cid,'Synthetic template','Version one');
 perform public.save_document_template(cid,'Synthetic template','Version two',tid);
 if (select count(*) from public.template_versions where template_id=tid)<>2 then raise exception 'Template history failed';end if;
 cid:=public.create_document_definition('Synthetic rule test '||current_setting('test.actor'),(select id from public.document_categories order by id limit 1),'submit');
 perform public.save_document_rule_draft(cid,'{"initial_due_mode":"start_date","initial_quantity":null,"initial_unit":null,"initial_warning_mode":"none","initial_warning_quantity":null,"initial_warning_unit":null,"renewal_mode":"interval","renewal_quantity":1,"renewal_unit":"years","renewal_warning_mode":"offset","renewal_warning_quantity":7,"renewal_warning_unit":"days","calendar_basis":"calendar","effective_from":"2026-01-01"}'::jsonb);
 if not exists(select 1 from public.document_rule_versions where document_id=cid and version=2 and initial_warning_quantity is null and renewal_warning_quantity=7 and approval_status='draft') then raise exception 'Independent rule warning versions failed';end if;
 if (select count(*) from public.employee_workbook_items where document_id=cid)<>233 then raise exception 'New document does not create employee requirements';end if;
 insert into public.reminder_preferences(user_id,due_delivery,browser_enabled) values(auth.uid(),'off',true);
 if not exists(select 1 from public.reminder_preferences where user_id=auth.uid() and browser_enabled) then raise exception 'Preferences not persisted';end if;
end $$;
reset role;
select round(current_setting('test.dashboard_ms')::numeric,1) as dashboard_ms;
rollback;
