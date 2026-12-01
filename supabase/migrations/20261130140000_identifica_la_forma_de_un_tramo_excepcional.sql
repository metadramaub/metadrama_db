begin;

alter table public.anotacion_desviaciones
  add column arquitectura_del_tramo_id uuid references public.arquitecturas_forma (arquitectura_id),
  add column esquema_rima_del_tramo_id uuid references public.esquemas_rima (esquema_rima_id),
  add column notacion_rima_del_tramo text,
  add constraint anotacion_desviaciones_forma_del_tramo_check check (
    (arquitectura_del_tramo_id is null and esquema_rima_del_tramo_id is null)
    or (arquitectura_del_tramo_id is not null and dimension = 'estructura'
      and relacion_norma = 'extension_excepcional')
  );

alter table public.anotacion_desviaciones add constraint anotacion_desviaciones_rima_del_tramo_check check (
  notacion_rima_del_tramo is null or (
    arquitectura_del_tramo_id is not null and esquema_rima_del_tramo_id is null
    and notacion_rima_del_tramo ~ '^[A-Za-z-]+( · [a-z][a-z0-9_-]*)?$'
    and char_length(split_part(notacion_rima_del_tramo, ' · ', 1)) = v_fin::bigint - v_ini + 1
  )
);

comment on column public.anotacion_desviaciones.arquitectura_del_tramo_id is
  'Arquitectura de una estrofa integrada en la secuencia. Su rango es el de la desviación.';
comment on column public.anotacion_desviaciones.esquema_rima_del_tramo_id is
  'Esquema catalogado para la estrofa integrada. Nulo si queda por precisar.';

create function public.validar_forma_del_tramo_excepcional()
returns trigger language plpgsql set search_path = public as $funcion$
declare
  versos bigint := new.v_fin::bigint - new.v_ini + 1;
begin
  if not exists (
    select 1
    from public.arquitecturas_forma ar
    join public.formas_metricas f using (forma_id)
    join public.anotaciones_metricas a on a.anotacion_id = new.anotacion_id
    where ar.arquitectura_id = new.arquitectura_del_tramo_id
      and ar.activo and f.activo and f.tipo_registro = 'forma' and f.forma_id <> a.forma_id
      and versos between ar.unidad_versos_min and ar.unidad_versos_max
      and new.v_ini >= a.v_ini and new.v_fin <= a.v_fin
  ) then
    raise exception using errcode = '23514',
      message = 'La forma elegida debe corresponder a una estrofa del tamaño del tramo.';
  end if;

  if new.esquema_rima_del_tramo_id is not null and not exists (
    select 1 from public.esquemas_rima er
    where er.esquema_rima_id = new.esquema_rima_del_tramo_id
      and er.arquitectura_id = new.arquitectura_del_tramo_id and er.seccion_id is null
      and regexp_replace(er.notacion, '[[:space:]:|]', '', 'g') ~ '^[A-Za-z-]+$'
      and char_length(regexp_replace(er.notacion, '[[:space:]:|]', '', 'g')) = versos
  ) then
    raise exception using errcode = '23514',
      message = 'El esquema de rima debe pertenecer a la arquitectura del tramo y cubrir todos sus versos.';
  end if;
  if exists (
    select 1 from public.anotacion_desviaciones d
    where d.anotacion_id = new.anotacion_id and d.desviacion_id <> new.desviacion_id
      and d.arquitectura_del_tramo_id is not null
      and d.v_ini <= new.v_fin and new.v_ini <= d.v_fin
  ) then
    raise exception using errcode = '23514',
      message = 'Los tramos con una forma propia deben abarcar versos distintos.';
  end if;
  return new;
end;
$funcion$;

create trigger validar_forma_del_tramo_excepcional
before insert or update on public.anotacion_desviaciones
for each row when (new.arquitectura_del_tramo_id is not null)
execute function public.validar_forma_del_tramo_excepcional();

do $migracion$
declare
  guardado text := pg_get_functiondef('public.guardar_anotacion_metrica(jsonb)'::regprocedure);
  ficha text := pg_get_functiondef('public.ficha_publica_base_json(uuid,boolean)'::regprocedure);
  campos text := 'notacion_rima_observada, posiciones_del_patron, observaciones';
  valor text := $sql$nullif(v_item ->> 'notacion_rima_observada', ''),$sql$;
  -- El cierre de esta llamada precede al orden de jsonb_agg.
  dato text := $sql$'posiciones_del_patron', d.posiciones_del_patron
						)$sql$;
begin
  if strpos(guardado, campos) = 0 or strpos(guardado, valor) = 0 or strpos(ficha, dato) = 0 then
    raise exception 'No se encontró el contrato vigente de guardado y proyección de las desviaciones';
  end if;
  execute replace(replace(guardado, campos,
    'arquitectura_del_tramo_id, esquema_rima_del_tramo_id, notacion_rima_del_tramo, notacion_rima_observada, posiciones_del_patron, observaciones'),
    valor, $sql$nullif(v_item ->> 'arquitectura_del_tramo_id', '')::uuid,
        nullif(v_item ->> 'esquema_rima_del_tramo_id', '')::uuid,
        nullif(v_item ->> 'notacion_rima_del_tramo', ''),
        $sql$ || valor);
  execute replace(ficha, dato, dato || $sql$
    || coalesce((
      select jsonb_build_object('forma_del_tramo', jsonb_build_object(
        'forma', f.nombre, 'forma_slug', f.slug, 'arquitectura', ar.nombre,
        'arquitectura_slug', ar.slug, 'esquema', coalesce(er.notacion, d.notacion_rima_del_tramo)
      ))
      from public.arquitecturas_forma ar
      join public.formas_metricas f using (forma_id)
      left join public.esquemas_rima er on er.esquema_rima_id = d.esquema_rima_del_tramo_id
      where ar.arquitectura_id = d.arquitectura_del_tramo_id
    ), '{}'::jsonb)$sql$);
end;
$migracion$;

-- El análisis compacto conserva las desviaciones de la ficha y el perfil toma la forma
-- principal de cada secuencia. La estrofa integrada añade detalle a la desviación.
commit;
