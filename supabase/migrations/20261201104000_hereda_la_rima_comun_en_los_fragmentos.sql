begin;

alter table public.anotacion_desviaciones
  add column if not exists rima_del_tramo_heredada boolean not null default false;

alter table public.anotacion_desviaciones
  drop constraint if exists anotacion_desviaciones_rima_heredada_check,
  add constraint anotacion_desviaciones_rima_heredada_check check (
    not rima_del_tramo_heredada or (
      tratamiento_extension is not distinct from 'fragmento_patron'
      and posiciones_del_patron is not null and notacion_rima_del_tramo is not null
    )
  );

comment on column public.anotacion_desviaciones.rima_del_tramo_heredada is
  'La notación del tramo reproduce la rima común de las unidades completas y se recalcula al editar.';

do $migracion$
declare
  guardado text := pg_get_functiondef('public.guardar_anotacion_metrica(jsonb)'::regprocedure);
  campo text := 'esquema_rima_del_tramo_id, notacion_rima_del_tramo';
  valor text := $sql$nullif(v_item ->> 'notacion_rima_del_tramo', ''),$sql$;
begin
  if strpos(guardado, 'notacion_rima_del_tramo, rima_del_tramo_heredada') > 0 then return; end if;
  if strpos(guardado, campo) = 0 or strpos(guardado, valor) = 0 then
    raise exception 'No se encontró el guardado vigente de la rima del tramo';
  end if;
  execute replace(replace(guardado, campo,
    campo || ', rima_del_tramo_heredada'),
    valor, valor || $sql$
        coalesce((v_item ->> 'rima_del_tramo_heredada')::boolean, false),$sql$);
end;
$migracion$;

commit;
