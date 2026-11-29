-- Prototype data model. Business rules are governed by the Google reference.
-- Only synthetic employee data is permitted in this development environment.
create table public.hire_categories(id uuid primary key default gen_random_uuid(),code text not null unique,label text not null);
create table public.employment_types(id uuid primary key default gen_random_uuid(),code text not null unique,label text not null);
create table public.document_categories(id uuid primary key default gen_random_uuid(),code text not null unique,label text not null,sort_order integer not null default 0);
create table public.employees(
 id uuid primary key default gen_random_uuid(),employee_code text not null unique,
 first_name text not null check(length(trim(first_name))>0),last_name text not null check(length(trim(last_name))>0),
 work_email text,employment_status text not null default 'active' check(employment_status in ('active','terminated','on_leave')),
 start_date date,termination_date date,hire_category_id uuid references public.hire_categories(id),employment_type_id uuid references public.employment_types(id),
 job_title text,supervisor_id uuid references public.employees(id),driver_eligibility text not null default 'unknown' check(driver_eligibility in ('driver','non_driver','unknown')),
 is_synthetic boolean not null default true check(is_synthetic),created_at timestamptz not null default now(),updated_at timestamptz not null default now(),
 check(supervisor_id is distinct from id),check(termination_date is null or start_date is null or termination_date>=start_date),
 check(work_email is null or (work_email=lower(work_email) and work_email ~ '^[^[:space:]@]+@[^[:space:]@]+$'))
);
create unique index employees_work_email_unique on public.employees(lower(work_email)) where work_email is not null;
create index employees_status_name_idx on public.employees(employment_status,last_name,first_name,id);
create index employees_hire_idx on public.employees(hire_category_id);
create index employees_employment_idx on public.employees(employment_type_id);
create index employees_supervisor_idx on public.employees(supervisor_id);
create table public.employee_credentials(id uuid primary key default gen_random_uuid(),employee_id uuid not null references public.employees(id),credential_type text not null,credential_name text not null,school_name text,earned_on date);
create index employee_credentials_employee_idx on public.employee_credentials(employee_id);
create table public.cohorts(id uuid primary key default gen_random_uuid(),code text not null unique,label text not null,description text,active boolean not null default true,created_at timestamptz not null default now());
create table public.cohort_memberships(id uuid primary key default gen_random_uuid(),cohort_id uuid not null references public.cohorts(id),employee_id uuid not null references public.employees(id),joined_on date not null default current_date,left_on date,check(left_on is null or left_on>=joined_on));
create unique index cohort_memberships_current_unique on public.cohort_memberships(cohort_id,employee_id) where left_on is null;
create index cohort_memberships_employee_idx on public.cohort_memberships(employee_id,cohort_id);
create table public.employee_scope_grants(id uuid primary key default gen_random_uuid(),user_id uuid not null references auth.users(id),employee_id uuid references public.employees(id),cohort_id uuid references public.cohorts(id),expires_at timestamptz,created_at timestamptz not null default now(),check(num_nonnulls(employee_id,cohort_id)=1),unique(user_id,employee_id),unique(user_id,cohort_id));
create index scope_employee_idx on public.employee_scope_grants(employee_id,user_id);
create index scope_cohort_idx on public.employee_scope_grants(cohort_id,user_id);
create table public.user_page_permissions(id uuid primary key default gen_random_uuid(),user_id uuid not null references auth.users(id),page_key text not null check(page_key in ('dashboard','employees','documents','reports','users','templates','cohorts','reminders')),allowed boolean not null,unique(user_id,page_key));
create table public.document_definitions(id uuid primary key default gen_random_uuid(),code text not null unique,display_name text not null,category_id uuid not null references public.document_categories(id),input_kind text check(input_kind in ('sign','submit')),source_data_type text not null default 'unknown' check(source_data_type in ('raw','tick','date','unknown')),active boolean not null default true,created_at timestamptz not null default now());
create index document_definitions_category_idx on public.document_definitions(category_id,display_name);
create table public.document_rule_versions(
 id uuid primary key default gen_random_uuid(),document_id uuid not null references public.document_definitions(id),version integer not null check(version>0),
 approval_status text not null default 'draft' check(approval_status in ('draft','approved','retired')),effective_from date,effective_until date,
 initial_due_mode text not null default 'unspecified' check(initial_due_mode in ('unspecified','before_start','start_date','offset_from_start','anniversary','manual')),
 initial_quantity integer,initial_unit text check(initial_unit in ('days','weeks','months','years')),
 initial_warning_mode text not null default 'unspecified' check(initial_warning_mode in ('unspecified','none','offset')),initial_warning_quantity integer,initial_warning_unit text check(initial_warning_unit in ('days','weeks','months','years')),
 renewal_mode text not null default 'unspecified' check(renewal_mode in ('unspecified','none','interval','expiry','manual')),renewal_quantity integer,renewal_unit text check(renewal_unit in ('days','weeks','months','years')),
 renewal_warning_mode text not null default 'unspecified' check(renewal_warning_mode in ('unspecified','none','offset')),renewal_warning_quantity integer,renewal_warning_unit text check(renewal_warning_unit in ('days','weeks','months','years')),
 calendar_basis text not null default 'unresolved' check(calendar_basis in ('calendar','fixed_days','unresolved')),
 authority_reference text not null default 'Google business and technical reference',approved_by uuid references auth.users(id),approved_at timestamptz,created_at timestamptz not null default now(),
 unique(document_id,version),unique(id,document_id),check(effective_until is null or effective_from is null or effective_until>=effective_from),
 check((initial_due_mode='offset_from_start' and initial_quantity>=0 and initial_quantity is not null and initial_unit is not null) or (initial_due_mode<>'offset_from_start' and initial_quantity is null and initial_unit is null)),
 check((initial_warning_mode='offset' and initial_warning_quantity>=0 and initial_warning_quantity is not null and initial_warning_unit is not null) or (initial_warning_mode<>'offset' and initial_warning_quantity is null and initial_warning_unit is null)),
 check((renewal_mode='interval' and renewal_quantity>0 and renewal_quantity is not null and renewal_unit is not null) or (renewal_mode<>'interval' and renewal_quantity is null and renewal_unit is null)),
 check((renewal_warning_mode='offset' and renewal_warning_quantity>=0 and renewal_warning_quantity is not null and renewal_warning_unit is not null) or (renewal_warning_mode<>'offset' and renewal_warning_quantity is null and renewal_warning_unit is null)),
 check(approval_status<>'approved' or (approved_by is not null and approved_at is not null and effective_from is not null and initial_due_mode<>'unspecified' and renewal_mode<>'unspecified' and initial_warning_mode<>'unspecified' and renewal_warning_mode<>'unspecified' and calendar_basis<>'unresolved'))
);
create index rule_approver_idx on public.document_rule_versions(approved_by);
create table public.rule_applicability(id uuid primary key default gen_random_uuid(),rule_version_id uuid not null references public.document_rule_versions(id),hire_category_id uuid references public.hire_categories(id),employment_type_id uuid references public.employment_types(id),cohort_id uuid references public.cohorts(id),driver_condition text not null default 'any' check(driver_condition in ('any','driver','non_driver')),is_required boolean not null default true);
create index applicability_rule_idx on public.rule_applicability(rule_version_id);
create index applicability_hire_idx on public.rule_applicability(hire_category_id);
create index applicability_employment_idx on public.rule_applicability(employment_type_id);
create index applicability_cohort_idx on public.rule_applicability(cohort_id);
create table public.document_templates(id uuid primary key default gen_random_uuid(),document_id uuid not null references public.document_definitions(id),label text not null,active boolean not null default true);
create index templates_document_idx on public.document_templates(document_id);
create table public.template_versions(id uuid primary key default gen_random_uuid(),template_id uuid not null references public.document_templates(id),version integer not null check(version>0),body_text text,storage_key text check(storage_key is null or storage_key like 'synthetic/%'),effective_from date,created_at timestamptz not null default now(),unique(template_id,version));
create table public.employee_obligations(
 id uuid primary key default gen_random_uuid(),employee_id uuid not null references public.employees(id),document_id uuid not null references public.document_definitions(id),rule_version_id uuid not null,
 cycle_key text not null,cycle_kind text not null default 'initial' check(cycle_kind in ('initial','renewal')),is_current boolean not null default true,
 applicability text not null default 'pending' check(applicability in ('required','not_required','pending')),applicability_reason text,required_input text check(required_input in ('sign','submit')),
 initial_due_on date,initial_warning_on date,renewal_due_on date,renewal_warning_on date,expires_on date,
 resolution text not null default 'open' check(resolution in ('open','waived')),resolution_reason text,follow_up_user_id uuid references auth.users(id),
 created_at timestamptz not null default now(),updated_at timestamptz not null default now(),
 foreign key(rule_version_id,document_id) references public.document_rule_versions(id,document_id),unique(employee_id,document_id,cycle_key),
 check(applicability<>'not_required' or nullif(trim(applicability_reason),'') is not null),check(applicability<>'required' or required_input is not null),
 check(resolution<>'waived' or nullif(trim(resolution_reason),'') is not null),
 check(initial_warning_on is null or (initial_due_on is not null and initial_warning_on<=initial_due_on)),
 check(renewal_warning_on is null or (renewal_due_on is not null and renewal_warning_on<=renewal_due_on))
);
create unique index obligations_current_unique on public.employee_obligations(employee_id,document_id) where is_current;
create index obligations_rule_document_idx on public.employee_obligations(rule_version_id,document_id);
create index obligations_document_due_idx on public.employee_obligations(document_id,initial_due_on,renewal_due_on) where is_current;
create index obligations_renewal_idx on public.employee_obligations(renewal_warning_on,renewal_due_on) where is_current;
create index obligations_followup_idx on public.employee_obligations(follow_up_user_id);
create table public.document_receipts(id uuid primary key default gen_random_uuid(),obligation_id uuid not null references public.employee_obligations(id),receipt_kind text not null check(receipt_kind in ('received','signed')),occurred_on date not null,verified_by uuid references auth.users(id),verified_at timestamptz,evidence_key text check(evidence_key is null or evidence_key like 'synthetic/%'),voided_at timestamptz,void_reason text,created_at timestamptz not null default now(),check((verified_at is null)=(verified_by is null)),check((voided_at is null)=(void_reason is null)));
create index receipts_obligation_idx on public.document_receipts(obligation_id,occurred_on desc);
create index receipts_verifier_idx on public.document_receipts(verified_by);
create table public.compliance_scoring_versions(id uuid primary key default gen_random_uuid(),code text not null,version integer not null check(version>0),approval_status text not null default 'draft' check(approval_status in ('draft','approved','retired')),definition jsonb not null default '{}',approved_by uuid references auth.users(id),approved_at timestamptz,unique(code,version),check(jsonb_typeof(definition)='object'),check(approval_status<>'approved' or (approved_by is not null and approved_at is not null)));
create index scoring_approver_idx on public.compliance_scoring_versions(approved_by);
create table public.compliance_snapshots(id uuid primary key default gen_random_uuid(),employee_id uuid not null references public.employees(id),as_of_date date not null,scoring_version_id uuid references public.compliance_scoring_versions(id),calculation_state text not null check(calculation_state in ('sample','validated')),applicable_count integer,completed_count integer,missing_count integer,sign_count integer,submit_count integer,sample_percent numeric(5,2),created_at timestamptz not null default now(),
 check((calculation_state='sample' and sample_percent between 0 and 100 and sample_percent is not null and applicable_count is null and completed_count is null and scoring_version_id is null) or
 (calculation_state='validated' and sample_percent is null and scoring_version_id is not null and applicable_count>=0 and completed_count>=0 and completed_count<=applicable_count and applicable_count is not null and completed_count is not null)),
 check(missing_count is null or missing_count>=0),check(sign_count is null or sign_count>=0),check(submit_count is null or submit_count>=0));
