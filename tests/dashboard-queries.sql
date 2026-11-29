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
select set_config('test.employee',(select id::text from public.employees where employee_code='SYN-0001'),true);
set local role authenticated;
do $$
begin
 if (select count(*) from public.employees)<>0 then raise exception 'Unscoped manager can read employees'; end if;
 if (public.get_dashboard_overview()->'totals'->>'employees')::integer<>0 then raise exception 'Dashboard leaks unscoped employees'; end if;
 begin
  insert into public.employee_scope_grants(user_id,employee_id) values((select auth.uid()),current_setting('test.employee')::uuid);
  raise exception 'Manager assigned their own scope';
 exception when insufficient_privilege then null; end;
 if has_table_privilege('anon','public.employees','SELECT') then raise exception 'Anonymous table access granted'; end if;
 if has_table_privilege('authenticated','public.compliance_audit_events','INSERT') then raise exception 'Audit events editable by client'; end if;
end $$;
reset role;
insert into public.employee_scope_grants(user_id,employee_id) values(current_setting('test.actor')::uuid,current_setting('test.employee')::uuid);
set local role authenticated;
do $$
begin
 if (select count(*) from public.employees)<>1 then raise exception 'Employee scope not applied'; end if;
 if (select count(distinct employee_id) from public.employee_document_matrix)<>1 then raise exception 'Matrix scope not applied'; end if;
 if (public.get_dashboard_overview()->'totals'->>'employees')::integer<>1 then raise exception 'Dashboard scope not applied'; end if;
 update public.employees set job_title='Synthetic test role' where id=current_setting('test.employee')::uuid;
 if not found then raise exception 'Scoped manager edit rejected'; end if;
end $$;
reset role;
update public.employee_scope_grants set expires_at=now()-interval '1 minute' where user_id=current_setting('test.actor')::uuid;
set local role authenticated;
do $$begin if (select count(*) from public.employees)<>0 then raise exception 'Expired scope accepted'; end if; end $$;
reset role;
update public.app_access_grants set role='admin' where email=(select email from auth.users where id=current_setting('test.actor')::uuid);
set local role authenticated;
do $$
declare payload jsonb; n integer;
begin
 if (select count(*) from public.employees)<>44 then raise exception 'Admin employee population mismatch'; end if;
 payload:=public.get_dashboard_overview();
 if (payload->'totals'->>'employees')::integer<>42 then raise exception 'Active headcount mismatch'; end if;
 if (payload->'totals'->>'fully_compliant')::integer<>18 then raise exception 'Sample score aggregate mismatch'; end if;
 if (payload->'totals'->>'sample_percentages')::integer<>42 then raise exception 'Sample percentages not labeled'; end if;
 select sum((x->>'value')::integer) into n from jsonb_array_elements(payload->'compliance_pie') x;
 if n<>42 then raise exception 'Pie counts do not sum to population'; end if;
 select sum((x->>'value')::integer) into n from jsonb_array_elements(payload->'compliance_bars') x;
 if n<>42 then raise exception 'Band counts do not sum to population'; end if;
 if (public.get_dashboard_overview('all')->'totals'->>'employees')::integer<>44 then raise exception 'All-status headcount mismatch'; end if;
 if (public.get_dashboard_overview('terminated')->'totals'->>'employees')::integer<>2 then raise exception 'Terminated headcount mismatch'; end if;
 payload:=public.get_dashboard_overview('active','does_not_exist');
 if (payload->'totals'->>'employees')::integer<>0 or payload->'totals'->'average_employee_percentage'<>'null'::jsonb then raise exception 'Empty population aggregate incorrect'; end if;
 begin perform public.get_dashboard_overview('active',null,null,-1);raise exception 'Negative risk window accepted';exception when raise_exception then if SQLERRM<>'Invalid dashboard filters' then raise;end if;end;
 begin insert into public.employees(employee_code,first_name,last_name,is_synthetic) values('TEST-REAL','Fictitious','Test',false);raise exception 'Non-synthetic data flag accepted';exception when check_violation then null;end;
 begin insert into public.compliance_snapshots(employee_id,as_of_date,calculation_state,sample_percent) values(current_setting('test.employee')::uuid,current_date,'sample',101);raise exception 'Invalid sample percentage accepted';exception when check_violation then null;end;
 begin
 insert into public.compliance_snapshots(employee_id,as_of_date,calculation_state,scoring_version_id,applicable_count,completed_count)
 select current_setting('test.employee')::uuid,current_date,'validated',id,10,8 from public.compliance_scoring_versions limit 1;
 raise exception 'Unapproved scoring policy accepted';
 exception when raise_exception then if SQLERRM<>'An approved scoring version is required' then raise;end if;end;
