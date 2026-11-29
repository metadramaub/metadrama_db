begin;

alter table public.anotacion_desviaciones add column posiciones_del_patron integer[];

comment on column public.anotacion_desviaciones.posiciones_del_patron is
  'Posiciones de la unidad fija, una por verso del tramo y en orden. Nulo cuando no se conoce la correspondencia.';

create function public.validar_posiciones_del_fragmento() returns trigger
language plpgsql set search_path = ''
as $validar$
declare
  longitud integer;
begin
  select case when ar.unidad_versos_min = ar.unidad_versos_max then ar.unidad_versos_max end
  into longitud
  from public.anotaciones_metricas a
  join public.arquitecturas_forma ar using (arquitectura_id)
  where a.anotacion_id = new.anotacion_id
  for no key update of a;

  if new.dimension <> 'estructura' or new.relacion_norma <> 'extension_excepcional'
    or longitud is null or new.v_fin::bigint - new.v_ini + 1 >= longitud
    or cardinality(new.posiciones_del_patron) <> new.v_fin::bigint - new.v_ini + 1
    or array_ndims(new.posiciones_del_patron) is distinct from 1
    or array_lower(new.posiciones_del_patron, 1) is distinct from 1
    or exists (
      select 1 from unnest(new.posiciones_del_patron) with ordinality as p(posicion, orden)
      where p.posicion is null or p.posicion not between 1 and longitud or
        (p.orden > 1 and p.posicion <= new.posiciones_del_patron[(p.orden - 1)::integer])
    )
  then
    raise exception using errcode = '23514', message = 'El fragmento requiere una posición válida del patrón por cada verso, en orden y sin repetir.';
  end if;

  if exists (
    select 1 from public.anotacion_desviaciones d
    where d.anotacion_id = new.anotacion_id and d.desviacion_id <> new.desviacion_id
      and d.posiciones_del_patron is not null and d.v_ini <= new.v_fin and new.v_ini <= d.v_fin
  ) then
    raise exception using errcode = '23514', message = 'Cada verso puede corresponder a una sola posición del patrón.';
  end if;
  return new;
end;
$validar$;

create trigger validar_posiciones_del_fragmento
before insert or update of anotacion_id, dimension, relacion_norma, v_ini, v_fin, posiciones_del_patron
on public.anotacion_desviaciones
for each row when (new.posiciones_del_patron is not null)
execute function public.validar_posiciones_del_fragmento();

