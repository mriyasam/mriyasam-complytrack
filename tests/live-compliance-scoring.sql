begin;
-- Every fixture and setting change rolls back; no employee records are altered.
select set_config('test.scoring_employee',gen_random_uuid()::text,true);
insert into public.employees(id,employee_code,first_name,last_name,is_synthetic) values(current_setting('test.scoring_employee')::uuid,'SCORING-'||current_setting('test.scoring_employee'),'Synthetic','SCORING FIXTURE',false);
with choices as(select d.id,d.display_name,c.label,row_number() over(order by d.id) as n from public.document_definitions d join public.document_categories c on c.id=d.category_id where d.active and d.counts_toward_compliance)
insert into public.employee_workbook_items(employee_id,document_id,source_row,label,category,received,renewal_due)
select current_setting('test.scoring_employee')::uuid,id,n,display_name,label,to_jsonb(case n when 1 then '✓' when 2 then '2020-01-01' when 3 then 'unknown' else 'n/a' end),case when n=2 then '"2020-01-02"'::jsonb else null end from choices where n<=4;
update public.employee_workbook_items set initial_due='"2020-01-01"'::jsonb where employee_id=current_setting('test.scoring_employee')::uuid and source_row=1;
insert into public.employee_workbook_items(employee_id,document_id,source_row,label,category,received) select current_setting('test.scoring_employee')::uuid,id,5,display_name,'Training','{"flag":"flag0"}'::jsonb from public.document_definitions where code='continuing_education';
do $$ declare actor uuid;sid uuid;begin
 select u.id,s.id into actor,sid from auth.users u join auth.sessions s on s.user_id=u.id where lower(u.email)='mohamed@bridgewayconnections.ca' order by s.created_at desc limit 1;
 if actor is null then raise exception 'Owner session required';end if;
 perform set_config('request.jwt.claims',jsonb_build_object('sub',actor,'session_id',sid,'role','authenticated','app_metadata',jsonb_build_object('provider','azure'),'amr',jsonb_build_array(jsonb_build_object('method','oauth')))::text,true);
end $$;
set local role authenticated;
do $$declare summary record; target uuid;begin
 select * into summary from public.employee_compliance_summary where id=current_setting('test.scoring_employee')::uuid;
 if summary.recorded_applicable_count<>3 or summary.recorded_completed_count<>1 or summary.compliance_percent<>33.33 then raise exception 'Expired/unknown/N-A/Continuing Education scoring failed';end if;
 select document_id into target from public.employee_workbook_items where employee_id=current_setting('test.scoring_employee')::uuid and source_row=3;
 update public.document_definitions set counts_toward_compliance=false where id=target;
 if (select compliance_percent from public.employee_compliance_summary where id=current_setting('test.scoring_employee')::uuid)<>50 then raise exception 'Document inclusion did not dynamically change score';end if;
end $$;
reset role;
rollback;