end $$;
-- Dashboard filters and server-driven drilldowns share the same employee scope.
do $$
declare result jsonb; expected integer;
begin
 result:=public.list_compliance_rows();
 if (result->>'total')::integer<>42 or jsonb_array_length(result->'items')<>10 then raise exception 'Default employee page incorrect';end if;
 result:=public.list_compliance_rows(p_page=>999);
 if (result->>'page')::integer<>4 or jsonb_array_length(result->'items')<>2 then raise exception 'Out-of-range page not clamped';end if;
 result:=public.list_compliance_rows(p_band=>'100');
 if (result->>'total')::integer<>18 then raise exception 'Complete-band drilldown incorrect';end if;
 result:=public.get_dashboard_snapshot(p_band=>'100');
 if (result->'totals'->>'employees')::integer<>18 then raise exception 'Chart and employee band populations differ';end if;
 result:=public.list_compliance_rows(p_search=>'sYn-0001');
 if (result->>'total')::integer<>1 then raise exception 'Employee ID search not case-insensitive';end if;
 result:=public.list_compliance_rows(p_search=>'%');
 if (result->>'total')::integer<>0 then raise exception 'Search treated literal text as a wildcard';end if;
 result:=public.get_dashboard_snapshot(p_search=>'SYN-0001');
 if (result->'totals'->>'employees')::integer<>1 then raise exception 'Dashboard search population mismatch';end if;
 result:=public.list_compliance_rows(p_kind=>'follow_up',p_category=>'hr_documentation',p_item_state=>'needs_review');
 select count(*) into expected from public.employee_obligation_status o join public.employees e on e.id=o.employee_id where e.employment_status='active' and o.is_current and o.category_code='hr_documentation' and o.status_code='needs_review';
 if (result->>'total')::integer<>expected then raise exception 'Category drilldown mismatch';end if;
 begin perform public.list_compliance_rows(p_page_size=>100000);raise exception 'Unbounded page size accepted';exception when raise_exception then if SQLERRM<>'Invalid list filters' then raise;end if;end;
 begin perform public.get_dashboard_snapshot(p_band=>'invalid');raise exception 'Invalid chart band accepted';exception when raise_exception then if SQLERRM<>'Invalid compliance band' then raise;end if;end;
 if public.get_page_access()->>'dashboard'<>'true' then raise exception 'Active account page permissions unavailable';end if;
