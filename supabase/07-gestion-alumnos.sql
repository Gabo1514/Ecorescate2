begin;

create or replace function public.eco_docente_guardar_alumno(
    alumno uuid, dni text, nombre text, grado integer, seccion text
) returns uuid
language plpgsql security definer set search_path = '' as $gestion$
declare
    titular uuid := eco_sync.identidad_docente();
    actual eco_sync.alumnos;
    id_perfil uuid := alumno;
    limpio text := trim(regexp_replace(nombre, '[[:space:]]+', ' ', 'g'));
    sal_privada text;
    huella bytea;
    huella_nombre bytea;
begin
    if titular is null then
        raise exception 'Se requiere acceso docente.' using errcode = '42501';
    end if;
    if alumno is not null then
        select a.* into actual from eco_sync.alumnos a
        where a.id = alumno and a.docente = titular and not a.archivado for update;
        if not found then
            raise exception 'El estudiante no está disponible en tu aula.' using errcode = '42501';
        end if;
    end if;

    if dni is null or dni !~ '^[0-9]{8}$' or limpio is null
        or (limpio is distinct from actual.nombre and (char_length(limpio) > 25
        or limpio !~ $nombre$^[A-Za-zÀ-ÖØ-öø-ÿ]+([-’'][A-Za-zÀ-ÖØ-öø-ÿ]+)*( [A-Za-zÀ-ÖØ-öø-ÿ]+([-’'][A-Za-zÀ-ÖØ-öø-ÿ]+)*)+$$nombre$))
        or grado is null or grado not between 1 and 6
        or seccion is null or seccion not in ('A','B','C','D','UNICA') then
        raise exception 'Revisa el DNI, el nombre y apellido (hasta 25 caracteres), el grado y la sección.' using errcode = '22023';
    end if;

    select s.sal into strict sal_privada from eco_sync.sal_identidad s where s.singleton;
    huella := sha256(convert_to(sal_privada || ':dni:' || dni, 'UTF8'));
    huella_nombre := sha256(convert_to(sal_privada || ':nombre:' || lower(limpio), 'UTF8'));
    insert into eco_sync.identidades (dni_hash, nombre_hash) values (huella, huella_nombre)
    on conflict (dni_hash) do nothing;
    perform 1 from eco_sync.identidades i
        where i.dni_hash = huella or i.dni_hash = actual.dni_hash order by i.dni_hash for update;

    if exists (select 1 from eco_sync.alumnos a where a.dni_hash = huella and a.id is distinct from alumno) then
        raise exception 'Ese DNI ya corresponde a otro perfil.' using errcode = '22023';
    end if;
    if actual.dni_hash is distinct from huella and not exists (
        select 1 from eco_sync.identidades i where i.dni_hash = huella and i.nombre_hash = huella_nombre
    ) then
        raise exception 'Ese DNI ya está registrado con otro nombre.' using errcode = '22023';
    end if;

    if alumno is null then
        insert into eco_sync.alumnos (docente, codigo_hash, nombre, grado, seccion, dni_hash)
        values (titular, sha256(convert_to(gen_random_uuid()::text, 'UTF8')), limpio, grado, seccion, huella)
        returning id into id_perfil;
    else
        if actual.dni_hash is distinct from huella or actual.nombre is distinct from limpio
            or actual.grado is distinct from eco_docente_guardar_alumno.grado or actual.seccion is distinct from eco_docente_guardar_alumno.seccion then
            delete from eco_sync.accesos_navegador n where n.alumno_id = alumno;
        end if;
        update eco_sync.alumnos a set nombre = limpio, grado = eco_docente_guardar_alumno.grado,
            seccion = eco_docente_guardar_alumno.seccion, dni_hash = huella,
            codigo_hash = case when actual.dni_hash is distinct from huella or actual.nombre is distinct from limpio
                or actual.grado is distinct from eco_docente_guardar_alumno.grado or actual.seccion is distinct from eco_docente_guardar_alumno.seccion
                then sha256(convert_to(gen_random_uuid()::text, 'UTF8')) else a.codigo_hash end
        where a.id = alumno;
        update eco_sync.identidades i set nombre_hash = huella_nombre where i.dni_hash = huella;
        if actual.dni_hash is distinct from huella then
            delete from eco_sync.identidades i where i.dni_hash = actual.dni_hash
                and not exists (select 1 from eco_sync.alumnos a where a.dni_hash = i.dni_hash);
        end if;
    end if;
    insert into eco_sync.dni_docente (alumno_id, dni) values (id_perfil, eco_docente_guardar_alumno.dni)
    on conflict (alumno_id) do update set dni = excluded.dni;
    return id_perfil;
end $gestion$;

revoke execute on function public.eco_docente_guardar_alumno(uuid, text, text, integer, text) from public, anon, authenticated;
grant execute on function public.eco_docente_guardar_alumno(uuid, text, text, integer, text) to authenticated;
notify pgrst, 'reload schema';
commit;

