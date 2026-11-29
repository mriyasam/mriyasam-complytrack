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
 case when private.workbook_date(renewal_due#>>'{}')<(now() at time zone 'America/Edmonton')::date then 'expired' else 'complete' end
 else 'needs_review' end as status_code
from facts;
