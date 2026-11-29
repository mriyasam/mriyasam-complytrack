create function public.create_document_definition(p_name text,p_category uuid,p_input text default null) returns uuid language plpgsql security invoker set search_path='' as $$
declare target uuid;
begin
 if not private.is_data_admin() or not private.can_access_page('documents') then raise exception 'Document creation denied' using errcode='42501';end if;
 if length(trim(p_name))=0 or length(p_name)>250 or exists(select 1 from public.document_definitions where lower(display_name)=lower(trim(p_name))) then raise exception 'Invalid or duplicate document name';end if;
 insert into public.document_definitions(code,display_name,category_id,input_kind) values('custom_'||replace(gen_random_uuid()::text,'-',''),trim(p_name),p_category,p_input) returning id into target;
 insert into public.document_rule_versions(document_id,version) values(target,1);
 perform public.add_missing_employee_requirements();
 return target;
end $$;
revoke all on function public.create_document_definition(text,uuid,text) from public,anon;
grant execute on function public.create_document_definition(text,uuid,text) to authenticated;
create function public.save_document_rule_draft(p_document uuid,p_values jsonb) returns integer language plpgsql security invoker set search_path='' as $$
declare next_version integer;
begin
 if not private.is_data_admin() or not private.can_access_page('documents') then raise exception 'Rule edit denied' using errcode='42501';end if;
 perform id from public.document_definitions where id=p_document for update;
 if not found then raise exception 'Document unavailable';end if;
 select coalesce(max(version),0)+1 into next_version from public.document_rule_versions where document_id=p_document;
 insert into public.document_rule_versions(document_id,version,initial_due_mode,initial_quantity,initial_unit,initial_warning_mode,initial_warning_quantity,initial_warning_unit,renewal_mode,renewal_quantity,renewal_unit,renewal_warning_mode,renewal_warning_quantity,renewal_warning_unit,calendar_basis,effective_from,authority_reference)
 values(p_document,next_version,p_values->>'initial_due_mode',nullif(p_values->>'initial_quantity','')::integer,nullif(p_values->>'initial_unit',''),p_values->>'initial_warning_mode',nullif(p_values->>'initial_warning_quantity','')::integer,nullif(p_values->>'initial_warning_unit',''),p_values->>'renewal_mode',nullif(p_values->>'renewal_quantity','')::integer,nullif(p_values->>'renewal_unit',''),p_values->>'renewal_warning_mode',nullif(p_values->>'renewal_warning_quantity','')::integer,nullif(p_values->>'renewal_warning_unit',''),p_values->>'calendar_basis',nullif(p_values->>'effective_from','')::date,'Bridgeway business reference; administrator draft');
 return next_version;
end $$;
revoke all on function public.save_document_rule_draft(uuid,jsonb) from public,anon;
grant execute on function public.save_document_rule_draft(uuid,jsonb) to authenticated;
