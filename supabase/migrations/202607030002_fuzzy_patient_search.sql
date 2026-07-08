-- Búsqueda pública tolerante a tildes, errores menores y cédulas formateadas.
-- Esta migración es incremental y no modifica las políticas RLS existentes.
create extension if not exists pg_trgm with schema extensions;
create extension if not exists unaccent with schema extensions;

set search_path = public, extensions;

-- PostgreSQL marca unaccent como STABLE. Este wrapper inmutable permite usarlo
-- de forma segura en índices funcionales porque el diccionario no cambia.
create or replace function public.immutable_unaccent(input text)
returns text
language sql
immutable
strict
parallel safe
set search_path = public, extensions
as $$
  select unaccent(input)
$$;

revoke all on function public.immutable_unaccent(text) from public;
grant execute on function public.immutable_unaccent(text) to authenticated;

create index if not exists patients_nombre_unaccent_trgm_idx
  on public.patients using gin (public.immutable_unaccent(lower(nombre)) gin_trgm_ops);

create index if not exists patients_apellido_unaccent_trgm_idx
  on public.patients using gin (public.immutable_unaccent(lower(apellido)) gin_trgm_ops);

create index if not exists patients_nombre_completo_unaccent_trgm_idx
  on public.patients using gin (
    public.immutable_unaccent(lower(nombre || ' ' || apellido)) gin_trgm_ops
  );

create index if not exists patients_cedula_digits_idx
  on public.patients ((regexp_replace(coalesce(cedula, ''), '\D', '', 'g')));

create or replace function public.search_public_patients(
  p_q text default null,
  p_sexo text default null,
  p_edad integer default null,
  p_fecha date default null,
  p_estado text default null,
  p_page integer default 1,
  p_page_size integer default 20
)
returns table (
  id uuid,
  nombre text,
  apellido text,
  nombre_completo text,
  cedula text,
  edad integer,
  sexo text,
  fecha_nacimiento date,
  estado_medico text,
  observaciones_generales text,
  hospital text,
  updated_at timestamptz,
  total_count bigint,
  is_fuzzy boolean
)
language sql
stable
security definer
set search_path = public, extensions, pg_temp
as $$
  with input as (
    select
      nullif(public.immutable_unaccent(lower(btrim(coalesce(p_q, '')))), '') as normalized_q,
      regexp_replace(coalesce(p_q, ''), '\D', '', 'g') as query_digits,
      greatest(1, least(coalesce(p_page, 1), 500)) as safe_page,
      greatest(1, least(coalesce(p_page_size, 20), 50)) as safe_page_size
  ),
  filtered as (
    select p.*,
      public.immutable_unaccent(lower(p.nombre)) as normalized_nombre,
      public.immutable_unaccent(lower(p.apellido)) as normalized_apellido,
      public.immutable_unaccent(lower(p.nombre || ' ' || p.apellido)) as normalized_full_name,
      regexp_replace(coalesce(p.cedula, ''), '\D', '', 'g') as cedula_digits
    from public.patients p
    where (p_sexo is null or p.sexo = p_sexo)
      and (p_edad is null or p.edad = p_edad)
      and (p_fecha is null or p.fecha_nacimiento = p_fecha)
      and (p_estado is null or p.estado_medico = p_estado)
  ),
  ranked as (
    select f.*,
      (
        i.normalized_q is null
        or f.normalized_nombre like '%' || i.normalized_q || '%'
        or f.normalized_apellido like '%' || i.normalized_q || '%'
        or f.normalized_full_name like '%' || i.normalized_q || '%'
        or (i.query_digits <> '' and f.cedula_digits like '%' || i.query_digits || '%')
      ) as direct_match,
      case when i.normalized_q is null then 0::real else greatest(
        similarity(f.normalized_nombre, i.normalized_q),
        similarity(f.normalized_apellido, i.normalized_q),
        similarity(f.normalized_full_name, i.normalized_q),
        word_similarity(i.normalized_q, f.normalized_full_name)
      ) end as score
    from filtered f
    cross join input i
  ),
  direct_state as (
    select exists(select 1 from ranked where direct_match) as has_direct
  ),
  candidates as (
    select r.*, not r.direct_match as fuzzy_result
    from ranked r
    cross join direct_state d
    cross join input i
    where r.direct_match
       or (
         not d.has_direct
         and i.normalized_q is not null
         and i.query_digits = ''
         and r.score >= 0.20
       )
  ),
  paged as (
    select c.*, count(*) over() as matched_count
    from candidates c
    order by c.fuzzy_result asc, c.score desc, c.updated_at desc
    limit (select safe_page_size from input)
    offset ((select safe_page from input) - 1) * (select safe_page_size from input)
  )
  select
    p.id, p.nombre, p.apellido, p.nombre || ' ' || p.apellido,
    p.cedula, p.edad, p.sexo, p.fecha_nacimiento, p.estado_medico,
    p.observaciones_generales, p.hospital, p.updated_at,
    p.matched_count, p.fuzzy_result
  from paged p
  order by p.fuzzy_result asc, p.score desc, p.updated_at desc
$$;

revoke all on function public.search_public_patients(text, text, integer, date, text, integer, integer) from public;
grant execute on function public.search_public_patients(text, text, integer, date, text, integer, integer) to anon, authenticated;

comment on function public.search_public_patients(text, text, integer, date, text, integer, integer)
is 'Búsqueda pública paginada: coincidencia normalizada primero y trigramas solo como fallback.';
