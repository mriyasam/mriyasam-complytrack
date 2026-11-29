create table private.employee_master_sources(id uuid primary key default gen_random_uuid(),workbook_sha256 text not null,source_row integer not null,employee_id uuid not null references public.employees(id),payload jsonb not null,imported_at timestamptz not null default now(),unique(workbook_sha256,source_row));
alter table private.employee_master_sources enable row level security;
revoke all on private.employee_master_sources from public,anon,authenticated;
create index employee_master_employee_idx on private.employee_master_sources(employee_id);
