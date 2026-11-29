-- Real workbook import authorized for the existing region on 12 November 2026.
alter table public.employees drop constraint employees_is_synthetic_check;
alter table public.employees drop constraint employees_last_name_check;
alter table public.employees add column archived_at timestamptz;
create table private.workbook_imports(id uuid primary key default gen_random_uuid(),workbook_sha256 text not null unique,sheet_count integer not null,status text not null default 'staged' check(status in ('staged','committed')),imported_at timestamptz not null default now());
create table private.employee_workbook_sources(id uuid primary key default gen_random_uuid(),import_id uuid not null references private.workbook_imports(id),employee_id uuid not null references public.employees(id),sheet_ordinal integer not null,payload jsonb not null,unique(import_id,sheet_ordinal));
alter table private.workbook_imports enable row level security;
alter table private.employee_workbook_sources enable row level security;
revoke all on private.workbook_imports,private.employee_workbook_sources from public,anon,authenticated;
create table public.employee_workbook_items(id uuid primary key default gen_random_uuid(),employee_id uuid not null references public.employees(id),document_id uuid references public.document_definitions(id),source_row integer not null,label text not null,category text not null,initial_due jsonb,received jsonb,renewal_period jsonb,renewal_due jsonb,notes jsonb,unique(employee_id,source_row));
create index workbook_items_employee_idx on public.employee_workbook_items(employee_id);
create index workbook_items_document_idx on public.employee_workbook_items(document_id);
alter table public.employee_workbook_items enable row level security;
revoke all on public.employee_workbook_items from public,anon,authenticated;
grant select on public.employee_workbook_items to authenticated;
create policy read_workbook_items on public.employee_workbook_items for select to authenticated using(employee_id=any((select private.readable_employee_ids())::uuid[]));
-- Hide archived synthetic fixtures from all employee-driven queries and direct reads.
create or replace function private.readable_employee_ids() returns uuid[] language plpgsql stable security definer set search_path='' as $$
declare actor uuid:=auth.uid(); actor_role text; result uuid[];
begin
 select a.role into actor_role from private.current_app_access() a;
 if actor is null or actor_role is null then return '{}'::uuid[]; end if;
 if actor_role in ('super_admin','admin') then
  select coalesce(array_agg(id),'{}'::uuid[]) into result from public.employees where archived_at is null;
 else
  select coalesce(array_agg(distinct e.id),'{}'::uuid[]) into result from public.employees e join public.employee_scope_grants s on s.user_id=actor
  and (s.expires_at is null or s.expires_at>now()) and (s.employee_id=e.id or exists(select 1 from public.cohort_memberships c where c.cohort_id=s.cohort_id and c.employee_id=e.id and c.joined_on<=(now() at time zone 'America/Edmonton')::date and (c.left_on is null or c.left_on>(now() at time zone 'America/Edmonton')::date))) where e.archived_at is null;
 end if; return result;
end $$;
create or replace function public.update_employee_profile(p_id uuid,p_first text,p_last text,p_job text,p_start date,p_credential_id uuid default null,p_degree text default '',p_school text default '') returns void language plpgsql security invoker set search_path='' as $$
begin
 if not private.can_access_page('employees') or not private.can_write_employee(p_id) then raise exception 'Employee edit denied' using errcode='42501';end if;
 if length(trim(p_first))=0 or length(p_first)>150 or length(p_last)>250 or length(p_job)>500 or length(p_degree)>1000 or length(p_school)>1000 then raise exception 'Invalid profile';end if;
 update public.employees set first_name=trim(p_first),last_name=upper(trim(p_last)),job_title=nullif(trim(p_job),''),start_date=p_start,updated_at=now() where id=p_id and archived_at is null;
 if not found then raise exception 'Employee unavailable';end if;
 if p_credential_id is not null then
  update public.employee_credentials set credential_name=trim(p_degree),school_name=nullif(trim(p_school),'') where id=p_credential_id and employee_id=p_id and credential_type='education';
  if not found then raise exception 'Credential unavailable';end if;
 elsif nullif(trim(p_degree),'') is not null or nullif(trim(p_school),'') is not null then
  insert into public.employee_credentials(employee_id,credential_type,credential_name,school_name) values(p_id,'education',trim(p_degree),nullif(trim(p_school),''));
 end if;
end $$;
revoke all on function public.update_employee_profile(uuid,text,text,text,date,uuid,text,text) from public,anon;
grant execute on function public.update_employee_profile(uuid,text,text,text,date,uuid,text,text) to authenticated;
create or replace function public.save_document_template(p_document uuid,p_label text,p_body text,p_template uuid default null) returns uuid language plpgsql security invoker set search_path='' as $$
declare target uuid; next_version integer;
begin
 if not private.can_access_page('templates') or not private.is_data_admin() then raise exception 'Template edit denied' using errcode='42501';end if;
 if length(trim(p_label))=0 or length(p_label)>250 or length(p_body)>100000 then raise exception 'Invalid template';end if;
 if p_template is null then insert into public.document_templates(document_id,label) values(p_document,trim(p_label)) returning id into target;
 else select id into target from public.document_templates where id=p_template for update;
 if target is null then raise exception 'Template unavailable';end if;
 update public.document_templates set label=trim(p_label) where id=target;
 end if;
 select coalesce(max(version),0)+1 into next_version from public.template_versions where template_id=target;
 insert into public.template_versions(template_id,version,body_text,effective_from) values(target,next_version,p_body,(now() at time zone 'America/Edmonton')::date);
 return target;
end $$;
revoke all on function public.save_document_template(uuid,text,text,uuid) from public,anon;
grant execute on function public.save_document_template(uuid,text,text,uuid) to authenticated;