create index snapshots_employee_date_idx on public.compliance_snapshots(employee_id,as_of_date desc,created_at desc);
create index snapshots_scoring_idx on public.compliance_snapshots(scoring_version_id);
create table public.workbook_layouts(id uuid primary key default gen_random_uuid(),code text not null,version integer not null check(version>0),sheet_kind text not null default 'one_employee',mapping_status text not null default 'draft' check(mapping_status in ('draft','approved','retired')),mapping jsonb not null,template_sha256 text not null check(template_sha256 ~ '^[a-f0-9]{64}$'),unique(code,version));
create table public.document_import_mappings(id uuid primary key default gen_random_uuid(),layout_id uuid not null references public.workbook_layouts(id),document_id uuid not null references public.document_definitions(id),source_row integer not null check(source_row>0),source_label text not null,source_category text not null,source_rule_evidence jsonb not null default '{}',unique(layout_id,source_row));
create index import_mapping_document_idx on public.document_import_mappings(document_id);
create table public.import_batches(id uuid primary key default gen_random_uuid(),layout_id uuid not null references public.workbook_layouts(id),created_by uuid not null references auth.users(id),workbook_sha256 text not null check(workbook_sha256 ~ '^[a-f0-9]{64}$'),sheet_count integer not null check(sheet_count>0),status text not null default 'staged' check(status in ('staged','invalid','validated','committed','cancelled')),is_synthetic boolean not null default true check(is_synthetic),created_at timestamptz not null default now(),committed_at timestamptz,committed_by uuid references auth.users(id),check((status='committed')=(committed_at is not null and committed_by is not null)));
create index import_batch_layout_idx on public.import_batches(layout_id);
create index import_batch_actor_idx on public.import_batches(created_by,created_at desc);
create index import_batch_committer_idx on public.import_batches(committed_by);
create table public.import_sheet_rows(id uuid primary key default gen_random_uuid(),batch_id uuid not null references public.import_batches(id),sheet_ordinal integer not null check(sheet_ordinal>0),source_row integer not null check(source_row>=0),record_kind text not null check(record_kind in ('employee','obligation','receipt')),employee_code text,normalized_payload jsonb not null,validation_status text not null default 'pending' check(validation_status in ('pending','valid','invalid')),issues jsonb not null default '[]',unique(batch_id,sheet_ordinal,source_row,record_kind),check(jsonb_typeof(normalized_payload)='object'),check(jsonb_typeof(issues)='array'),check(validation_status<>'valid' or (employee_code is not null and jsonb_array_length(issues)=0)));
create table public.saved_report_filters(id uuid primary key default gen_random_uuid(),user_id uuid not null references auth.users(id),report_key text not null check(report_key in ('dashboard','employee_compliance','document_follow_up','renewal_forecast')),label text not null,filters jsonb not null,created_at timestamptz not null default now(),check(jsonb_typeof(filters)='object'));
create index saved_reports_user_idx on public.saved_report_filters(user_id,report_key);
create table public.reminder_preferences(id uuid primary key default gen_random_uuid(),user_id uuid not null unique references auth.users(id),due_delivery text not null default 'off' check(due_delivery in ('off','individual','daily')),browser_enabled boolean not null default false,digest_enabled boolean not null default false,digest_weekday integer check(digest_weekday between 0 and 6),digest_local_time time,digest_lookahead text not null default '1_month' check(digest_lookahead in ('2_weeks','1_month','2_months','3_months')),include_overdue boolean not null default false,time_zone text not null default 'America/Edmonton' check(time_zone='America/Edmonton'),check(not digest_enabled or (digest_weekday is not null and digest_local_time is not null)));
create table public.reminder_messages(id uuid primary key default gen_random_uuid(),recipient_id uuid not null references auth.users(id),message_kind text not null check(message_kind in ('individual','daily','weekly')),subject text not null,sender_email text,sent_at timestamptz,delivery_state text not null default 'queued' check(delivery_state in ('queued','sent','failed','skipped')),is_test boolean not null default false,previous_digest_id uuid references public.reminder_messages(id),body_snapshot jsonb not null default '{}',created_at timestamptz not null default now(),check((delivery_state='sent')=(sent_at is not null)),check(previous_digest_id is distinct from id));
create index reminder_messages_recipient_idx on public.reminder_messages(recipient_id,sent_at desc) where delivery_state='sent' and not is_test;
create index reminder_previous_idx on public.reminder_messages(previous_digest_id);
create table public.reminder_events(id uuid primary key default gen_random_uuid(),recipient_id uuid not null references auth.users(id),obligation_id uuid not null references public.employee_obligations(id),message_id uuid references public.reminder_messages(id),channel text not null check(channel in ('email','browser')),event_kind text not null check(event_kind in ('initial_warning','initial_due','renewal_warning','renewal_due','weekly_digest')),event_date date not null,delivery_state text not null default 'queued' check(delivery_state in ('queued','sent','failed','skipped','seen')),is_test boolean not null default false,created_at timestamptz not null default now());
create unique index reminder_production_dedup on public.reminder_events(recipient_id,obligation_id,channel,event_kind,event_date) where not is_test;
create index reminder_events_obligation_idx on public.reminder_events(obligation_id);
create index reminder_events_message_idx on public.reminder_events(message_id);
create table public.compliance_audit_events(id bigint generated always as identity primary key,actor_id uuid references auth.users(id) on delete set null,entity_table text not null,entity_id text not null,operation text not null check(operation in ('INSERT','UPDATE','DELETE')),changed_fields text[] not null default '{}',created_at timestamptz not null default now());
create index compliance_audit_actor_idx on public.compliance_audit_events(actor_id,created_at desc);
create index compliance_audit_entity_idx on public.compliance_audit_events(entity_table,entity_id,created_at desc);

