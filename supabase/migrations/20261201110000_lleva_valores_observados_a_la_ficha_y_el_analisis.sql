begin;

do $migracion$
declare
  ficha text := pg_get_functiondef('public.ficha_publica_base_json(uuid,boolean)'::regprocedure);
  analisis text := pg_get_functiondef('public.analisis_obra_publico_json(uuid)'::regprocedure);
  relacion text := $sql$'relacion_norma', d.relacion_norma,$sql$;
  desviaciones text := $sql$'desviaciones', coalesce(s.value -> 'desviaciones', '[]'::jsonb)$sql$;
  valores text := $sql$
    'metro_observado', (
      select jsonb_build_object('id', m.metro_id, 'slug', m.slug, 'nombre', m.nombre, 'silabas', m.silabas)
      from public.metros m where m.metro_id = d.metro_observado_id
    ),
    'esquema_rima_observado', (
      select jsonb_build_object('id', er.esquema_rima_id, 'slug', er.slug, 'nombre', er.nombre, 'notacion', er.notacion)
      from public.esquemas_rima er where er.esquema_rima_id = d.esquema_rima_observado_id
    ),
    'seccion_observada', (
      select jsonb_build_object('id', ss.seccion_id, 'slug', ss.slug, 'nombre', ss.nombre)
      from public.estructuras_secciones ss where ss.seccion_id = d.seccion_observada_id
    ),
    'repeticion_observada', (
      select jsonb_build_object('id', rm.repeticion_id, 'slug', rm.slug, 'nombre', rm.nombre)
      from public.repeticiones_metricas rm where rm.repeticion_id = d.repeticion_observada_id
    ),
    'rasgo_observado', (
      select jsonb_build_object('id', rv.valor_id, 'slug', rv.slug, 'nombre', rv.nombre,
        'rasgo_id', r.rasgo_id, 'rasgo_slug', r.slug, 'rasgo_nombre', r.nombre)
      from public.rasgo_valores rv join public.rasgos_metricos r using (rasgo_id)
      where rv.valor_id = d.valor_rasgo_observado_id
    ),
  $sql$;
begin
  if strpos(ficha, $sql$'metro_observado',$sql$) = 0 then
    if strpos(ficha, relacion) = 0 then
      raise exception 'No se encontró la proyección de las desviaciones de la ficha';
    end if;
    execute replace(ficha, relacion, relacion || valores);
  end if;
  if strpos(analisis, $sql$'patron_rima_base',$sql$) = 0 then
    if strpos(analisis, desviaciones) = 0 then
      raise exception 'No se encontró la proyección de las desviaciones del análisis';
    end if;
    execute replace(analisis, desviaciones, desviaciones || $sql$,
      'patron_rima_base', s.value -> 'patron_rima_base',
      'patron_metro_base', s.value -> 'patron_metro_base'
    $sql$);
  end if;
end;
$migracion$;

commit;
