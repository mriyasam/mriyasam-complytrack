create function private.add_missing_employee_requirements(p_employee uuid default null) returns integer language plpgsql security definer set search_path='' as $$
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
revoke all on function private.add_missing_employee_requirements(uuid) from public,anon;
grant execute on function private.add_missing_employee_requirements(uuid) to authenticated;
create or replace function public.add_missing_employee_requirements(p_employee uuid default null) returns integer language sql security invoker set search_path='' as $$ select private.add_missing_employee_requirements(p_employee) $$;
grant execute on function public.add_missing_employee_requirements(uuid) to authenticated;
create or replace view public.workbook_item_status with(security_invoker=true) as
with facts as (
 select w.*,e.first_name,e.last_name,e.employee_code,coalesce(d.display_name,w.label) as document_name,
 coalesce(c.code,lower(regexp_replace(w.category,'[^a-zA-Z0-9]+','_','g'))) as category_code,coalesce(c.label,w.category) as category_name,
 private.workbook_date(w.received#>>'{}') as received_on,
 coalesce(private.workbook_date(w.renewal_due#>>'{}'),private.workbook_date(w.initial_due#>>'{}')) as current_due_on,
 lower(trim(coalesce(w.received#>>'{}',''))) as received_mark
 from public.employee_workbook_items w join public.employees e on e.id=w.employee_id left join public.document_definitions d on d.id=w.document_id left join public.document_categories c on c.id=d.category_id
)
select facts.*,(select d.input_kind from public.document_definitions d where d.id=facts.document_id) as required_input,'source_record'::text as rule_status,
 case when received_mark in ('n/a','na','not applicable','not required') then 'not_applicable'
 when received_mark='' then 'missing'
 when received_on is not null or received_mark in ('ü','✓','✔','√','yes','received','complete','completed','true','1') then
 case when current_due_on<(now() at time zone 'America/Edmonton')::date then 'expired' else 'complete' end
 else 'needs_review' end as status_code
from facts;
