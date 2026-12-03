begin;

-- Las huellas de DNI y nombre quedan en el esquema privado del aula.
create table if not exists eco_sync.sal_identidad (
    singleton boolean primary key default true check (singleton),
    sal text not null default (gen_random_uuid()::text || gen_random_uuid()::text)
);
insert into eco_sync.sal_identidad default values on conflict do nothing;

create table if not exists eco_sync.identidades (
    dni_hash bytea primary key,
    nombre_hash bytea not null
);
alter table eco_sync.sal_identidad enable row level security;
alter table eco_sync.identidades enable row level security;
revoke all on eco_sync.sal_identidad, eco_sync.identidades from public, anon, authenticated;

alter table eco_sync.alumnos add column if not exists dni_hash bytea references eco_sync.identidades(dni_hash);
create unique index if not exists eco_alumnos_identidad_en_aula
    on eco_sync.alumnos (docente, grado, seccion, dni_hash) where dni_hash is not null;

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
    return eco_sync.ficha(alumno);
exception when unique_violation then
    raise exception 'Ese DNI ya tiene otro código en esta aula. Pide a tu docente el código original.' using errcode = '22023';
end
$$;

revoke execute on function public.eco_entrar_alumno(uuid, text, text, integer, text) from public, anon, authenticated;
grant execute on function public.eco_entrar_alumno(uuid, text, text, integer, text) to anon, authenticated;

notify pgrst, 'reload schema';
commit;
