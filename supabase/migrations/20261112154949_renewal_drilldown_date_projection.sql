create or replace function public.list_compliance_rows(p_kind text default 'employees',p_status text default 'active',p_hire_code text default null,p_cohort_code text default null,p_band text default 'all',p_search text default '',p_item_state text default 'all',p_category text default null,p_risk_days integer default 30,p_page integer default 0,p_page_size integer default 10,p_sort text default 'last_name',p_desc boolean default false)
returns jsonb language plpgsql stable security invoker set search_path='' as $$
declare result jsonb;
begin
 if p_kind='employees' then
  if not (private.can_access_page('employees') or private.can_access_page('reports')) then raise exception 'List access denied' using errcode='42501'; end if;
 elsif p_kind in ('follow_up','renewals') then
  if not private.can_access_page('reports') then raise exception 'Report access denied' using errcode='42501'; end if;
 else raise exception 'Invalid list kind'; end if;
 if p_status is null or p_status not in ('all','active','terminated','on_leave') or p_band is null or p_band not in ('all','100','below','unknown','0','1','2','3') or p_page is null or p_page<0 or p_page_size is null or p_page_size not in (10,25,50,100) or p_risk_days is null or p_risk_days<0 or p_risk_days>365 or p_sort is null or p_sort not in ('first_name','last_name','employee_code','compliance_percent','start_date','document_name','current_due_on') or p_desc is null then raise exception 'Invalid list filters'; end if;
 if p_item_state is null or p_item_state not in ('all','needs_review','expired','overdue','missing','awaiting_signature','due_soon','complete','not_applicable','outstanding') then raise exception 'Invalid item status'; end if;
 with population as (
 select e.* from public.employee_compliance_summary e where (p_status='all' or e.employment_status=p_status)
 and (p_hire_code is null or e.hire_category_code=p_hire_code)
 and (p_cohort_code is null or exists(select 1 from public.cohort_memberships cm join public.cohorts c on c.id=cm.cohort_id where cm.employee_id=e.id and c.code=p_cohort_code and cm.joined_on<=(now() at time zone 'America/Edmonton')::date and (cm.left_on is null or cm.left_on>(now() at time zone 'America/Edmonton')::date)))
 and (p_band='all' or (p_band='100' and e.compliance_percent=100) or (p_band='below' and e.compliance_percent<100) or (p_band='unknown' and e.compliance_percent is null) or (p_band in ('0','1','2','3') and e.compliance_percent >= (case when p_band in ('0','1','2','3') then p_band::integer else -1 end)*25 and e.compliance_percent<((case when p_band in ('0','1','2','3') then p_band::integer else -1 end)+1)*25))
 and (coalesce(p_search,'')='' or position(lower(p_search) in lower(e.first_name||' '||e.last_name||' '||e.employee_code))>0)
 ), rows as (
 select e.id,e.first_name,e.last_name,e.employee_code,e.compliance_percent,e.start_date,null::date as current_due_on,null::text as document_name,to_jsonb(e) as payload from population e where p_kind='employees'
 union all
 select o.id,e.first_name,e.last_name,e.employee_code,e.compliance_percent,e.start_date,case when p_kind='renewals' then o.renewal_due_on else o.current_due_on end,o.document_name,to_jsonb(o)||jsonb_build_object('compliance_percent',e.compliance_percent,'percentage_method',e.percentage_method,'current_due_on',case when p_kind='renewals' then o.renewal_due_on else o.current_due_on end,'risk_starts_on',case when p_kind='renewals' then o.renewal_warning_on else o.risk_starts_on end) as payload
 from population e join public.employee_obligation_status o on o.employee_id=e.id where o.is_current and (p_category is null or o.category_code=p_category)
 and (p_item_state='all' or o.status_code=p_item_state or (p_item_state='outstanding' and o.status_code in ('expired','overdue','missing','awaiting_signature')))
 and ((p_kind='follow_up' and o.status_code in ('needs_review','expired','overdue','missing','awaiting_signature','due_soon'))
 or (p_kind='renewals' and o.rule_status<>'draft' and o.applicability='required' and o.renewal_due_on>=(now() at time zone 'America/Edmonton')::date and o.renewal_warning_on<=(now() at time zone 'America/Edmonton')::date+p_risk_days))
 ), sorted as (
 select *,case p_sort when 'first_name' then first_name when 'last_name' then last_name when 'employee_code' then employee_code when 'document_name' then document_name end as sort_text,
 case when p_sort='compliance_percent' then compliance_percent end as sort_number,case p_sort when 'start_date' then start_date when 'current_due_on' then current_due_on end as sort_date from rows
 ), numbered as (
 select payload,row_number() over(order by case when not p_desc then sort_text end asc nulls last,case when p_desc then sort_text end desc nulls last,case when not p_desc then sort_number end asc nulls last,case when p_desc then sort_number end desc nulls last,case when not p_desc then sort_date end asc nulls last,case when p_desc then sort_date end desc nulls last,last_name,first_name,id) as rn from sorted
 ), bounds as (select count(*) as total,least(p_page,greatest((count(*)-1)/p_page_size,0)) as page from rows)
 select jsonb_build_object('total',bounds.total,'page',bounds.page,'page_size',p_page_size,'items',coalesce((select jsonb_agg(payload order by rn) from numbered where rn>bounds.page*p_page_size and rn<=(bounds.page+1)*p_page_size),'[]'::jsonb)) into result from bounds;
 return result;
end $$;