-- All access starts with the existing verified OAuth/session gate.
create function private.app_role() returns text language sql stable security definer set search_path='' as $$ select role from private.current_app_access() $$;
revoke all on function private.app_role() from public,anon;
grant execute on function private.app_role() to authenticated;
create function private.is_data_admin() returns boolean language sql stable security definer set search_path='' as $$ select coalesce((select private.app_role()) in ('super_admin','admin'),false) $$;
revoke all on function private.is_data_admin() from public,anon;
grant execute on function private.is_data_admin() to authenticated;
create function private.can_access_page(target_page text) returns boolean language sql stable security definer set search_path='' as $$
 select case when (select auth.uid()) is null or (select private.app_role()) is null then false
 when (select private.app_role())='super_admin' then true
 when target_page='users' then false
 else coalesce((select allowed from public.user_page_permissions where user_id=(select auth.uid()) and page_key=target_page),
 case when (select private.app_role())='admin' then true when (select private.app_role())='manager' then target_page in ('dashboard','employees','documents','reports','templates','cohorts','reminders') else target_page in ('dashboard','reports') end) end
$$;
revoke all on function private.can_access_page(text) from public,anon;
grant execute on function private.can_access_page(text) to authenticated;
create function private.can_read_employee(target_employee uuid) returns boolean language sql stable security definer set search_path='' as $$
 select case when (select auth.uid()) is null or (select private.app_role()) is null then false
 when (select private.is_data_admin()) then true else exists(
 select 1 from public.employee_scope_grants s where s.user_id=(select auth.uid()) and (s.expires_at is null or s.expires_at>now()) and
 (s.employee_id=target_employee or exists(select 1 from public.cohort_memberships c where c.cohort_id=s.cohort_id and c.employee_id=target_employee and c.joined_on<=(now() at time zone 'America/Edmonton')::date and (c.left_on is null or c.left_on>(now() at time zone 'America/Edmonton')::date)))) end
