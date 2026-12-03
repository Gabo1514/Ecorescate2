begin;

create schema if not exists eco_sync;
revoke all on schema eco_sync from public, anon, authenticated;

create table if not exists eco_sync.alumnos (
    id uuid primary key default gen_random_uuid(),
    docente uuid not null references auth.users(id) on delete cascade,
    codigo_hash bytea not null unique,
    nombre text not null check (char_length(nombre) between 2 and 50),
    grado integer not null check (grado between 1 and 6),
    seccion text not null check (seccion in ('A', 'B', 'C', 'D', 'UNICA')),
    progreso jsonb not null default '{}',
    revision bigint not null default 0,
    nota integer check (nota between 1 and 20),
    comentario text not null default '' check (char_length(comentario) <= 450),
    fecha_nota date,
    archivado boolean not null default false
);
alter table eco_sync.alumnos enable row level security;
revoke all on eco_sync.alumnos from public, anon, authenticated;
create index if not exists eco_alumnos_docente on eco_sync.alumnos (docente);

create or replace function eco_sync.identidad_docente() returns uuid
language sql stable set search_path = '' as $$
    select case when (auth.jwt() -> 'app_metadata' ->> 'rol') = 'docente' then auth.uid() end
$$;

create or replace function eco_sync.ficha(a eco_sync.alumnos) returns jsonb
language sql stable set search_path = '' as $$
    select jsonb_build_object(
        'id', a.id, 'nombre', a.nombre, 'grado', a.grado, 'seccion', a.seccion,
        'progreso', a.progreso, 'revision', a.revision, 'calificacionDocente', a.nota,
        'observacionDocente', a.comentario, 'fechaCalificacionDocente', a.fecha_nota, 'archivado', a.archivado)
$$;

