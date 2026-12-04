begin;

create table if not exists eco_sync.dni_docente (
    alumno_id uuid primary key references eco_sync.alumnos(id) on delete cascade,
    dni text not null check (dni ~ '^[0-9]{8}$')
);
alter table eco_sync.dni_docente enable row level security;
revoke all on eco_sync.dni_docente from public, anon, authenticated;

create or replace function eco_sync.guardar_dni_docente(alumno uuid, valor text) returns void
language sql set search_path = '' as $$
    insert into eco_sync.dni_docente (alumno_id, dni) values (alumno, valor)
    on conflict (alumno_id) do nothing
$$;
revoke execute on function eco_sync.guardar_dni_docente(uuid, text) from public, anon, authenticated;

create or replace function public.eco_listar_alumnos() returns jsonb
language sql stable security definer set search_path = '' as $$
    select coalesce(jsonb_agg(eco_sync.ficha(a) || jsonb_build_object('dni', d.dni) order by a.nombre), '[]'::jsonb)
    from eco_sync.alumnos a
    left join eco_sync.dni_docente d on d.alumno_id = a.id
    where a.docente = eco_sync.identidad_docente()
$$;
revoke execute on function public.eco_listar_alumnos() from public, anon;
grant execute on function public.eco_listar_alumnos() to authenticated;

create or replace function public.eco_registrar_alumno(
    dni text, nombre text, grado integer, seccion text, dispositivo uuid
) returns jsonb
language plpgsql security definer set search_path = '' as $$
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

    select a.* into ficha from eco_sync.alumnos a
        where a.codigo_hash = huella_dispositivo and a.dni_hash = huella_dni;
    if found then
        if ficha.archivado or ficha.grado is distinct from grado or ficha.seccion is distinct from seccion then
            raise exception 'Revisa tu grado y sección o pide ayuda a tu docente.' using errcode = '22023';
        end if;
        perform eco_sync.guardar_dni_docente(ficha.id, dni);
        return eco_sync.ficha(ficha);
    end if;

    if exists (select 1 from eco_sync.alumnos a where a.dni_hash = huella_dni) then
        raise exception 'Ya tienes un perfil. Usa el navegador donde te registraste o pide ayuda a tu docente.' using errcode = '22023';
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
$$;

create or replace function public.eco_entrar_alumno(
    codigo uuid, dni text, nombre text, grado integer, seccion text
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
    alumno eco_sync.alumnos;
    nombre_normal text := lower(regexp_replace(trim(nombre), '[[:space:]]+', ' ', 'g'));
    sal_privada text;
    huella_dni bytea;
    huella_nombre bytea;
begin
    if dni is null or dni !~ '^[0-9]{8}$' or nombre_normal is null or char_length(nombre_normal) not between 2 and 50 then
        raise exception 'Completa el DNI y el nombre tal como figuran en tu registro.' using errcode = '22023';
    end if;

    select a.* into alumno from eco_sync.alumnos a
    where a.codigo_hash = sha256(convert_to(codigo::text, 'UTF8')) and not a.archivado
    for update;

    if not found or grado is distinct from alumno.grado or seccion is distinct from alumno.seccion
        or nombre_normal is distinct from lower(regexp_replace(trim(alumno.nombre), '[[:space:]]+', ' ', 'g')) then
        raise exception 'El código, nombre, grado o sección no corresponde al perfil.' using errcode = '22023';
    end if;

    select s.sal into strict sal_privada from eco_sync.sal_identidad s where s.singleton;
    huella_dni := sha256(convert_to(sal_privada || ':dni:' || dni, 'UTF8'));
    huella_nombre := sha256(convert_to(sal_privada || ':nombre:' || nombre_normal, 'UTF8'));

    if alumno.dni_hash is not null and alumno.dni_hash <> huella_dni then
        raise exception 'El DNI no coincide con el perfil registrado.' using errcode = '22023';
    end if;

    insert into eco_sync.identidades (dni_hash, nombre_hash) values (huella_dni, huella_nombre)
    on conflict (dni_hash) do nothing;
    if not exists (
        select 1 from eco_sync.identidades i where i.dni_hash = huella_dni and i.nombre_hash = huella_nombre
    ) then
        raise exception 'Ese DNI ya está registrado con otro nombre.' using errcode = '22023';
    end if;

    if alumno.dni_hash is null then
        update eco_sync.alumnos a set dni_hash = huella_dni where a.id = alumno.id returning a.* into alumno;
    end if;
    perform eco_sync.guardar_dni_docente(alumno.id, dni);
    return eco_sync.ficha(alumno);
exception when unique_violation then
    raise exception 'Ese DNI ya tiene otro código en esta aula. Pide a tu docente el código original.' using errcode = '22023';
end
$$;

notify pgrst, 'reload schema';
commit;
