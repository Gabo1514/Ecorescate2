begin;

create table if not exists eco_sync.accesos_navegador (
    codigo_hash bytea primary key,
    alumno_id uuid not null references eco_sync.alumnos(id) on delete cascade
);
alter table eco_sync.accesos_navegador enable row level security;
revoke all on eco_sync.accesos_navegador from public, anon, authenticated;

create or replace function eco_sync.alumno_por_acceso(codigo uuid) returns uuid
language sql stable set search_path = '' as $$
    select coalesce(
        (select a.id from eco_sync.alumnos a where a.codigo_hash = sha256(convert_to(codigo::text, 'UTF8'))),
        (select n.alumno_id from eco_sync.accesos_navegador n where n.codigo_hash = sha256(convert_to(codigo::text, 'UTF8')))
    )
$$;
revoke execute on function eco_sync.alumno_por_acceso(uuid) from public, anon, authenticated;


create or replace function public.eco_registrar_alumno(
    dni text, nombre text, grado integer, seccion text, dispositivo uuid
) returns jsonb
language plpgsql security definer set search_path = '' as $registro$
declare
    nombre_limpio text := regexp_replace(trim(nombre), '[[:space:]]+', ' ', 'g');
    sal_privada text;
    huella_dni bytea;
    huella_nombre bytea;
    huella_dispositivo bytea;
    titular uuid;
    ficha eco_sync.alumnos;
begin
    if dni is null or dni !~ '^[0-9]{8}$'
        or nombre_limpio is null or char_length(nombre_limpio) not between 2 and 50
        or grado is null or grado not between 1 and 6
        or seccion is null or seccion not in ('A', 'B', 'C', 'D', 'UNICA')
        or dispositivo is null then
        raise exception 'Revisa tu DNI, nombre, grado y sección.' using errcode = '22023';
    end if;

    select s.sal into strict sal_privada from eco_sync.sal_identidad s where s.singleton;
    huella_dni := sha256(convert_to(sal_privada || ':dni:' || dni, 'UTF8'));
    huella_nombre := sha256(convert_to(sal_privada || ':nombre:' || lower(nombre_limpio), 'UTF8'));
    huella_dispositivo := sha256(convert_to(dispositivo::text, 'UTF8'));

    insert into eco_sync.identidades (dni_hash, nombre_hash) values (huella_dni, huella_nombre)
    on conflict (dni_hash) do nothing;
    perform 1 from eco_sync.identidades i
        where i.dni_hash = huella_dni and i.nombre_hash = huella_nombre for update;
    if not found then
        raise exception 'Este DNI ya está registrado con otro nombre.' using errcode = '22023';
    end if;

    perform pg_advisory_xact_lock(hashtextextended(dispositivo::text, 0));
    if exists (select 1 from eco_sync.alumnos a where a.dni_hash = huella_dni) then
        select a.* into ficha from eco_sync.alumnos a
            where a.dni_hash = huella_dni and a.grado = eco_registrar_alumno.grado
                and a.seccion = eco_registrar_alumno.seccion and not a.archivado
                and (select count(*) from eco_sync.alumnos otro
                    where otro.dni_hash = huella_dni and otro.grado = a.grado
                        and otro.seccion = a.seccion and not otro.archivado) = 1;
        if not found then
            raise exception 'Revisa tu grado y sección o pide ayuda a tu docente.' using errcode = '22023';
        end if;
        if eco_sync.alumno_por_acceso(dispositivo) is null then
            insert into eco_sync.accesos_navegador (codigo_hash, alumno_id)
                values (huella_dispositivo, ficha.id);
        elsif eco_sync.alumno_por_acceso(dispositivo) <> ficha.id then
            raise exception 'Vuelve a abrir EcoRescate e intenta ingresar de nuevo.' using errcode = '22023';
        end if;
        perform eco_sync.guardar_dni_docente(ficha.id, dni);
        return eco_sync.ficha(ficha);
    end if;

    if eco_sync.alumno_por_acceso(dispositivo) is not null then
        raise exception 'Vuelve a abrir EcoRescate e intenta ingresar de nuevo.' using errcode = '22023';
    end if;

    if char_length(nombre_limpio) > 25 or
        nombre_limpio !~ $nombre$^[A-Za-zÀ-ÖØ-öø-ÿ]+([-’'][A-Za-zÀ-ÖØ-öø-ÿ]+)*( [A-Za-zÀ-ÖØ-öø-ÿ]+([-’'][A-Za-zÀ-ÖØ-öø-ÿ]+)*)+$$nombre$ then
        raise exception 'Escribe un nombre y un apellido, con un máximo de 25 caracteres.' using errcode = '22023';
    end if;

    select case when count(*) = 1 then min(u.id::text)::uuid end into titular
        from auth.users u where u.raw_app_meta_data ->> 'rol' = 'docente';
    if titular is null then
        raise exception 'El registro directo aún no está habilitado para tu aula. Pide ayuda a tu docente.' using errcode = '22023';
    end if;

    insert into eco_sync.alumnos (docente, codigo_hash, nombre, grado, seccion, dni_hash)
        values (titular, huella_dispositivo, nombre_limpio, grado, seccion, huella_dni)
        returning * into ficha;
    perform eco_sync.guardar_dni_docente(ficha.id, dni);
    return eco_sync.ficha(ficha);
end
$registro$;

create or replace function public.eco_cargar_progreso(codigo uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
    select eco_sync.ficha(a) from eco_sync.alumnos a
    where a.id = eco_sync.alumno_por_acceso(codigo) and not a.archivado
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
    where a.id = eco_sync.alumno_por_acceso(codigo)
        and not a.archivado and a.revision = desde_revision
    returning a.* into guardado;
    if not found then
        -- Un reintento puede llegar después de que se perdió la respuesta anterior.
        select a.* into guardado from eco_sync.alumnos a
        where a.id = eco_sync.alumno_por_acceso(codigo)
            and not a.archivado and a.revision = desde_revision + 1 and a.progreso = datos;
        if not found then
            raise exception 'El perfil cambió en otro dispositivo o el código ya no está activo.' using errcode = '40001';
        end if;
    end if;
    return eco_sync.ficha(guardado);
end
$$;

create or replace function public.eco_ranking_aula(codigo uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
    with titular as (
        select a.id, a.docente, a.grado, a.seccion from eco_sync.alumnos a
        where a.id = eco_sync.alumno_por_acceso(codigo) and not a.archivado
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

notify pgrst, 'reload schema';
commit;
