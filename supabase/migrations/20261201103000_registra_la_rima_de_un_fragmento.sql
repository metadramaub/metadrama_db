begin;

alter table public.anotacion_desviaciones
  drop constraint if exists anotacion_desviaciones_rima_del_tramo_check;

alter table public.anotacion_desviaciones
  add constraint anotacion_desviaciones_rima_del_tramo_check check (
    notacion_rima_del_tramo is null or (
      (arquitectura_del_tramo_id is not null or tratamiento_extension is not distinct from 'fragmento_patron')
      and esquema_rima_del_tramo_id is null
      and notacion_rima_del_tramo ~ '^[A-Za-z-]+( · [a-z][a-z0-9_-]*)?$'
      and char_length(split_part(notacion_rima_del_tramo, ' · ', 1)) = v_fin::bigint - v_ini + 1
    )
  );

comment on column public.anotacion_desviaciones.notacion_rima_del_tramo is
  'Esquema de rima local de una forma integrada o de un fragmento del patrón. Un signo por verso del tramo.';

do $migracion$
declare
  ficha text := pg_get_functiondef('public.ficha_publica_base_json(uuid,boolean)'::regprocedure);
  campo text := $sql$'tratamiento_extension', d.tratamiento_extension$sql$;
  nuevo_campo text := $sql$'notacion_rima_del_tramo', case
        when d.tratamiento_extension = 'fragmento_patron' then d.notacion_rima_del_tramo end$sql$;
begin
  if strpos(ficha, campo) = 0 then
    raise exception 'No se encontró el contrato vigente de las desviaciones de la ficha';
  end if;
  if strpos(ficha, nuevo_campo) = 0 then
    execute replace(ficha, campo, campo || ', ' || nuevo_campo);
  end if;
end;
$migracion$;

commit;
