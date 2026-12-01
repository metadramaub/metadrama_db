begin;

alter table public.anotacion_desviaciones add column if not exists versos_adicionales jsonb;
comment on column public.anotacion_desviaciones.versos_adicionales is
  'Medida y clase de rima observadas por verso adicional, con la unidad de referencia si la rima es estrófica.';

create or replace function public.detalle_adicional_valido(detalle jsonb, inicio integer, fin integer)
returns boolean language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(detalle) <> 'array' then false else
    (select count(*) = count(distinct elem ->> 'verso') and coalesce(bool_and(case
      when (elem ->> 'verso') ~ '^[0-9]{1,10}$' then
        (elem ->> 'verso')::bigint between inicio and fin
        and elem ?& array['silabas', 'rima', 'unidad_rima']
        and jsonb_typeof(elem -> 'verso') = 'number'
        and (elem -> 'silabas' = 'null'::jsonb or (jsonb_typeof(elem -> 'silabas') = 'number'
          and (elem ->> 'silabas') ~ '^[1-9][0-9]?$'))
        and (elem -> 'rima' = 'null'::jsonb or (jsonb_typeof(elem -> 'rima') = 'string'
          and (elem ->> 'rima') ~ '^[A-Za-z-]$'))
        and (elem -> 'unidad_rima' = 'null'::jsonb or (jsonb_typeof(elem -> 'unidad_rima') = 'number'
          and (elem ->> 'unidad_rima') ~ '^[1-9][0-9]{0,9}$' and ((elem ->> 'rima') ~ '^[A-Za-z]$') is true))
      else false end), true)
      from jsonb_array_elements(detalle) elem)
  end
$$;

alter table public.anotacion_desviaciones
  drop constraint if exists anotacion_desviaciones_versos_adicionales_check,
  add constraint anotacion_desviaciones_versos_adicionales_check check (
    versos_adicionales is null or (
      dimension = 'estructura' and relacion_norma = 'extension_excepcional'
      and tratamiento_extension is not distinct from 'continuar_patron'
      and public.detalle_adicional_valido(versos_adicionales, v_ini, v_fin) is true
    )
  );

do $migracion$
declare
  guardado text := pg_get_functiondef('public.guardar_anotacion_metrica(jsonb)'::regprocedure);
  ficha text := pg_get_functiondef('public.ficha_publica_base_json(uuid,boolean)'::regprocedure);
  dominio text := pg_get_functiondef('public.ficha_publica_dominio_json(uuid,boolean)'::regprocedure);
  analisis text := pg_get_functiondef('public.analisis_obra_publico_json(uuid)'::regprocedure);
  validar text := pg_get_functiondef('public.validar_anotacion_desviacion()'::regprocedure);
  campos text := 'notacion_rima_del_tramo, rima_del_tramo_heredada';
  valores text := $sql$coalesce((v_item ->> 'rima_del_tramo_heredada')::boolean, false),$sql$;
  relacion text := $sql$'relacion_norma', d.relacion_norma,$sql$;
  posiciones text := $sql$item ->> 'posiciones_del_patron' is not null$sql$;
  variantes text := $sql$'variedades', v_varieties$sql$;
  patron text := $sql$'patron_metro_base', s.value -> 'patron_metro_base'$sql$;
begin
  if strpos(guardado, 'rima_del_tramo_heredada, versos_adicionales') = 0 then
    if strpos(guardado, campos) = 0 or strpos(guardado, valores) = 0 then
      raise exception 'No se encontró el guardado de las desviaciones de extensión';
    end if;
    execute replace(replace(guardado, campos, campos || ', versos_adicionales'),
      valores, valores || $sql$ nullif(nullif(v_item -> 'versos_adicionales', 'null'), '[]'),$sql$);
  end if;
  if strpos(ficha, $sql$'versos_adicionales', d.versos_adicionales$sql$) = 0 then
    if strpos(ficha, relacion) = 0 or strpos(ficha, posiciones) = 0 then
      raise exception 'No se encontró la proyección de las desviaciones y los patrones de la ficha';
    end if;
    execute replace(replace(ficha, relacion, relacion || $sql$
      'versos_adicionales', d.versos_adicionales,$sql$), posiciones,
      posiciones || $sql$ or item ->> 'versos_adicionales' is not null$sql$);
  end if;
  if strpos(dominio, $sql$'unidades_rima',$sql$) = 0 then
    if strpos(dominio, variantes) = 0 then raise exception 'No se encontró la secuencia de la ficha'; end if;
    execute replace(dominio, variantes, variantes || $sql$,
        'unidades_rima', case when exists (
          select 1 from jsonb_array_elements(v_sequence -> 'desviaciones') d
          where d ->> 'versos_adicionales' is not null
        ) then (
          select jsonb_agg(jsonb_build_object('v_ini', r.v_ini, 'v_fin', r.v_fin) order by r.v_ini)
          from public.anotacion_realizaciones r
          where r.anotacion_id = v_annotation_id and r.realizacion_padre_id is null
        ) end$sql$);
  end if;
  if strpos(analisis, $sql$'unidades_rima',$sql$) = 0 then
    if strpos(analisis, patron) = 0 then raise exception 'No se encontró el patrón de base del análisis'; end if;
    execute replace(analisis, patron, patron || $sql$, 'unidades_rima', s.value -> 'unidades_rima'$sql$);
  end if;
  if strpos(validar, 'new.versos_adicionales') = 0 then
    if strpos(validar, 'return new;') = 0 then raise exception 'No se encontró la validación de la desviación'; end if;
    execute replace(validar, 'return new;', $sql$
      if jsonb_typeof(new.versos_adicionales) = 'array' and exists (
        select 1 from jsonb_array_elements(new.versos_adicionales) dato
        where dato ->> 'unidad_rima' is not null and not exists (
          select 1 from public.anotacion_realizaciones r
          where r.anotacion_id = new.anotacion_id and r.realizacion_padre_id is null
            and r.v_ini::text = dato ->> 'unidad_rima'
        )
      ) then
        raise exception using errcode = '23514', message = 'La estrofa de referencia no pertenece a la secuencia';
      end if;
      return new;
    $sql$);
  end if;

  if public.detalle_adicional_valido('[{"verso":2901,"silabas":5,"rima":"a","unidad_rima":null}]', 2901, 2901) is not true
    or public.detalle_adicional_valido('[{"verso":2900,"silabas":5,"rima":"a","unidad_rima":null}]', 2901, 2901) is not false then
    raise exception 'Falló la validación del detalle de los versos adicionales';
  end if;
end;
$migracion$;

commit;
