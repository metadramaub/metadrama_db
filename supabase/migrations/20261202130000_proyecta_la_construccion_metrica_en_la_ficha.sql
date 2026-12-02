-- La ficha publicada y la vista previa leen la misma anotación efectiva. La jerarquía se
-- conserva aunque ninguna de sus partes haya necesitado una respuesta.
create or replace function public.ficha_publica_construccion(p_ficha jsonb)
returns jsonb
language sql
stable
set search_path = public
as $$
with secuencias as materialized (
  select s.value as ficha, s.ordinality as orden, a.anotacion_id, a.arquitectura_id
  from jsonb_array_elements(p_ficha #> '{metrica,secuencias}') with ordinality s
  left join lateral (
    select am.anotacion_id, am.arquitectura_id
    from public.anotaciones_metricas am
    where am.secuencia_id = (s.value ->> 'secuencia_id')::uuid
    order by am.orden, am.created_at, am.anotacion_id
    limit 1
  ) a on true
), unidades as materialized (
  select r.anotacion_id, r.realizacion_id, r.realizacion_padre_id, r.seccion_id,
         r.arquitectura_id, r.orden, r.v_ini, r.v_fin
  from secuencias s
  join public.anotacion_realizaciones r using (anotacion_id)
), elecciones as materialized (
  select e.anotacion_id, e.realizacion_id, coalesce(e.seccion_tratada_id, e.seccion_id) as seccion_id,
         e.eleccion_id, e.dimension, e.posicion_unidad, e.valor_texto,
         e.metro_id, e.esquema_metrico_id, e.variedad_id, e.repeticion_id
  from secuencias s
  join public.anotacion_elecciones e using (anotacion_id)
  where e.dimension in ('metro', 'rima', 'repeticion', 'combinacion', 'rasgo')
), secciones as materialized (
  select es.*
  from public.estructuras_secciones es
  join (
    select seccion_id from unidades where seccion_id is not null
    union
    select seccion_id from elecciones where seccion_id is not null
  ) usadas using (seccion_id)
), arquitecturas as materialized (
  select a.arquitectura_id, a.nombre, a.slug, f.nombre as forma, f.slug as forma_slug,
         a.unidad_versos_min, a.unidad_versos_max
  from public.arquitecturas_forma a
  join public.formas_metricas f using (forma_id)
  join (
    select arquitectura_id from secuencias where arquitectura_id is not null
    union
    select arquitectura_id from unidades where arquitectura_id is not null
    union
    select arquitectura_referenciada_id from secciones where arquitectura_referenciada_id is not null
    union
    select d.arquitectura_del_tramo_id from secuencias s
    join public.anotacion_desviaciones d using (anotacion_id)
    where d.arquitectura_del_tramo_id is not null
  ) usadas using (arquitectura_id)
), variedades as materialized (
  select v.variedad_id, v.nombre, v.esquema_metrico_id, v.esquema_rima_id
  from public.variedades_arquitectura v
  join (select distinct variedad_id from elecciones where variedad_id is not null) usadas using (variedad_id)
), ambitos as (
  select a.arquitectura_id, null::uuid as seccion_id, null::uuid as metro, null::uuid as rima
  from arquitecturas a
  union all
  select es.arquitectura_id, es.seccion_id, es.esquema_metrico_id, es.esquema_rima_id
  from secciones es
), patrones as materialized (
  select a.arquitectura_id, a.seccion_id,
         coalesce(a.metro, metros.esquema_metrico_id) as metro, rimas.esquema_rima_id as rima,
         quebrados.silabas as base_silabas
  from ambitos a
  left join lateral (
    select (array_agg(m.esquema_metrico_id))[1] as esquema_metrico_id
    from public.esquemas_metricos m
    where m.arquitectura_id = a.arquitectura_id
      and m.seccion_id is not distinct from a.seccion_id
      and not exists (
        select 1 from public.variedades_arquitectura v where v.esquema_metrico_id = m.esquema_metrico_id
      )
    having count(*) = 1
  ) metros on a.metro is null
  left join lateral (
    select min(mt.silabas) as silabas
    from public.esquemas_metricos m
    join public.esquema_metrico_opciones o using (esquema_metrico_id)
    join public.metros mt using (metro_id)
    where m.arquitectura_id = a.arquitectura_id
      and m.seccion_id is not distinct from a.seccion_id and o.rol = 'dominante'
      and exists (
        select 1 from public.preguntas_metricas p
        where p.arquitectura_id = a.arquitectura_id
          and coalesce(p.seccion_tratada_id, p.seccion_id) is not distinct from a.seccion_id
          and p.activo and p.slug = 'posiciones_pie_quebrado' and p.selecciones_min = 0
      )
    having count(distinct mt.silabas) = 1
  ) quebrados on true
  left join lateral (
    select (array_agg(r.esquema_rima_id))[1] as esquema_rima_id
    from public.esquemas_rima r
    where r.arquitectura_id = a.arquitectura_id and r.modalidad = 'definitoria'
      and case when a.rima is not null then r.esquema_rima_id = a.rima
               else r.seccion_id is not distinct from a.seccion_id end
    having count(*) = 1
  ) rimas on true
), esquemas_metro as materialized (
  select m.esquema_metrico_id, m.tipo_secuencia,
         (select jsonb_agg(pos.silabas order by indice.n)
          from lateral generate_series(1, (select max(p.posicion)
            from public.esquema_metrico_posiciones p where p.esquema_metrico_id = m.esquema_metrico_id)) indice(n)
          left join lateral (
            select min(mt.silabas) as silabas
            from public.esquema_metrico_posiciones ep join public.metros mt using (metro_id)
            where ep.esquema_metrico_id = m.esquema_metrico_id and ep.posicion = indice.n
            having count(distinct mt.silabas) = 1 and not bool_or(ep.opcional)
          ) pos on true) as posiciones
  from public.esquemas_metricos m
  join (
    select metro from patrones where metro is not null
    union
    select esquema_metrico_id from variedades
    union
    select esquema_metrico_id from elecciones where esquema_metrico_id is not null
  ) usados on usados.metro = m.esquema_metrico_id
), esquemas_rima as materialized (
  select r.esquema_rima_id, r.notacion, r.tipo_secuencia
  from public.esquemas_rima r
  join (
    select rima from patrones where rima is not null
    union
    select esquema_rima_id from variedades
  ) usados on usados.rima = r.esquema_rima_id
), repeticiones as materialized (
  select r.repeticion_id, r.nombre, r.tipo, r.materializa_seccion_id, r.extension_desde_seccion_id,
         (select jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
            'bloque', p.bloque, 'posicion', p.posicion,
            'bloque_origen', p.bloque_origen, 'posicion_origen', p.posicion_origen,
            'etiqueta', p.etiqueta_funcional, 'condicion', p.condicion
          )) order by p.bloque, p.posicion)
          from public.repeticion_posiciones p where p.repeticion_id = r.repeticion_id) as posiciones
  from public.repeticiones_metricas r
  where exists (select 1 from elecciones e where e.repeticion_id = r.repeticion_id)
     or (r.modalidad = 'definitoria' and exists (
       select 1 from arquitecturas a where a.arquitectura_id = r.arquitectura_id
     ))
), unidades_indizadas as materialized (
  select u.*, row_number() over (
    partition by u.anotacion_id order by u.v_ini, u.orden, u.realizacion_id) - 1 as indice
  from unidades u
), unidades_por_anotacion as (
  -- La referencia al padre es un índice dentro de la secuencia. Solo hace falta
  -- el UUID de las realizaciones que son dueñas de alguna respuesta.
  select u.anotacion_id, jsonb_agg(jsonb_build_array(
    u.v_ini, u.v_fin, padre.indice, u.seccion_id, u.arquitectura_id, respondida.realizacion_id
  ) order by u.indice) as datos
  from unidades_indizadas u
  left join unidades_indizadas padre on padre.realizacion_id = u.realizacion_padre_id
  left join (
    select distinct realizacion_id from elecciones where realizacion_id is not null
  ) respondida on respondida.realizacion_id = u.realizacion_id
  group by u.anotacion_id
), medidas_por_anotacion as (
  select e.anotacion_id, jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
      'unidad', e.realizacion_id, 'seccion', e.seccion_id, 'posicion', e.posicion_unidad,
      'silabas', m.silabas, 'texto', nullif(btrim(e.valor_texto), ''), 'patron', e.esquema_metrico_id
    )) order by e.eleccion_id) as datos
  from elecciones e left join public.metros m using (metro_id)
  where e.dimension = 'metro' and (m.silabas is not null or e.esquema_metrico_id is not null
      or nullif(btrim(e.valor_texto), '') is not null)
  group by e.anotacion_id
), repeticiones_por_anotacion as (
  select e.anotacion_id, jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
      'unidad', e.realizacion_id, 'seccion', e.seccion_id, 'posicion', e.posicion_unidad,
      'patron', e.repeticion_id, 'texto', nullif(btrim(e.valor_texto), '')
    )) order by e.eleccion_id) as datos
  from elecciones e
  where e.dimension = 'repeticion' and (e.repeticion_id is not null or nullif(btrim(e.valor_texto), '') is not null)
  group by e.anotacion_id
), ficha as (
  select coalesce(jsonb_agg(case when s.anotacion_id is null then s.ficha else
    s.ficha || jsonb_build_object('construccion', jsonb_strip_nulls(jsonb_build_object(
      'unidades', u.datos, 'medidas', m.datos, 'repeticiones', r.datos
    ))) end order by s.orden), '[]'::jsonb) as secuencias
  from secuencias s
  left join unidades_por_anotacion u using (anotacion_id)
  left join medidas_por_anotacion m using (anotacion_id)
  left join repeticiones_por_anotacion r using (anotacion_id)
), catalogo as (
  select jsonb_strip_nulls(jsonb_build_object(
    'arquitecturas', (select jsonb_object_agg(a.arquitectura_id, jsonb_build_object(
      'nombre', a.nombre, 'slug', a.slug, 'forma', a.forma, 'forma_slug', a.forma_slug,
      'metro', p.metro, 'rima', p.rima, 'base_silabas', p.base_silabas,
      'longitud', case when a.unidad_versos_min = a.unidad_versos_max then a.unidad_versos_min end,
      'repeticiones', (select jsonb_agg(r.repeticion_id order by r.repeticion_id)
        from public.repeticiones_metricas r where r.arquitectura_id = a.arquitectura_id and r.modalidad = 'definitoria')
    )) from arquitecturas a join patrones p on p.arquitectura_id = a.arquitectura_id and p.seccion_id is null),
    'secciones', (select jsonb_object_agg(s.seccion_id, jsonb_build_object(
      'nombre', coalesce(s.nombre, s.slug), 'tipo', s.tipo_seccion, 'padre', s.seccion_padre_id,
      'arquitectura', s.arquitectura_referenciada_id, 'metro', p.metro, 'rima', p.rima,
      'base_silabas', p.base_silabas
    )) from secciones s join patrones p using (seccion_id)),
    'metros', (select jsonb_object_agg(m.esquema_metrico_id, to_jsonb(m) - 'esquema_metrico_id') from esquemas_metro m),
    'rimas', (select jsonb_object_agg(r.esquema_rima_id, to_jsonb(r) - 'esquema_rima_id') from esquemas_rima r),
    'variedades', (select jsonb_object_agg(v.variedad_id, jsonb_build_object(
      'nombre', v.nombre, 'metro', v.esquema_metrico_id, 'rima', v.esquema_rima_id
    )) from variedades v),
    'repeticiones', (select jsonb_object_agg(r.repeticion_id, to_jsonb(r) - 'repeticion_id') from repeticiones r)
  )) as datos
)
select case when jsonb_typeof(p_ficha -> 'metrica') = 'object' then
  jsonb_set(p_ficha, '{metrica}', (p_ficha -> 'metrica') ||
    jsonb_build_object('secuencias', ficha.secuencias, 'patrones_construccion', catalogo.datos))
  else p_ficha end
