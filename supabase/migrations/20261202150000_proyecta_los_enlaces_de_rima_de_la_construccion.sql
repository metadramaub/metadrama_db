-- El diccionario de la ficha conserva los enlaces de las pautas usadas, el
-- remate opcional de las series y el repertorio de las medidas de orden libre.
do $$
declare
  definicion text := pg_get_functiondef('public.ficha_publica_construccion(jsonb)'::regprocedure);
  medida text := 'select m.esquema_metrico_id, m.tipo_secuencia,';
  rima text := 'select r.esquema_rima_id, r.notacion, r.tipo_secuencia';
  arquitectura text := '''longitud'', case when a.unidad_versos_min = a.unidad_versos_max then a.unidad_versos_min end,';
  ficha jsonb;
  obra uuid;
begin
  if strpos(definicion, 'remate_versos') = 0 then
    if strpos(definicion, medida) = 0 or strpos(definicion, rima) = 0 or strpos(definicion, arquitectura) = 0 then
      raise exception 'Cambió el diccionario de la construcción métrica de la ficha';
    end if;
    definicion := replace(definicion, medida, medida || $sql$
         (select array_agg(distinct mt.silabas order by mt.silabas)
          from public.esquema_metrico_opciones o join public.metros mt using (metro_id)
          where m.tipo_secuencia = 'conjunto' and o.esquema_metrico_id = m.esquema_metrico_id
         ) as medidas_admitidas,$sql$);
    definicion := replace(definicion, rima, rima || $sql$,
         (select jsonb_agg(jsonb_build_array(
            e.posicion_origen, e.posicion_destino, e.desplazamiento_bloque
          ) order by e.desplazamiento_bloque, e.posicion_origen, e.posicion_destino)
          from public.esquema_rima_enlaces e
          where e.esquema_rima_id = r.esquema_rima_id
            and e.bloque_origen = 1 and e.bloque_destino = 1
            and e.ubicacion_origen = 'final' and e.ubicacion_destino = 'final'
            and e.desplazamiento_bloque <> 0) as enlaces,
         case when r.tipo_secuencia = 'abierta' and exists (
           select 1 from public.arquitectura_rasgos ar
           join public.rasgos_metricos rasgo using (rasgo_id)
           where ar.arquitectura_id = r.arquitectura_id and ar.modalidad = 'definitoria'
             and rasgo.slug = 'encadenamiento_interior'
         ) then true end as encadenamiento_interior$sql$);
    definicion := replace(definicion, arquitectura, arquitectura || $sql$
      'remate_versos', (select min(s.versos_min)
        from public.estructuras_secciones s join public.formas_metricas f on f.forma_id = (
          select ar.forma_id from public.arquitecturas_forma ar where ar.arquitectura_id = a.arquitectura_id
        )
        where s.arquitectura_id = a.arquitectura_id and s.seccion_padre_id is null and f.nivel_estructural = 'serie'
          and s.tipo_seccion = 'remate' and s.versos_min = s.versos_max
          and s.repeticiones_min = 0 and s.repeticiones_max = 1
        having count(*) = 1),$sql$);
    execute definicion;
  end if;

  ficha := public.ficha_publica_construccion('{"metrica":{"secuencias":[]}}'::jsonb);
  if ficha #> '{metrica,patrones_construccion}' is distinct from '{}'::jsonb then
    raise exception 'El diccionario debe admitir una ficha sin secuencias';
  end if;

  select sm.obra_id into obra
  from public.secuencias_metricas sm
  join public.anotaciones_metricas am using (secuencia_id)
  join public.esquemas_rima r using (arquitectura_id)
  join public.esquema_rima_enlaces e using (esquema_rima_id)
  join public.obras_editoriales o using (obra_id)
  join public.vocabularios estado on estado.termino_id = o.estado
  where estado.termino = 'publicado' and o.visible_publico and r.modalidad = 'definitoria'
    and e.bloque_origen = 1 and e.bloque_destino = 1
    and e.ubicacion_origen = 'final' and e.ubicacion_destino = 'final' and e.desplazamiento_bloque <> 0
  limit 1;
  if obra is not null then
    ficha := public.ficha_publica_json(obra, false);
    if not coalesce(jsonb_path_exists(ficha, '$.metrica.patrones_construccion.rimas.*.enlaces[0]'), false) then
      raise exception 'La ficha no conserva los enlaces usados por sus series';
    end if;
  end if;
end $$;
