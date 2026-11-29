create function public.get_dashboard_snapshot(p_status text default 'active',p_hire_code text default null,p_cohort_code text default null,p_risk_days integer default 30,p_band text default 'all',p_search text default '')
returns jsonb language plpgsql stable security invoker set search_path='' as $$
declare result jsonb;
begin
 if not (select private.can_access_page('dashboard')) then raise exception 'Dashboard access denied' using errcode='42501'; end if;
 if p_band is null or p_band not in ('all','100','below','unknown','0','1','2','3') then raise exception 'Invalid compliance band'; end if;
 if p_status not in ('all','active','terminated','on_leave') or p_status is null or p_risk_days is null or p_risk_days<0 or p_risk_days>365 then raise exception 'Invalid dashboard filters'; end if;
 with population as (
 select e.* from public.employee_compliance_summary e where (p_status='all' or e.employment_status=p_status) and (p_hire_code is null or e.hire_category_code=p_hire_code)
 and (p_cohort_code is null or exists(select 1 from public.cohort_memberships cm join public.cohorts c on c.id=cm.cohort_id where cm.employee_id=e.id and c.code=p_cohort_code and cm.joined_on<=(now() at time zone 'America/Edmonton')::date and (cm.left_on is null or cm.left_on>(now() at time zone 'America/Edmonton')::date)))
 and (p_band='all' or (p_band='100' and e.compliance_percent=100) or (p_band='below' and e.compliance_percent<100) or (p_band='unknown' and e.compliance_percent is null) or (p_band in ('0','1','2','3') and e.compliance_percent>=(case when p_band in ('0','1','2','3') then p_band::integer else -1 end)*25 and e.compliance_percent<((case when p_band in ('0','1','2','3') then p_band::integer else -1 end)+1)*25)) and (coalesce(p_search,'')='' or position(lower(p_search) in lower(e.first_name||' '||e.last_name||' '||e.employee_code))>0)
 ), items as (select o.* from public.employee_obligation_status o join population p on p.id=o.employee_id where o.is_current),
 pie as (select case when compliance_percent=100 then 'fully_compliant' when compliance_percent<100 then 'incomplete' else 'not_assessed' end as label,count(*) as value from population group by 1),
 bands as (select case when compliance_percent is null then 'not_assessed' when compliance_percent=100 then '100%' when compliance_percent<25 then '0–24%' when compliance_percent<50 then '25–49%' when compliance_percent<75 then '50–74%' else '75–99%' end as label,count(*) as value from population group by 1),
 categories as (select category_code,category_name,count(*) filter(where status_code in ('expired','overdue','missing','awaiting_signature')) as outstanding,count(*) filter(where status_code='due_soon') as due_soon,count(*) filter(where status_code='needs_review') as needs_review,count(*) filter(where status_code='complete') as complete from items group by category_code,category_name),
 upcoming as (select * from items where rule_status<>'draft' and applicability='required' and renewal_due_on>=(now() at time zone 'America/Edmonton')::date and renewal_warning_on<=(now() at time zone 'America/Edmonton')::date+p_risk_days),
 weeks as (select date_trunc('week',renewal_due_on::timestamp)::date as week_start,count(*) as obligations,count(distinct employee_id) as employees from upcoming group by 1)
 select jsonb_build_object(
 'data_mode','synthetic_prototype','as_of_date',(now() at time zone 'America/Edmonton')::date,
 'filters',jsonb_build_object('status',p_status,'hire_category',p_hire_code,'cohort',p_cohort_code,'risk_days',p_risk_days),
 'totals',jsonb_build_object('employees',(select count(*) from population),'fully_compliant',(select count(*) from population where compliance_percent=100),'not_assessed',(select count(*) from population where compliance_percent is null),'sample_percentages',(select count(*) from population where percentage_method='sample'),'average_employee_percentage',(select round(avg(compliance_percent),2) from population),'outstanding_obligations',(select count(*) from items where status_code in ('expired','overdue','missing','awaiting_signature')),'obligations_needing_review',(select count(*) from items where status_code='needs_review'),'signatures_needed',(select coalesce(sum(signatures_needed),0) from population),'employees_at_risk',(select count(distinct employee_id) from upcoming),'upcoming_renewals',(select count(*) from upcoming)),
 'compliance_pie',coalesce((select jsonb_agg(to_jsonb(pie) order by label) from pie),'[]'::jsonb),
 'compliance_bars',coalesce((select jsonb_agg(to_jsonb(bands) order by label) from bands),'[]'::jsonb),
 'employment_status_pie',coalesce((select jsonb_agg(jsonb_build_object('label',status,'value',n)) from (select employment_status as status,count(*) as n from population group by 1) x),'[]'::jsonb),
 'document_category_bars',coalesce((select jsonb_agg(to_jsonb(categories) order by category_name) from categories),'[]'::jsonb),
 'renewal_week_bars',coalesce((select jsonb_agg(to_jsonb(weeks) order by week_start) from weeks),'[]'::jsonb)
 ) into result;
 return result;
end $$;

revoke all on function public.get_dashboard_snapshot(text,text,text,integer,text,text) from public,anon;
grant execute on function public.get_dashboard_snapshot(text,text,text,integer,text,text) to authenticated;

create or replace function public.get_dashboard_overview(p_status text default 'active',p_hire_code text default null,p_cohort_code text default null,p_risk_days integer default 30)
returns jsonb language sql stable security invoker set search_path='' as $$
 select public.get_dashboard_snapshot(p_status,p_hire_code,p_cohort_code,p_risk_days,'all','')
$$;
create function public.get_page_access() returns jsonb language sql stable security invoker set search_path='' as $$
 select coalesce(jsonb_object_agg(k,private.can_access_page(k)),'{}'::jsonb) from unnest(array['dashboard','employees','documents','reports','users','templates','cohorts','reminders']) k
$$;
revoke all on function public.get_page_access() from public,anon;
grant execute on function public.get_page_access() to authenticated;

create function public.list_compliance_rows(p_kind text default 'employees',p_status text default 'active',p_hire_code text default null,p_cohort_code text default null,p_band text default 'all',p_search text default '',p_item_state text default 'all',p_category text default null,p_risk_days integer default 30,p_page integer default 0,p_page_size integer default 10,p_sort text default 'last_name',p_desc boolean default false)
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
 select o.id,e.first_name,e.last_name,e.employee_code,e.compliance_percent,e.start_date,o.current_due_on,o.document_name,to_jsonb(o)||jsonb_build_object('compliance_percent',e.compliance_percent,'percentage_method',e.percentage_method) as payload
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
revoke all on function public.list_compliance_rows(text,text,text,text,text,text,text,text,integer,integer,integer,text,boolean) from public,anon;
grant execute on function public.list_compliance_rows(text,text,text,text,text,text,text,text,integer,integer,integer,text,boolean) to authenticated;