from ficha cross join catalogo;
$$;

revoke all on function public.ficha_publica_construccion(jsonb) from public, anon, authenticated;

do $$
declare
  definicion text := pg_get_functiondef('public.ficha_publica_json(uuid,boolean)'::regprocedure);
  anterior text := 'return jsonb_set(v_payload, ''{metrica,secuencias}'', v_sequences, true);';
  nueva text := 'return public.ficha_publica_construccion(jsonb_set(v_payload, ''{metrica,secuencias}'', v_sequences, true));';
  obra uuid;
  comprobacion jsonb;
begin
  if position(nueva in definicion) = 0 then
    if position(anterior in definicion) = 0 then
      raise exception 'Cambió el punto de entrada de la construcción métrica de la ficha';
    end if;
    execute replace(definicion, anterior, nueva);
  end if;

  comprobacion := public.ficha_publica_construccion('{"metrica":{"secuencias":[]}}'::jsonb);
  if comprobacion #> '{metrica,patrones_construccion}' is distinct from '{}'::jsonb then
    raise exception 'La construcción métrica debe admitir una ficha sin secuencias';
  end if;

  select sm.obra_id into obra
  from public.secuencias_metricas sm
  join public.anotaciones_metricas a using (secuencia_id)
  join public.anotacion_realizaciones r using (anotacion_id)
  join public.obras_editoriales o using (obra_id)
  join public.vocabularios estado on estado.termino_id = o.estado
  where estado.termino in ('publicado', 'vista_previa', 'listo_para_publicar')
  limit 1;
  if obra is not null then
    comprobacion := public.ficha_publica_json(obra, true);
    if comprobacion is not null and jsonb_typeof(comprobacion #> '{metrica,patrones_construccion}') is distinct from 'object' then
      raise exception 'La ficha con realizaciones no proyectó los patrones de la construcción';
    end if;
  end if;
end $$;
