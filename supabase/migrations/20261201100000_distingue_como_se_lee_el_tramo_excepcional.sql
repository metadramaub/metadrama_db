begin;

alter table public.anotacion_desviaciones add column tratamiento_extension text;
comment on column public.anotacion_desviaciones.tratamiento_extension is
  'Lectura del tramo excepcional. Continuar el patrón conserva los versos del pasaje y comprueba la arquitectura con los demás.';

-- Seis octosílabos consonantes con alternancia en la edición de Durá Celma.
-- El caso antiguo abarcaba la estrofa entera, con quintillas completas a ambos lados.
do $migracion$
declare
  tramo uuid;
  arquitectura uuid;
  esquema uuid;
begin
  select d.desviacion_id into tramo
  from public.anotacion_desviaciones d
  join public.anotaciones_metricas a using (anotacion_id)
  join public.secuencias_metricas s using (secuencia_id)
  join public.obras o using (obra_id)
  join public.formas_metricas f on f.forma_id = a.forma_id
  where lower(o.titulo) = 'el mercader amante' and f.slug = 'quintilla'
    and d.dimension = 'estructura' and d.relacion_norma = 'sobra'
    and d.v_ini = 1584 and d.v_fin = 1589;
  if tramo is not null then
    select ar.arquitectura_id, er.esquema_rima_id into strict arquitectura, esquema
    from public.formas_metricas f join public.arquitecturas_forma ar using (forma_id)
    join public.esquemas_rima er using (arquitectura_id)
    where f.slug = 'sextilla' and ar.slug = 'octosilabica' and ar.activo
      and er.seccion_id is null and er.notacion = 'ababab';
    update public.anotacion_desviaciones
    set relacion_norma = 'extension_excepcional', tratamiento_extension = 'otra_forma',
      arquitectura_del_tramo_id = arquitectura, esquema_rima_del_tramo_id = esquema
    where desviacion_id = tramo;
  end if;
end;
$migracion$;

update public.anotacion_desviaciones
set relacion_norma = 'extension_excepcional', tratamiento_extension = 'continuar_patron'
where dimension = 'estructura' and relacion_norma = 'sobra';

update public.anotacion_desviaciones
set tratamiento_extension = 'fragmento_patron'
where dimension = 'estructura' and relacion_norma = 'extension_excepcional'
  and posiciones_del_patron is not null and tratamiento_extension is null;

alter table public.anotacion_desviaciones
  add constraint anotacion_desviaciones_tratamiento_extension_check check (
    (tratamiento_extension is null or (
      dimension = 'estructura' and relacion_norma = 'extension_excepcional'
      and tratamiento_extension in ('misma_forma', 'fragmento_patron', 'otra_forma', 'continuar_patron')
    ))
    and (tratamiento_extension is distinct from 'otra_forma' or arquitectura_del_tramo_id is not null)
    and (arquitectura_del_tramo_id is null or (
      posiciones_del_patron is null and (tratamiento_extension is null or tratamiento_extension = 'otra_forma')
    ))
    and (posiciones_del_patron is null or tratamiento_extension is null
      or tratamiento_extension in ('misma_forma', 'fragmento_patron'))
  );

do $migracion$
declare
  guardado text := pg_get_functiondef('public.guardar_anotacion_metrica(jsonb)'::regprocedure);
  ficha text := pg_get_functiondef('public.ficha_publica_base_json(uuid,boolean)'::regprocedure);
  campos text := 'notacion_rima_observada, posiciones_del_patron, observaciones';
  valor text := $sql$nullif(v_item ->> 'notacion_rima_observada', ''),$sql$;
  dato text := $sql$'posiciones_del_patron', d.posiciones_del_patron$sql$;
  patron text := $sql$where item ->> 'notacion_rima_observada' is not null or item ->> 'posiciones_del_patron' is not null$sql$;
begin
  if strpos(guardado, campos) = 0 or strpos(guardado, valor) = 0
    or strpos(ficha, dato) = 0 or strpos(ficha, patron) = 0
  then raise exception 'No se encontró el contrato vigente de las desviaciones'; end if;
  execute replace(replace(guardado, campos, 'tratamiento_extension, ' || campos),
    valor, $sql$nullif(v_item ->> 'tratamiento_extension', ''), $sql$ || valor);
  execute replace(replace(ficha, dato, dato || $sql$, 'tratamiento_extension', d.tratamiento_extension$sql$),
    patron, patron || $sql$ or item ->> 'tratamiento_extension' = 'continuar_patron'$sql$);
end;
$migracion$;

commit;
