begin;

insert into public.vocabularios (categoria, termino, etiqueta, nivel, orden, definicion, activo)
select 'caracterizacion_rango', 'fenomenos_textuales', 'Fenómenos textuales', 1, 50,
  'Fenómenos del texto que se localizan en los versos de una secuencia.', true
where not exists (
  select 1 from public.vocabularios where categoria = 'caracterizacion_rango' and termino = 'fenomenos_textuales'
);

insert into public.vocabularios (categoria, termino, etiqueta, termino_padre_id, nivel, orden, definicion, activo)
select 'caracterizacion_rango', 'repeticion', 'Repetición', padre.termino_id, 2, 10,
  'Aparición que recupera uno o varios versos ya presentes en la obra, también en una cita parcial.', true
from public.vocabularios padre
where padre.categoria = 'caracterizacion_rango' and padre.termino = 'fenomenos_textuales'
  and not exists (
    select 1 from public.vocabularios where categoria = 'caracterizacion_rango' and termino = 'repeticion'
  );

do $migracion$
declare
  analisis text := pg_get_functiondef('public.analisis_obra_publico_json(uuid)'::regprocedure);
  filtro text := $sql$where tipo in ('cantado', 'evocacion_metrica')$sql$;
  campo text := $sql$'enunciacion', v_enunciacion,$sql$;
begin
  if strpos(analisis, filtro) = 0 or strpos(analisis, campo) = 0 then
    raise exception 'No se encontró el contrato vigente de las caracterizaciones del análisis';
  end if;
  -- La agregación por rangos ya reúne las posiciones solapadas. La repetición sale
  -- en su propio campo y las estadísticas de enunciación conservan su dominio.
  execute replace(replace(analisis, filtro, $sql$where tipo in ('cantado', 'evocacion_metrica', 'repeticion')$sql$),
    campo, $sql$'enunciacion', v_enunciacion - 'repeticion',
      'repeticion', v_enunciacion -> 'repeticion',$sql$);
end;
$migracion$;

commit;
