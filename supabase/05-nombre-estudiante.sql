begin;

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

notify pgrst, 'reload schema';
commit;

