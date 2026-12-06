set local search_path = '';

do $$
declare
  definicion text := pg_get_viewdef('public.obras_editoriales'::regclass);
  firma regprocedure;
begin
  if position('THEN ''completa''::text' in definicion) > 0 then
    execute 'create or replace view public.obras_editoriales with (security_invoker = true) as '
      || replace(definicion, 'THEN ''completa''::text', 'THEN ''normal''::text');
  elsif position('THEN ''normal''::text' in definicion) = 0 then
    raise exception 'Cambió la expresión que determina el tipo de la ficha editorial';
  end if;

  foreach firma in array array[
    'public.auth_respeta_limite_minima(uuid)'::regprocedure,
    'public.escribir_obra_editorial()'::regprocedure,
    'public.guardar_anotacion_metrica(jsonb)'::regprocedure,
    'public.recuento_final_acentual_autor(uuid,text)'::regprocedure,
    'public.gestionar_asignaciones_lote(text,uuid,jsonb)'::regprocedure,
    'public.guardar_autoria_global_previa(uuid,jsonb)'::regprocedure,
    'public.encargar_completa_desde_basica(uuid,uuid)'::regprocedure,
    'public.iniciar_ficha_completa(uuid,uuid,boolean)'::regprocedure,
    'public.iniciar_ficha_completa_sin_basica(uuid,uuid,boolean)'::regprocedure,
    'public.iniciar_completa_desde_basica(uuid,boolean,text)'::regprocedure
  ] loop
    definicion := pg_get_functiondef(firma);
    definicion := replace(definicion, 'ficha completa', 'ficha normal');
    definicion := replace(definicion, 'transición a completa', 'transición a ficha normal');
    definicion := replace(definicion, 'transición de básica a completa', 'transición de ficha básica a ficha normal');
    definicion := replace(definicion, 'encargar una completa', 'encargar una ficha normal');
    definicion := replace(definicion, 'Encarga primero la completa', 'Encarga primero la ficha normal');
    definicion := replace(definicion, 'iniciar la completa', 'iniciar la ficha normal');

    if firma = 'public.escribir_obra_editorial()'::regprocedure then
      definicion := replace(definicion, 'old.tipo_ficha<>''completa''', 'old.tipo_ficha<>''normal''');
      definicion := replace(definicion, 'old.tipo_ficha=''completa''', 'old.tipo_ficha=''normal''');
      if position('if new.tipo_ficha=''completa'' or' in definicion) > 0 then
        -- Aceptar inserciones abiertas antes del despliegue. La salida usa el nombre vigente.
        definicion := replace(definicion, 'if new.tipo_ficha=''completa'' or',
          'if new.tipo_ficha in (''normal'', ''completa'') or');
        definicion := replace(definicion, 'new.obra_id:=id;', E'new.obra_id:=id;\n'
          || '  if new.tipo_ficha = ''completa'' then new.tipo_ficha := ''normal''; end if;');
      end if;
    else
      definicion := replace(definicion, '''completa''', '''normal''');
    end if;

    execute definicion;
  end loop;

  if exists (
    select 1
    from public.obras_editoriales o
    left join public.fichas_completas f using (obra_id)
    left join public.importaciones_metricas i using (obra_id)
    where o.tipo_ficha is distinct from
      case when f.obra_id is not null then 'normal'
           when i.importacion_id is not null then 'basica' else 'sin_ficha' end
  ) then
    raise exception 'La proyección no conserva el tipo de una obra editorial';
  end if;
end;
$$;

comment on column public.obras_editoriales.tipo_ficha is
  'Tipo de ficha editorial. basica identifica la ficha importada, normal la ficha de elaboración editorial y sin_ficha un registro de obra pendiente de ficha.';
