begin;

-- Se guarda el tramo atestiguado en la desviación. El rango de la secuencia
-- y la numeración editorial siguen siendo los de la edición.
alter table public.anotacion_desviaciones
  drop constraint anotacion_desviaciones_relacion_dimension_check,
  drop constraint anotacion_desviaciones_relacion_norma_check,
  add constraint anotacion_desviaciones_relacion_norma_check check (
    relacion_norma in ('falta','sobra','menor_que_norma','mayor_que_norma','otra','extension_excepcional')
  ),
  add constraint anotacion_desviaciones_relacion_dimension_check check (
    case dimension
      when 'metro' then relacion_norma in ('menor_que_norma','mayor_que_norma','otra')
      when 'rima' then relacion_norma = 'otra'
      when 'estructura' then relacion_norma in ('falta','sobra','menor_que_norma','mayor_que_norma','otra','extension_excepcional')
      when 'repeticion' then relacion_norma in ('falta','sobra','otra')
      when 'rasgo' then relacion_norma in ('falta','sobra','otra')
      else false
    end
  );

-- Recorrido de escritura, relectura y segunda escritura sobre un escenario
-- transitorio. El subbloque deshace exclusivamente sus propias filas.
do $prueba$
declare
  editor uuid;
  escenario uuid;
  caso record;
  anotacion uuid;
  asonancia uuid;
  entrada jsonb;
begin
  select e.user_id into strict editor from public.editores e
  join public.vocabularios r on r.termino_id = e.role
  where e.activo and lower(r.termino) in ('ip','admin') order by e.created_at limit 1;
  perform set_config('request.jwt.claim.sub', editor::text, true);
  begin
    insert into public.anotacion_escenarios_prueba(nombre, created_by, updated_by)
    values ('Ensayo de extensión excepcional',editor,editor) returning escenario_id into escenario;
    for caso in
      select f.forma_id,a.arquitectura_id,c.*
      from (values ('romance','octosilabica',787,885,1), ('seguidilla','simple',886,887,2))
        c(forma,arquitectura,inicio,fin,orden)
      left join public.formas_metricas f on f.slug=c.forma and f.activo
      left join public.arquitecturas_forma a on a.forma_id=f.forma_id and a.slug=c.arquitectura and a.activo
    loop
      select o.opcion_eleccion_id into strict asonancia
      from public.opciones_eleccion_metrica o join public.grupos_eleccion_metrica g using(grupo_eleccion_id)
      join public.rasgo_valores v on v.valor_id=o.valor_rasgo_id
      where g.arquitectura_id=caso.arquitectura_id and g.slug='vocales_asonancia'
        and g.activo and o.activo and v.nombre='e-o';
      entrada := jsonb_build_object('escenario_id',escenario,'orden',caso.orden,'forma_id',caso.forma_id,
        'arquitectura_id',caso.arquitectura_id,'v_ini',caso.inicio,'v_fin',caso.fin,'unidades','[]'::jsonb,
        'elecciones',jsonb_build_array(jsonb_build_object('dimension','rasgo','opcion_eleccion_id',asonancia)),
        'desviaciones',jsonb_build_array(jsonb_build_object('dimension','estructura',
          'relacion_norma','extension_excepcional','v_ini',caso.inicio,'v_fin',caso.fin)));
      anotacion := public.guardar_anotacion_metrica(entrada);
      perform public.guardar_anotacion_metrica(entrada || jsonb_build_object('anotacion_id',anotacion));
      set constraints all immediate;
      set constraints all deferred;
      if (select count(*) from public.anotacion_desviaciones d
          where d.anotacion_id=anotacion and d.relacion_norma='extension_excepcional'
            and d.v_ini=caso.inicio and d.v_fin=caso.fin) <> 1
        or exists(select 1 from public.anotacion_realizaciones u where u.anotacion_id=anotacion)
      then raise exception 'No se conservó la extensión de %',caso.forma; end if;
    end loop;
    raise exception using errcode='ZX001',message='Deshacer escenario de ensayo';
  exception when sqlstate 'ZX001' then null;
  end;
end;
$prueba$;

commit;
