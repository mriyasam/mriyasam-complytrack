create or replace view public.employee_compliance_summary with (security_invoker=true) as
 select e.id,e.employee_code,e.first_name,e.last_name,e.work_email,e.employment_status,e.start_date,e.termination_date,e.hire_category_id,e.employment_type_id,e.job_title,e.supervisor_id,e.driver_eligibility,e.is_synthetic,e.created_at,e.updated_at,h.code as hire_category_code,h.label as hire_category,t.label as employment_type,
 coalesce(wb.applicable_count,stats.applicable_count,0) as recorded_applicable_count,coalesce(wb.completed_count,stats.completed_count,0) as recorded_completed_count,coalesce(wb.outstanding_count,stats.outstanding_count,0) as outstanding_count,coalesce(wb.review_count,stats.review_count,0) as review_count,
 coalesce(stats.sign_count,0) as signatures_needed,coalesce(stats.submit_count,0) as submissions_needed,
 case when wb.employee_id is not null then 'calculated' else snapshot.calculation_state end as percentage_method,snapshot.as_of_date as snapshot_date,
 case when wb.employee_id is not null and wb.applicable_count>0 then round(100.0*wb.completed_count/wb.applicable_count,2) when snapshot.calculation_state='sample' then snapshot.sample_percent
 when scoring.approval_status in ('approved','retired') and snapshot.applicable_count>0 then round(100.0*snapshot.completed_count/snapshot.applicable_count,2)
 else null end as compliance_percent
 from public.employees e left join public.hire_categories h on h.id=e.hire_category_id left join public.employment_types t on t.id=e.employment_type_id
 left join lateral(select count(*) filter(where o.applicability='required') as applicable_count,
 count(*) filter(where o.applicability='required' and o.has_verified_completion) as completed_count,
 count(*) filter(where o.status_code in ('expired','overdue','missing','awaiting_signature','due_soon')) as outstanding_count,
 count(*) filter(where o.status_code='needs_review') as review_count,
 count(*) filter(where o.applicability='required' and not o.has_verified_completion and o.required_input='sign') as sign_count,
 count(*) filter(where o.applicability='required' and not o.has_verified_completion and o.required_input='submit') as submit_count
 from public.employee_obligation_status o where o.employee_id=e.id and o.is_current) stats on true
 left join lateral(select s.* from public.compliance_snapshots s where s.employee_id=e.id and s.as_of_date<=(now() at time zone 'America/Edmonton')::date order by s.as_of_date desc,s.created_at desc,s.id desc limit 1) snapshot on true
 left join public.workbook_employee_summary wb on wb.employee_id=e.id
 left join public.compliance_scoring_versions scoring on scoring.id=snapshot.scoring_version_id;
insert into public.compliance_scoring_versions(code,version,approval_status,approved_by,approved_at,definition)
select 'current_included_requirements',1,'approved',id,now(),'{"denominator":"all active, included document requirements except employee-specific N/A","complete":"received evidence that is not expired","unknown":"included, incomplete, needs review","flag0":"absent sheet document added as incomplete and needs review","continuing_education":"excluded and locked for now","calculation":"100 * complete / applicable, rounded to 2 decimal places"}'::jsonb from auth.users where lower(email)='mohamed@bridgewayconnections.ca';