create or replace function public.eco_crear_alumno(nombre text, grado integer, seccion text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
    propietario uuid := eco_sync.identidad_docente();
    codigo uuid := gen_random_uuid();
    alta eco_sync.alumnos;
begin
    if propietario is null then
        raise exception 'Se requiere acceso docente.' using errcode = '42501';
    end if;
    insert into eco_sync.alumnos (docente, codigo_hash, nombre, grado, seccion)
    values (propietario, sha256(convert_to(codigo::text, 'UTF8')), trim(nombre), grado, seccion)
    returning * into alta;
    return eco_sync.ficha(alta) || jsonb_build_object('codigo', codigo::text);
end
$$;

create or replace function public.eco_listar_alumnos() returns jsonb
language sql stable security definer set search_path = '' as $$
    select coalesce(jsonb_agg(eco_sync.ficha(a) order by a.nombre), '[]'::jsonb)
    from eco_sync.alumnos a where a.docente = eco_sync.identidad_docente()
$$;

create or replace function public.eco_cargar_progreso(codigo uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
    select eco_sync.ficha(a) from eco_sync.alumnos a
    where a.codigo_hash = sha256(convert_to(codigo::text, 'UTF8')) and not a.archivado
$$;

create or replace function public.eco_guardar_progreso(codigo uuid, desde_revision bigint, datos jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
    guardado eco_sync.alumnos;
begin
    if datos is null or jsonb_typeof(datos) <> 'object' or pg_column_size(datos) > 2097152
        or jsonb_typeof(datos -> 'partidas') is distinct from 'array'
        or jsonb_typeof(datos -> 'estrellas') is distinct from 'object'
        or jsonb_typeof(datos -> 'medallas') is distinct from 'array' then
        raise exception 'El progreso no tiene el formato esperado.' using errcode = '22023';
    end if;
    update eco_sync.alumnos a set progreso = datos, revision = a.revision + 1
    where a.codigo_hash = sha256(convert_to(codigo::text, 'UTF8'))
        and not a.archivado and a.revision = desde_revision
    returning a.* into guardado;
    if not found then
        -- Un reintento puede llegar después de que se perdió la respuesta anterior.
        select a.* into guardado from eco_sync.alumnos a
        where a.codigo_hash = sha256(convert_to(codigo::text, 'UTF8'))
            and not a.archivado and a.revision = desde_revision + 1 and a.progreso = datos;
        if not found then
            raise exception 'El perfil cambió en otro dispositivo o el código ya no está activo.' using errcode = '40001';
        end if;
    end if;
    return eco_sync.ficha(guardado);
end
$$;

create or replace function public.eco_evaluar_alumno(
    alumno uuid, nueva_nota integer default null, nuevo_comentario text default null, nuevo_archivo boolean default null
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
    evaluado eco_sync.alumnos;
begin
    update eco_sync.alumnos a set
        nota = coalesce(nueva_nota, a.nota),
        comentario = coalesce(left(trim(nuevo_comentario), 450), a.comentario),
        fecha_nota = case when nueva_nota is null then a.fecha_nota else timezone('America/Lima', now())::date end,
        archivado = coalesce(nuevo_archivo, a.archivado)
    where a.id = alumno and a.docente = eco_sync.identidad_docente()
        and (not a.archivado or nuevo_archivo is not null)
    returning a.* into evaluado;
    if not found then
        raise exception 'Este estudiante no está disponible en tu aula.' using errcode = '42501';
    end if;
    return eco_sync.ficha(evaluado);
end
$$;

create or replace function public.eco_ranking_aula(codigo uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
    with titular as (
        select a.id, a.docente, a.grado, a.seccion from eco_sync.alumnos a
        where a.codigo_hash = sha256(convert_to(codigo::text, 'UTF8')) and not a.archivado
    ), filas as (
        select a.id = titular.id as propio, a.nombre, a.grado, a.seccion, a.id,
            coalesce((select sum(least(3, greatest(0, case when jsonb_typeof(e) = 'number' then (e::text)::numeric else 0 end)))
                from jsonb_each(coalesce(a.progreso -> 'estrellas', '{}')) as m
                cross join lateral jsonb_array_elements(case when jsonb_typeof(m.value) = 'array' then m.value else '[]' end) as e), 0) as estrellas,
            coalesce((select sum(mejor) from (
                select max(least(100000000, greatest(0, case when jsonb_typeof(p -> 'puntaje') = 'number'
                    then (p ->> 'puntaje')::numeric else 0 end))) as mejor
                from jsonb_array_elements(coalesce(a.progreso -> 'partidas', '[]')) as p
                where p ->> 'juegoId' in ('LIMPIEZA', 'AGUA', 'ENERGIA', 'VERDE', 'MAREA', 'POLEN')
                  and p ->> 'nivel' ~ '^(?:[1-9]|1[0-2])$' and p ->> 'superado' in ('true', 'false', 'SI', 'NO')
                group by p ->> 'juegoId', p ->> 'nivel'
            ) puntajes), 0) as puntaje
        from titular join eco_sync.alumnos a using (docente, grado, seccion) where not a.archivado
    ), ordenadas as (
        select *, row_number() over(order by estrellas desc, puntaje desc, id) as puesto from filas
    )
    select coalesce(jsonb_agg(jsonb_build_object('esUsuarioActual', propio,
        'nombre', case when propio then nombre else 'Compañero ' || puesto end,
        'grado', grado, 'seccion', seccion, 'estrellas', estrellas, 'puntaje', puntaje) order by puesto), '[]'::jsonb)
    from ordenadas
$$;

revoke execute on function
    public.eco_crear_alumno(text, integer, text), public.eco_listar_alumnos(),
    public.eco_evaluar_alumno(uuid, integer, text, boolean),
    public.eco_cargar_progreso(uuid), public.eco_guardar_progreso(uuid, bigint, jsonb), public.eco_ranking_aula(uuid)
from public, anon, authenticated;

grant execute on function public.eco_crear_alumno(text, integer, text), public.eco_listar_alumnos(),
    public.eco_evaluar_alumno(uuid, integer, text, boolean) to authenticated;
grant execute on function public.eco_cargar_progreso(uuid), public.eco_guardar_progreso(uuid, bigint, jsonb),
    public.eco_ranking_aula(uuid) to anon, authenticated;

notify pgrst, 'reload schema';
commit;