$$;
revoke all on function private.can_read_employee(uuid) from public,anon;
grant execute on function private.can_read_employee(uuid) to authenticated;
create function private.can_write_employee(target_employee uuid) returns boolean language sql stable security definer set search_path='' as $$
 select (select private.is_data_admin()) or ((select private.app_role())='manager' and private.can_read_employee(target_employee))
$$;
revoke all on function private.can_write_employee(uuid) from public,anon;
grant execute on function private.can_write_employee(uuid) to authenticated;

create function private.audit_compliance_change() returns trigger language plpgsql security definer set search_path='' as $$
declare fields text[];
begin
 if tg_op='UPDATE' then
  select coalesce(array_agg(n.key order by n.key),'{}') into fields from jsonb_each(to_jsonb(new)) n where n.value is distinct from to_jsonb(old)->n.key;
  if cardinality(fields)=0 then return new; end if;
 else select array_agg(key order by key) into fields from jsonb_object_keys(case when tg_op='DELETE' then to_jsonb(old) else to_jsonb(new) end) key; end if;
 insert into public.compliance_audit_events(actor_id,entity_table,entity_id,operation,changed_fields)
 values((select auth.uid()),tg_table_name,coalesce(case when tg_op='DELETE' then to_jsonb(old)->>'id' else to_jsonb(new)->>'id' end,''),tg_op,fields);
 if tg_op='DELETE' then return old; else return new; end if;
