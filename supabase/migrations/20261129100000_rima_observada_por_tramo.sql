begin;

alter table public.anotacion_desviaciones
  add column notacion_rima_observada text,
  add constraint anotacion_desviaciones_notacion_rima_check check (
    notacion_rima_observada is null or (
      dimension = 'rima'
      and esquema_rima_observado_id is null
      and notacion_rima_observada ~ '^[A-Za-z-]+$'
      and char_length(notacion_rima_observada) = v_fin::bigint - v_ini + 1
    )
  );

comment on column public.anotacion_desviaciones.notacion_rima_observada is
  'Una letra o un guion por verso, de v_ini a v_fin. Las letras conservan su clase en la anotación a la que pertenecen.';

create function public.validar_solapamiento_rima_observada() returns trigger
language plpgsql
set search_path = ''
as $validar$
begin
  -- Serializa las escrituras de una misma anotación, también fuera del guardado V2.
  perform 1 from public.anotaciones_metricas
  where anotacion_id = new.anotacion_id for no key update;
  if exists (
    select 1 from public.anotacion_desviaciones d
    where d.anotacion_id = new.anotacion_id and d.desviacion_id <> new.desviacion_id
      and d.notacion_rima_observada is not null
      and d.v_ini <= new.v_fin and new.v_ini <= d.v_fin
  ) then
    raise exception using errcode = '23514',
      message = 'Las desviaciones con un esquema de rima observado deben abarcar versos distintos.';
  end if;
  return new;
end;
$validar$;

create trigger validar_solapamiento_rima_observada
before insert or update of anotacion_id, v_ini, v_fin, notacion_rima_observada
on public.anotacion_desviaciones
for each row when (new.notacion_rima_observada is not null)
execute function public.validar_solapamiento_rima_observada();

do $migracion$
declare
  guardado text := pg_get_functiondef('public.guardar_anotacion_metrica(jsonb)'::regprocedure);
  ficha text := pg_get_functiondef('public.ficha_publica_base_json(uuid,boolean)'::regprocedure);
  campo_guardado text := 'valor_rasgo_observado_id, observaciones';
  valor_guardado text := $sql$nullif(v_item ->> 'valor_rasgo_observado_id', '')::uuid,$sql$;
  campo_ficha text := $sql$'observaciones', d.observaciones$sql$;
  secuencia_ficha text := $sql$'desviaciones', coalesce(dseq.items, '[]'::jsonb)$sql$;
begin
  if strpos(guardado, campo_guardado) = 0 or strpos(guardado, valor_guardado) = 0 then
    raise exception 'No se encontró el guardado vigente de las desviaciones';
  end if;
  execute replace(
    replace(guardado, campo_guardado, 'valor_rasgo_observado_id, notacion_rima_observada, observaciones'),
    valor_guardado, valor_guardado || $sql$ nullif(v_item ->> 'notacion_rima_observada', ''),$sql$
  );

  if strpos(ficha, campo_ficha) = 0 or strpos(ficha, secuencia_ficha) = 0 then
    raise exception 'No se encontró la proyección vigente de las desviaciones';
  end if;
  execute replace(
    replace(ficha, campo_ficha, campo_ficha || $sql$, 'notacion_rima_observada', d.notacion_rima_observada$sql$),
    secuencia_ficha, secuencia_ficha || $sql$,
      'patron_rima_base', case when exists (
        select 1 from jsonb_array_elements(dseq.items) item
        where item ->> 'notacion_rima_observada' is not null
      ) then (
        select case when count(*) = 1 then min(er.notacion) end
        from public.esquemas_rima er
        where er.arquitectura_id = fo.arquitectura_id and er.seccion_id is null
          and er.modalidad = 'definitoria' and nullif(btrim(er.notacion), '') is not null
      ) end$sql$
  );
end;
$migracion$;

-- Un ensayo de escritura y relectura en un escenario transitorio.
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
  join public.vocabularios rol on rol.termino_id = e.role
  where e.activo and lower(rol.termino) in ('ip', 'admin') order by e.created_at limit 1;
  perform set_config('request.jwt.claim.sub', editor::text, true);

  select f.forma_id, ar.arquitectura_id, o.opcion_eleccion_id
  into strict forma, arquitectura, opcion
  from public.formas_metricas f
  join public.arquitecturas_forma ar using (forma_id)
  join public.grupos_eleccion_metrica g using (arquitectura_id)
  join public.opciones_eleccion_metrica o using (grupo_eleccion_id)
  join public.rasgo_valores v on v.valor_id = o.valor_rasgo_id
  where f.slug = 'romance' and ar.slug = 'octosilabica'
    and g.slug = 'vocales_asonancia' and g.activo and o.activo and v.nombre = 'o-o';

  begin
    insert into public.anotacion_escenarios_prueba(nombre, created_by, updated_by)
    values ('Ensayo de rima observada por tramo', editor, editor) returning escenario_id into escenario;
    entrada := jsonb_build_object(
      'escenario_id', escenario, 'orden', 1, 'forma_id', forma, 'arquitectura_id', arquitectura,
      'v_ini', 343, 'v_fin', 381, 'unidades', '[]'::jsonb,
      'elecciones', jsonb_build_array(jsonb_build_object('dimension', 'rasgo', 'opcion_eleccion_id', opcion)),
      'desviaciones', jsonb_build_array(
        jsonb_build_object('dimension','rima','relacion_norma','otra',
          'v_ini',379,'v_fin',381,'notacion_rima_observada','a-a'),
        jsonb_build_object('dimension','estructura','relacion_norma','extension_excepcional',
          'v_ini',343,'v_fin',381)
      )
    );
    anotacion := public.guardar_anotacion_metrica(entrada);
    entrada := entrada || jsonb_build_object('anotacion_id', anotacion);
    perform public.guardar_anotacion_metrica(entrada);
    set constraints all immediate;
    set constraints all deferred;
    if not exists (
      select 1 from public.anotacion_desviaciones d
      where d.anotacion_id = anotacion and d.dimension = 'rima'
        and d.v_ini = 379 and d.v_fin = 381 and d.notacion_rima_observada = 'a-a'
    ) then raise exception 'La anotación no conservó el esquema de rima observado'; end if;

    begin
      perform public.guardar_anotacion_metrica(jsonb_set(entrada,
        '{desviaciones,0,notacion_rima_observada}', '"aa"'::jsonb));
      raise exception 'El guardado aceptó una rima observada con longitud incorrecta';
    exception when check_violation then
      if sqlerrm not like '%anotacion_desviaciones_notacion_rima_check%' then raise; end if;
    end;

    begin
      insert into public.anotacion_desviaciones(
        anotacion_id, v_ini, v_fin, dimension, relacion_norma, notacion_rima_observada
      ) values (anotacion, 381, 381, 'rima', 'otra', '-');
      raise exception 'El guardado aceptó dos esquemas observados para el mismo verso';
    exception when check_violation then
      if sqlerrm not like '%deben abarcar versos distintos%' then raise; end if;
    end;

    raise exception using errcode = 'ZX001', message = 'Deshacer escenario de ensayo';
  exception when sqlstate 'ZX001' then null;
  end;
end;
$prueba$;

commit;
