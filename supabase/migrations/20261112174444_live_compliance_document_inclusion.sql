alter table public.document_definitions add column counts_toward_compliance boolean not null default true;
insert into public.document_definitions(code,display_name,category_id,source_data_type,counts_toward_compliance) select 'continuing_education','Continuing Education',id,'unknown',false from public.document_categories where code='training';
insert into public.document_rule_versions(document_id,version) select id,1 from public.document_definitions where code='continuing_education';
alter table public.document_definitions add constraint continuing_education_excluded check(code<>'continuing_education' or not counts_toward_compliance);
update public.document_definitions set display_name='Overtime/Banked Time Agreement' where code='banked_time_agreement';
update public.employee_workbook_items set document_id=(select id from public.document_definitions where code='banked_time_agreement') where label='Overtime Agreement' and document_id is null;
update public.employee_workbook_items set document_id=(select id from public.document_definitions where code='vehicle_insurance') where label='Vehicle Insurance (car yr and moldel)' and document_id is null;
update public.employee_workbook_items set document_id=(select id from public.document_definitions where code='vehicle_registration') where label='Vehicle Registration (car yr and moldel)' and document_id is null;
update public.employee_workbook_items set document_id=(select id from public.document_definitions where code='degree_diploma_or_rationale') where source_row=48 and label in ('Child & Youth Care Diploma','Child and Youth Care Diploma','Competency Hire','Competency Hire until Degree','Diploma','Diploma - Child and Youth Care') and document_id is null;
create or replace view public.workbook_employee_summary with(security_invoker=true) as
 select w.employee_id,
 count(*) filter(where w.status_code<>'not_applicable' and coalesce(d.active and d.counts_toward_compliance,true)) as applicable_count,
 count(*) filter(where w.status_code='complete' and coalesce(d.active and d.counts_toward_compliance,true)) as completed_count,
 count(*) filter(where w.status_code in ('expired','missing')) as outstanding_count,
 count(*) filter(where w.status_code='needs_review') as review_count
 from public.workbook_item_status w left join public.document_definitions d on d.id=w.document_id group by w.employee_id;
-- Original source evidence remains immutable in private.employee_workbook_sources.
-- Application-added rows carry a negative source row and an explicit Flag0 marker.
create function public.add_missing_employee_requirements(p_employee uuid default null) returns integer language plpgsql security invoker set search_path='' as $$
declare added integer;
begin
 if not private.is_data_admin() or not (private.can_access_page('documents') or private.can_access_page('employees')) then raise exception 'Requirement maintenance denied' using errcode='42501';end if;
 insert into public.employee_workbook_items(employee_id,document_id,source_row,label,category,received,notes)
 select e.id,d.id,least(coalesce((select min(w.source_row) from public.employee_workbook_items w where w.employee_id=e.id),0),0)-1000-(row_number() over(partition by e.id order by d.id))::integer,d.display_name,c.label,'{"flag":"flag0"}'::jsonb,'{"reason":"Document absent from employee sheet (Flag0); added in the web application"}'::jsonb
 from public.employees e cross join public.document_definitions d join public.document_categories c on c.id=d.category_id
 where e.archived_at is null and not e.is_synthetic and d.active and (p_employee is null or e.id=p_employee)
 and not exists(select 1 from public.employee_workbook_items w where w.employee_id=e.id and w.document_id=d.id);
 get diagnostics added=row_count;return added;
end $$;
revoke all on function public.add_missing_employee_requirements(uuid) from public,anon;
-- Source rows are import-maintained: expose only this scoped, guarded insert path.