end $$;
revoke all on function private.audit_compliance_change() from public,anon,authenticated;
create function private.guard_rule_version() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if tg_op='UPDATE' and old.approval_status in ('approved','retired') then
  if (to_jsonb(new)-'approval_status'-'effective_until') is distinct from (to_jsonb(old)-'approval_status'-'effective_until') or new.approval_status='draft' or (old.approval_status='retired' and new.approval_status<>'retired')
  then raise exception 'Create a new version to change an approved rule'; end if;
 end if;
 if new.approval_status='approved' then
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(new.document_id::text,0));
  if exists(select 1 from public.document_rule_versions r where r.document_id=new.document_id and r.id<>new.id and r.approval_status='approved' and daterange(r.effective_from,r.effective_until,'[)') && daterange(new.effective_from,new.effective_until,'[)')) then raise exception 'Approved rule effective dates overlap'; end if;
 end if;
 return new;
end $$;
revoke all on function private.guard_rule_version() from public,anon;
grant execute on function private.guard_rule_version() to authenticated;
create trigger guard_rule_version before insert or update on public.document_rule_versions for each row execute function private.guard_rule_version();
create function private.guard_snapshot() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if new.calculation_state='validated' and not exists(select 1 from public.compliance_scoring_versions s where s.id=new.scoring_version_id and s.approval_status='approved') then raise exception 'An approved scoring version is required'; end if;
 return new;
end $$;
revoke all on function private.guard_snapshot() from public,anon;
grant execute on function private.guard_snapshot() to authenticated;
create trigger guard_snapshot before insert or update on public.compliance_snapshots for each row execute function private.guard_snapshot();

