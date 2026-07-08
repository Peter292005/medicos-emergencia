-- Red de Emergencia - esquema inicial. Ejecutar con Supabase CLI o SQL Editor.
create extension if not exists pgcrypto;
create extension if not exists pg_trgm;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nombre text,
  rol text not null default 'medico' check (rol in ('medico', 'admin')),
  created_at timestamptz not null default now()
);

create table if not exists public.patients (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (char_length(nombre) between 2 and 100),
  apellido text not null check (char_length(apellido) between 2 and 100),
  cedula text,
  edad integer check (edad between 0 and 130),
  sexo text check (sexo in ('Femenino','Masculino','Otro','No especificado')),
  fecha_nacimiento date,
  estado_medico text not null default 'No especificado' check (estado_medico in ('En evaluación','Estable','Delicado','Crítico','En cirugía','En observación','Referido a otro centro','Alta médica','Fallecido','No especificado')),
  observaciones_generales text check (char_length(observaciones_generales) <= 1000),
  fecha_ingreso timestamptz not null default now(),
  hospital text check (char_length(hospital) <= 160),
  creado_por uuid references auth.users(id),
  actualizado_por uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Se conserva patient_id como UUID sin FK para que una eliminación no destruya
-- ni altere el identificador del registro auditado.
create table if not exists public.patient_audit_log (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null,
  accion text not null check (accion in ('INSERT','UPDATE','DELETE')),
  realizado_por uuid references auth.users(id),
  cambios jsonb,
  created_at timestamptz not null default now()
);

create unique index if not exists patients_cedula_unique on public.patients (lower(regexp_replace(cedula, '[^a-zA-Z0-9]', '', 'g'))) where cedula is not null and btrim(cedula) <> '';
create index if not exists patients_nombre_trgm on public.patients using gin (nombre gin_trgm_ops);
create index if not exists patients_apellido_trgm on public.patients using gin (apellido gin_trgm_ops);
create index if not exists patients_cedula_trgm on public.patients using gin (cedula gin_trgm_ops);
create index if not exists patients_fecha_nacimiento on public.patients (fecha_nacimiento);
create index if not exists patients_sexo on public.patients (sexo);
create index if not exists patients_edad on public.patients (edad);
create index if not exists patients_estado_medico on public.patients (estado_medico);
create index if not exists patients_updated_at on public.patients (updated_at desc);
create index if not exists audit_patient_id on public.patient_audit_log (patient_id, created_at desc);

create or replace function public.current_user_role() returns text language sql stable security definer set search_path = public as $$
  select rol from public.profiles where id = auth.uid()
$$;
revoke all on function public.current_user_role() from public;
grant execute on function public.current_user_role() to authenticated;

create or replace function public.set_updated_at() returns trigger language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end;
$$;
create trigger patients_set_updated_at before update on public.patients for each row execute function public.set_updated_at();

create or replace function public.audit_patient_change() returns trigger language plpgsql security definer set search_path = public as $$
declare actor uuid := auth.uid();
begin
  insert into public.patient_audit_log(patient_id, accion, realizado_por, cambios)
  values (
    coalesce(new.id, old.id), tg_op, actor,
    case when tg_op = 'INSERT' then jsonb_build_object('nuevo', to_jsonb(new))
         when tg_op = 'UPDATE' then jsonb_build_object('anterior', to_jsonb(old), 'nuevo', to_jsonb(new))
         else jsonb_build_object('eliminado', to_jsonb(old)) end
  );
  return coalesce(new, old);
end;
$$;
create trigger patients_audit after insert or update or delete on public.patients for each row execute function public.audit_patient_change();

create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles(id, nombre, rol) values (new.id, coalesce(new.raw_user_meta_data->>'nombre', split_part(new.email,'@',1)), 'medico') on conflict (id) do nothing;
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.patients enable row level security;
alter table public.patient_audit_log enable row level security;

create policy "profile_self_read" on public.profiles for select to authenticated using (id = auth.uid() or public.current_user_role() = 'admin');
create policy "profile_admin_insert" on public.profiles for insert to authenticated with check (public.current_user_role() = 'admin');
create policy "profile_admin_update" on public.profiles for update to authenticated using (public.current_user_role() = 'admin') with check (public.current_user_role() = 'admin');
create policy "profile_admin_delete" on public.profiles for delete to authenticated using (public.current_user_role() = 'admin' and id <> auth.uid());

create policy "medical_read_patients" on public.patients for select to authenticated using (public.current_user_role() in ('medico','admin'));
create policy "medical_insert_patients" on public.patients for insert to authenticated with check (public.current_user_role() in ('medico','admin') and creado_por = auth.uid());
create policy "medical_update_patients" on public.patients for update to authenticated using (public.current_user_role() in ('medico','admin')) with check (public.current_user_role() in ('medico','admin') and actualizado_por = auth.uid());
create policy "admin_delete_patients" on public.patients for delete to authenticated using (public.current_user_role() = 'admin');
create policy "admin_read_audit" on public.patient_audit_log for select to authenticated using (public.current_user_role() = 'admin');
-- No existen políticas INSERT/UPDATE/DELETE directas para auditoría; solo escribe el trigger.

-- Vista pública deliberadamente limitada: no expone IDs de usuarios ni fecha de ingreso.
create or replace view public.public_patients with (security_barrier = true) as
select id, nombre, apellido, concat_ws(' ', nombre, apellido) as nombre_completo,
       cedula, edad, sexo, fecha_nacimiento, estado_medico,
       observaciones_generales, hospital, updated_at
from public.patients;

revoke all on public.patients from anon;
revoke all on public.profiles from anon;
revoke all on public.patient_audit_log from anon, authenticated;
grant select on public.public_patients to anon, authenticated;
grant select, insert, update, delete on public.patients to authenticated;
grant select, insert, update, delete on public.profiles to authenticated;
grant select on public.patient_audit_log to authenticated;

-- Importa filas ya validadas por el servidor y vuelve a validar rol/deduplicación en PostgreSQL.
create or replace function public.import_patients_batch(p_rows jsonb) returns integer
language plpgsql security invoker set search_path = public as $$
declare item jsonb; inserted_count integer := 0; normalized_id text;
begin
  if public.current_user_role() <> 'admin' then raise exception 'Acceso denegado'; end if;
  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) > 50 then raise exception 'Lote inválido'; end if;
  for item in select * from jsonb_array_elements(p_rows) loop
    normalized_id := lower(regexp_replace(coalesce(item->>'cedula',''), '[^a-zA-Z0-9]', '', 'g'));
    if (normalized_id <> '' and exists(select 1 from public.patients p where lower(regexp_replace(coalesce(p.cedula,''), '[^a-zA-Z0-9]', '', 'g')) = normalized_id))
       or (normalized_id = '' and item->>'fecha_nacimiento' is not null and exists(select 1 from public.patients p where lower(p.nombre)=lower(item->>'nombre') and lower(p.apellido)=lower(item->>'apellido') and p.fecha_nacimiento=(item->>'fecha_nacimiento')::date)) then
      continue;
    end if;
    insert into public.patients(nombre,apellido,cedula,edad,sexo,fecha_nacimiento,estado_medico,observaciones_generales,fecha_ingreso,hospital,creado_por,actualizado_por)
    values (item->>'nombre',item->>'apellido',nullif(item->>'cedula',''),nullif(item->>'edad','')::integer,nullif(item->>'sexo',''),nullif(item->>'fecha_nacimiento','')::date,coalesce(nullif(item->>'estado_medico',''),'No especificado'),nullif(item->>'observaciones_generales',''),coalesce(nullif(item->>'fecha_ingreso','')::timestamptz,now()),nullif(item->>'hospital',''),auth.uid(),auth.uid());
    inserted_count := inserted_count + 1;
  end loop;
  return inserted_count;
end;
$$;
revoke all on function public.import_patients_batch(jsonb) from public, anon;
grant execute on function public.import_patients_batch(jsonb) to authenticated;

-- Tras crear el primer usuario en Authentication, promuévalo una sola vez desde SQL Editor:
-- update public.profiles set rol = 'admin', nombre = 'Administrador' where id = 'UUID_DEL_USUARIO';