end $$;
-- Stage a 125-employee-sheet workbook without writing any employee profiles.
insert into public.import_batches(layout_id,created_by,workbook_sha256,sheet_count)
select id,(select auth.uid()),repeat('a',64),125 from public.workbook_layouts limit 1;
select set_config('test.batch',(select id::text from public.import_batches where created_by=(select auth.uid()) order by created_at desc limit 1),true);
insert into public.import_sheet_rows(batch_id,sheet_ordinal,source_row,record_kind,employee_code,normalized_payload)
select current_setting('test.batch')::uuid,n,0,'employee','SYN-STAGE-'||n,jsonb_build_object('is_synthetic',true,'sheet_ordinal',n) from generate_series(1,125) n;
do $$
begin
 if (select count(*) from public.import_sheet_rows where batch_id=current_setting('test.batch')::uuid)<>125 then raise exception '125-sheet staging failed';end if;
 if (select count(*) from public.employees)<>44 then raise exception 'Staging changed live employee population';end if;
 begin update public.import_batches set status='committed',committed_at=now(),committed_by=(select auth.uid()) where id=current_setting('test.batch')::uuid;raise exception 'Client bypassed import commit gate';exception when insufficient_privilege then null;end;
 begin insert into public.import_sheet_rows(batch_id,sheet_ordinal,source_row,record_kind,employee_code,normalized_payload,validation_status) values(current_setting('test.batch')::uuid,126,0,'employee','SYN-FAKE','{}','valid');raise exception 'Client forged validation';exception when insufficient_privilege then null;end;
end $$;
-- Independent initial/renewal warning windows and rule immutability.
select set_config('test.rule',(select id::text from public.document_rule_versions order by id limit 1),true);
update public.document_rule_versions set initial_due_mode='start_date',initial_warning_mode='none',renewal_mode='interval',renewal_quantity=1,renewal_unit='years',renewal_warning_mode='offset',renewal_warning_quantity=7,renewal_warning_unit='days',calendar_basis='calendar',effective_from=date '2026-01-01',approved_by=(select auth.uid()),approved_at=now(),approval_status='approved' where id=current_setting('test.rule')::uuid;
do $$
begin
 if not exists(select 1 from public.document_rule_versions where id=current_setting('test.rule')::uuid and initial_warning_quantity is null and renewal_warning_quantity=7) then raise exception 'Independent warning windows failed';end if;
 begin update public.document_rule_versions set renewal_quantity=2 where id=current_setting('test.rule')::uuid;raise exception 'Approved rule mutated';exception when raise_exception then if SQLERRM<>'Create a new version to change an approved rule' then raise;end if;end;
 begin insert into public.document_rule_versions(document_id,version,initial_warning_mode) select document_id,999,'offset' from public.document_rule_versions where id=current_setting('test.rule')::uuid;raise exception 'Offset warning accepted without quantity';exception when check_violation then null;end;
end $$;
-- Renewal rows display renewal dates even when the current obligation began as initial.
do $$
declare result jsonb; item jsonb;
begin
 update public.employee_obligations set applicability='required',required_input='submit',initial_due_on=(now() at time zone 'America/Edmonton')::date-100,renewal_due_on=(now() at time zone 'America/Edmonton')::date+7,renewal_warning_on=(now() at time zone 'America/Edmonton')::date+2
 where employee_id=current_setting('test.employee')::uuid and rule_version_id=current_setting('test.rule')::uuid and is_current;
 result:=public.list_compliance_rows(p_kind=>'renewals');
 if (result->>'total')::integer<>1 then raise exception 'Approved renewal missing from forecast';end if;
 item:=result->'items'->0;
 if (item->>'current_due_on')::date<>(now() at time zone 'America/Edmonton')::date+7 or (item->>'risk_starts_on')::date<>(now() at time zone 'America/Edmonton')::date+2 then raise exception 'Renewal projection used initial deadline';end if;
 result:=public.get_dashboard_snapshot();
 if (result->'totals'->>'upcoming_renewals')::integer<>1 then raise exception 'Renewal chart count mismatch';end if;
end $$;
reset role;
do $$
begin
 if not exists(select 1 from public.compliance_audit_events where actor_id=current_setting('test.actor')::uuid and entity_table='employees' and 'job_title'=any(changed_fields)) then raise exception 'Employee change not audited';end if;
 if (select count(*) from information_schema.columns where table_schema='public' and table_name='compliance_audit_events' and column_name in ('old_values','new_values','employee_name'))<>0 then raise exception 'Audit captures unneeded employee values';end if;
end $$;
rollback;