do $migracion$
declare
  guardado text := pg_get_functiondef('public.guardar_anotacion_metrica(jsonb)'::regprocedure);
  ficha text := pg_get_functiondef('public.ficha_publica_base_json(uuid,boolean)'::regprocedure);
  campos text := 'notacion_rima_observada, observaciones';
  valor text := $sql$nullif(v_item ->> 'notacion_rima_observada', ''),$sql$;
  dato text := $sql$'notacion_rima_observada', d.notacion_rima_observada$sql$;
  condicion text := $sql$where item ->> 'notacion_rima_observada' is not null$sql$;
  seccion text := $sql$'patron_rima_base', case when exists ($sql$;
begin
  if strpos(guardado, campos) = 0 or strpos(guardado, valor) = 0
     or strpos(ficha, dato) = 0 or strpos(ficha, condicion) = 0 or strpos(ficha, seccion) = 0
  then raise exception 'No se encontró el contrato vigente de guardado y lectura de las desviaciones'; end if;

  execute replace(replace(guardado, campos, 'notacion_rima_observada, posiciones_del_patron, observaciones'),
    valor, valor || $sql$
      case when nullif(v_item -> 'posiciones_del_patron', 'null'::jsonb) is not null then array(
        select p.valor::integer from jsonb_array_elements_text(v_item -> 'posiciones_del_patron')
        with ordinality as p(valor, orden) order by p.orden
      ) end,$sql$);

  execute replace(replace(replace(ficha, dato, dato || $sql$, 'posiciones_del_patron', d.posiciones_del_patron$sql$),
    condicion, condicion || $sql$ or item ->> 'posiciones_del_patron' is not null$sql$),
    seccion, $sql$
      'patron_metro_base', case when exists (
        select 1 from jsonb_array_elements(dseq.items) item where item ->> 'posiciones_del_patron' is not null
      ) then (
        select jsonb_agg(medida.silabas order by medida.posicion)
        from (
          select n.posicion, case when count(distinct m.silabas) = 1 then min(m.silabas) end as silabas
          from public.arquitecturas_forma ar
          cross join lateral generate_series(1, ar.unidad_versos_max) n(posicion)
          left join public.esquemas_metricos em on em.arquitectura_id = ar.arquitectura_id and em.seccion_id is null
          left join public.esquema_metrico_posiciones p on p.esquema_metrico_id = em.esquema_metrico_id and p.posicion = n.posicion
          left join public.metros m on m.metro_id = p.metro_id
          where ar.arquitectura_id = fo.arquitectura_id and ar.unidad_versos_min = ar.unidad_versos_max
          group by n.posicion
        ) medida
      ) end,
    $sql$ || seccion);
end;
$migracion$;

do $prueba$
declare
  editor uuid;
  escenario uuid;
  anotacion uuid;
  forma uuid;
  arquitectura uuid;
  opcion uuid;
  entrada jsonb;
begin
  select e.user_id into strict editor from public.editores e
  join public.vocabularios r on r.termino_id = e.role
  where e.activo and lower(r.termino) in ('ip','admin') order by e.user_id limit 1;
  perform set_config('request.jwt.claim.sub', editor::text, true);
  select f.forma_id, ar.arquitectura_id, o.opcion_eleccion_id into strict forma, arquitectura, opcion
  from public.formas_metricas f join public.arquitecturas_forma ar using (forma_id)
  join public.grupos_eleccion_metrica g using (arquitectura_id)
  join public.opciones_eleccion_metrica o using (grupo_eleccion_id)
  join public.rasgo_valores v on v.valor_id = o.valor_rasgo_id
  where f.slug = 'seguidilla' and ar.slug = 'simple' and g.slug = 'vocales_asonancia'
    and g.activo and o.activo and v.nombre = 'e-o';

  begin
    insert into public.anotacion_escenarios_prueba(nombre, created_by, updated_by)
    values ('Ensayo de posiciones del fragmento', editor, editor) returning escenario_id into escenario;
    entrada := jsonb_build_object('escenario_id', escenario, 'orden', 1,
      'forma_id', forma, 'arquitectura_id', arquitectura, 'v_ini', 886, 'v_fin', 887,
      'unidades', '[]'::jsonb, 'elecciones', jsonb_build_array(jsonb_build_object('dimension', 'rasgo', 'opcion_eleccion_id', opcion)),
      'desviaciones', jsonb_build_array(jsonb_build_object('dimension', 'estructura',
        'relacion_norma', 'extension_excepcional', 'v_ini', 886, 'v_fin', 887, 'posiciones_del_patron', array[3,4])));
    anotacion := public.guardar_anotacion_metrica(entrada);
    entrada := entrada || jsonb_build_object('anotacion_id', anotacion);
    perform public.guardar_anotacion_metrica(entrada);
    set constraints all immediate;
    set constraints all deferred;
    if not exists (select 1 from public.anotacion_desviaciones d where d.anotacion_id = anotacion
       and d.v_ini = 886 and d.v_fin = 887 and d.posiciones_del_patron = array[3,4])
    then raise exception 'La anotación no conservó las posiciones tercera y cuarta'; end if;
    begin
      perform public.guardar_anotacion_metrica(jsonb_set(entrada, '{desviaciones,0,posiciones_del_patron}', '[3,5]'));
      raise exception 'El guardado aceptó una posición fuera del patrón';
    exception when check_violation then
      if sqlerrm not like 'El fragmento requiere %' then raise; end if;
    end;
    perform public.guardar_anotacion_metrica(entrada #- '{desviaciones,0,posiciones_del_patron}');
    if not exists (select 1 from public.anotacion_desviaciones d where d.anotacion_id = anotacion
       and d.posiciones_del_patron is null) then raise exception 'La anotación asignó posiciones sin declaración'; end if;
    raise exception using errcode = 'ZX001', message = 'Deshacer escenario de ensayo';
  exception when sqlstate 'ZX001' then null;
  end;
end;
$prueba$;

commit;