-- RLS applies to both direct API requests and the security-invoker reporting views.
do $$
declare t text;
begin
 foreach t in array array['hire_categories','employment_types','document_categories','employees','employee_credentials','cohorts','cohort_memberships','employee_scope_grants','user_page_permissions','document_definitions','document_rule_versions','rule_applicability','document_templates','template_versions','employee_obligations','document_receipts','compliance_scoring_versions','compliance_snapshots','workbook_layouts','document_import_mappings','import_batches','import_sheet_rows','saved_report_filters','reminder_preferences','reminder_messages','reminder_events','compliance_audit_events'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on public.%I from anon, authenticated',t);
  execute format('grant select on public.%I to authenticated',t);
  if t<>'compliance_audit_events' then
   execute format('create trigger audit_change after insert or update or delete on public.%I for each row execute function private.audit_compliance_change()',t);
  end if;
 end loop;
 foreach t in array array['hire_categories','employment_types','document_categories','cohorts','document_definitions','document_rule_versions','rule_applicability','document_templates','template_versions','compliance_scoring_versions','workbook_layouts','document_import_mappings'] loop
  execute format('create policy read_catalog on public.%I for select to authenticated using ((select private.app_role()) is not null)',t);
  execute format('grant insert,update on public.%I to authenticated',t);
  execute format('create policy insert_catalog on public.%I for insert to authenticated with check ((select private.is_data_admin()))',t);
  execute format('create policy update_catalog on public.%I for update to authenticated using ((select private.is_data_admin())) with check ((select private.is_data_admin()))',t);
 end loop;
 foreach t in array array['employees','employee_credentials','cohort_memberships','employee_obligations','compliance_snapshots'] loop
  execute format('create policy read_scoped_employee on public.%I for select to authenticated using (private.can_read_employee(%I))',t,case when t='employees' then 'id' else 'employee_id' end);
  execute format('grant insert,update on public.%I to authenticated',t);
  execute format('create policy insert_employee_data on public.%I for insert to authenticated with check (%s)',t,case when t in ('employees','compliance_snapshots','cohort_memberships') then '(select private.is_data_admin())' else 'private.can_write_employee(employee_id)' end);
  execute format('create policy update_employee_data on public.%I for update to authenticated using (%s) with check (%s)',t,case when t in ('compliance_snapshots','cohort_memberships') then '(select private.is_data_admin())' else 'private.can_write_employee('||case when t='employees' then 'id' else 'employee_id' end||')' end,case when t in ('compliance_snapshots','cohort_memberships') then '(select private.is_data_admin())' else 'private.can_write_employee('||case when t='employees' then 'id' else 'employee_id' end||')' end);
 end loop;
end $$;
create policy read_scope on public.employee_scope_grants for select to authenticated using ((select private.app_role())='super_admin' or (user_id=(select auth.uid()) and (select private.app_role()) is not null));
create policy read_page_access on public.user_page_permissions for select to authenticated using ((select private.app_role())='super_admin' or (user_id=(select auth.uid()) and (select private.app_role()) is not null));
grant insert,update on public.employee_scope_grants,public.user_page_permissions to authenticated;
create policy create_scope on public.employee_scope_grants for insert to authenticated with check ((select private.app_role())='super_admin');
create policy change_scope on public.employee_scope_grants for update to authenticated using ((select private.app_role())='super_admin') with check ((select private.app_role())='super_admin');
create policy create_page_access on public.user_page_permissions for insert to authenticated with check ((select private.app_role())='super_admin');
create policy change_page_access on public.user_page_permissions for update to authenticated using ((select private.app_role())='super_admin') with check ((select private.app_role())='super_admin');
create policy read_receipt on public.document_receipts for select to authenticated using (exists(select 1 from public.employee_obligations o where o.id=obligation_id and private.can_read_employee(o.employee_id)));
grant insert,update on public.document_receipts to authenticated;
create policy create_receipt on public.document_receipts for insert to authenticated with check (exists(select 1 from public.employee_obligations o where o.id=obligation_id and private.can_write_employee(o.employee_id)) and (verified_by is null or verified_by=(select auth.uid())));
create policy change_receipt on public.document_receipts for update to authenticated using (exists(select 1 from public.employee_obligations o where o.id=obligation_id and private.can_write_employee(o.employee_id))) with check (exists(select 1 from public.employee_obligations o where o.id=obligation_id and private.can_write_employee(o.employee_id)) and (verified_by is null or verified_by=(select auth.uid())));
create policy read_import_batch on public.import_batches for select to authenticated using ((select private.is_data_admin()));
create policy read_import_rows on public.import_sheet_rows for select to authenticated using ((select private.is_data_admin()));
-- No client permission to mark batches validated/committed; a checked import transaction is future work.
grant insert(layout_id,created_by,workbook_sha256,sheet_count,is_synthetic) on public.import_batches to authenticated;
create policy stage_batch on public.import_batches for insert to authenticated with check ((select private.is_data_admin()) and created_by=(select auth.uid()) and status='staged');
grant insert(batch_id,sheet_ordinal,source_row,record_kind,employee_code,normalized_payload) on public.import_sheet_rows to authenticated;
create policy stage_rows on public.import_sheet_rows for insert to authenticated with check ((select private.is_data_admin()) and exists(select 1 from public.import_batches b where b.id=batch_id and b.status='staged' and b.created_by=(select auth.uid())));
grant insert,update on public.saved_report_filters,public.reminder_preferences to authenticated;
create policy read_own_report on public.saved_report_filters for select to authenticated using (user_id=(select auth.uid()) and (select private.can_access_page('reports')));
create policy create_own_report on public.saved_report_filters for insert to authenticated with check (user_id=(select auth.uid()) and (select private.can_access_page('reports')));
create policy change_own_report on public.saved_report_filters for update to authenticated using (user_id=(select auth.uid()) and (select private.can_access_page('reports'))) with check (user_id=(select auth.uid()) and (select private.can_access_page('reports')));
create policy read_own_preferences on public.reminder_preferences for select to authenticated using (user_id=(select auth.uid()) and (select private.can_access_page('reminders')));
create policy create_own_preferences on public.reminder_preferences for insert to authenticated with check (user_id=(select auth.uid()) and (select private.can_access_page('reminders')));
create policy change_own_preferences on public.reminder_preferences for update to authenticated using (user_id=(select auth.uid()) and (select private.can_access_page('reminders'))) with check (user_id=(select auth.uid()) and (select private.can_access_page('reminders')));
create policy read_sent_mail on public.reminder_messages for select to authenticated using (delivery_state='sent' and not is_test and ((select private.app_role())='super_admin' or (recipient_id=(select auth.uid()) and (select private.app_role())='admin')));
create policy read_browser_queue on public.reminder_events for select to authenticated using (recipient_id=(select auth.uid()) and channel='browser' and (select private.can_access_page('reminders')) and exists(select 1 from public.employee_obligations o where o.id=obligation_id and private.can_read_employee(o.employee_id)));
create policy read_audit on public.compliance_audit_events for select to authenticated using ((select private.app_role())='super_admin');

create view public.employee_obligation_status with (security_invoker=true) as
 select o.*,d.code as document_code,d.display_name as document_name,c.code as category_code,c.label as category_name,r.approval_status as rule_status,
 e.first_name,e.last_name,e.employee_code,
 receipts.received_on,receipts.signed_on,
 case when o.required_input='sign' then receipts.signed_on is not null else receipts.received_on is not null end as has_verified_completion,
 case when o.cycle_kind='renewal' then o.renewal_due_on else o.initial_due_on end as current_due_on,
 case when o.cycle_kind='renewal' then o.renewal_warning_on else o.initial_warning_on end as risk_starts_on,
 case
  when o.applicability='not_required' or o.resolution='waived' then 'not_applicable'
  when o.applicability='pending' or r.approval_status='draft' then 'needs_review'
  when o.expires_on < (now() at time zone 'America/Edmonton')::date then 'expired'
  when (o.required_input='sign' and receipts.signed_on is not null) or (o.required_input='submit' and receipts.received_on is not null) then
   case when o.renewal_warning_on <= (now() at time zone 'America/Edmonton')::date and o.renewal_due_on >= (now() at time zone 'America/Edmonton')::date then 'due_soon' else 'complete' end
  when coalesce(case when o.cycle_kind='renewal' then o.renewal_due_on else o.initial_due_on end,'infinity'::date) < (now() at time zone 'America/Edmonton')::date then 'overdue'
  when coalesce(case when o.cycle_kind='renewal' then o.renewal_warning_on else o.initial_warning_on end,'infinity'::date) <= (now() at time zone 'America/Edmonton')::date then 'due_soon'
  when o.required_input='sign' then 'awaiting_signature' else 'missing' end as status_code
 from public.employee_obligations o join public.employees e on e.id=o.employee_id
 join public.document_definitions d on d.id=o.document_id join public.document_categories c on c.id=d.category_id
 join public.document_rule_versions r on r.id=o.rule_version_id
 left join lateral(select max(x.occurred_on) filter(where x.receipt_kind='received') as received_on,max(x.occurred_on) filter(where x.receipt_kind='signed') as signed_on from public.document_receipts x where x.obligation_id=o.id and x.verified_at is not null and x.voided_at is null) receipts on true;
create view public.employee_compliance_summary with (security_invoker=true) as
 select e.*,h.code as hire_category_code,h.label as hire_category,t.label as employment_type,
 coalesce(stats.applicable_count,0) as recorded_applicable_count,coalesce(stats.completed_count,0) as recorded_completed_count,coalesce(stats.outstanding_count,0) as outstanding_count,coalesce(stats.review_count,0) as review_count,
 coalesce(stats.sign_count,0) as signatures_needed,coalesce(stats.submit_count,0) as submissions_needed,
 snapshot.calculation_state as percentage_method,snapshot.as_of_date as snapshot_date,
 case when snapshot.calculation_state='sample' then snapshot.sample_percent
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
 left join public.compliance_scoring_versions scoring on scoring.id=snapshot.scoring_version_id;
create view public.employee_document_matrix with (security_invoker=true) as
 select e.id as employee_id,e.employee_code,d.id as document_id,d.code as document_code,d.display_name,c.code as category_code,
 o.id as obligation_id,coalesce(o.status_code,'not_assessed') as status_code,o.required_input,o.current_due_on,o.risk_starts_on,o.rule_status
 from public.employees e cross join public.document_definitions d join public.document_categories c on c.id=d.category_id
 left join public.employee_obligation_status o on o.employee_id=e.id and o.document_id=d.id and o.is_current where d.active;
create view public.renewal_forecast with (security_invoker=true) as
 select o.* from public.employee_obligation_status o where o.is_current and o.applicability='required' and o.renewal_due_on is not null and o.renewal_due_on>=(now() at time zone 'America/Edmonton')::date;
create view public.sent_reminder_history with (security_invoker=true) as
 select id,recipient_id,subject,sender_email,sent_at,body_snapshot,previous_digest_id from public.reminder_messages where delivery_state='sent' and not is_test;
revoke all on public.employee_obligation_status,public.employee_compliance_summary,public.employee_document_matrix,public.renewal_forecast,public.sent_reminder_history from anon;
grant select on public.employee_obligation_status,public.employee_compliance_summary,public.employee_document_matrix,public.renewal_forecast,public.sent_reminder_history to authenticated;
create function public.get_dashboard_overview(p_status text default 'active',p_hire_code text default null,p_cohort_code text default null,p_risk_days integer default 30)
returns jsonb language plpgsql stable security invoker set search_path='' as $$
declare result jsonb;
begin
 if not (select private.can_access_page('dashboard')) then raise exception 'Dashboard access denied' using errcode='42501'; end if;
 if p_status not in ('all','active','terminated','on_leave') or p_status is null or p_risk_days is null or p_risk_days<0 or p_risk_days>365 then raise exception 'Invalid dashboard filters'; end if;
 with population as (
 select e.* from public.employee_compliance_summary e where (p_status='all' or e.employment_status=p_status) and (p_hire_code is null or e.hire_category_code=p_hire_code)
 and (p_cohort_code is null or exists(select 1 from public.cohort_memberships cm join public.cohorts c on c.id=cm.cohort_id where cm.employee_id=e.id and c.code=p_cohort_code and cm.joined_on<=(now() at time zone 'America/Edmonton')::date and (cm.left_on is null or cm.left_on>(now() at time zone 'America/Edmonton')::date)))
 ), items as (select o.* from public.employee_obligation_status o join population p on p.id=o.employee_id where o.is_current),
 pie as (select case when compliance_percent=100 then 'fully_compliant' when compliance_percent<100 then 'incomplete' else 'not_assessed' end as label,count(*) as value from population group by 1),
 bands as (select case when compliance_percent is null then 'not_assessed' when compliance_percent=100 then '100%' when compliance_percent<25 then '0–24%' when compliance_percent<50 then '25–49%' when compliance_percent<75 then '50–74%' else '75–99%' end as label,count(*) as value from population group by 1),
 categories as (select category_code,category_name,count(*) filter(where status_code in ('expired','overdue','missing','awaiting_signature')) as outstanding,count(*) filter(where status_code='due_soon') as due_soon,count(*) filter(where status_code='needs_review') as needs_review,count(*) filter(where status_code='complete') as complete from items group by category_code,category_name),
 upcoming as (select * from items where applicability='required' and renewal_due_on>=(now() at time zone 'America/Edmonton')::date and renewal_warning_on<=(now() at time zone 'America/Edmonton')::date+p_risk_days),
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
revoke all on function public.get_dashboard_overview(text,text,text,integer) from public,anon;
grant execute on function public.get_dashboard_overview(text,text,text,integer) to authenticated;
