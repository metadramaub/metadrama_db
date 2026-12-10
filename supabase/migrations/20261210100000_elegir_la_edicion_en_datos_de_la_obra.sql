do $$
declare
  definicion text;
  anterior constant text := 'COALESCE(f.edicion_base, (i.datos_confirmados #>> ''{metadatos,edicion_base}''::text[])) AS edicion';
begin
  definicion := pg_get_viewdef('public.obras_editoriales'::regclass);
  if position(anterior in definicion) > 0 then
    execute 'create or replace view public.obras_editoriales with (security_invoker = true) as '
      || replace(definicion, anterior,
        'case when f.obra_id is not null then f.edicion_base '
        || 'else i.datos_confirmados #>> ''{metadatos,edicion_base}'' end as edicion');
  elsif position('THEN f.edicion_base' in definicion) = 0 then
    raise exception 'Cambió la expresión que determina la edición base de la obra';
  end if;
end;
$$;

-- Una llamada sin cita inicia el borrador con el campo vacío. La importación conserva su propia cita.
-- Durante el despliegue, las llamadas que aún envían una cita conservan su comportamiento.
do $$
declare
  definicion text := pg_get_functiondef('public.iniciar_desde_anotacion_privado(uuid,boolean,text)'::regprocedure);
  anterior constant text := 'edicion := btrim(case when p_reutilizar then basica.datos_confirmados#>>''{metadatos,edicion_base}'' else p_edicion end);';
  validacion constant text := 'if edicion is null or edicion='''' or length(edicion)>4000 then';
begin
  if position(anterior in definicion) > 0 and position(validacion in definicion) > 0 then
    definicion := replace(definicion, anterior,
      'edicion := case when p_edicion is not null then btrim(case when p_reutilizar '
      || 'then basica.datos_confirmados#>>''{metadatos,edicion_base}'' else p_edicion end) end;');
    definicion := replace(definicion, validacion,
      'if p_edicion is not null and (edicion is null or edicion='''' or length(edicion)>4000) then');
    execute definicion;
  elsif position('edicion := case when p_edicion is not null' in definicion) = 0 then
    raise exception 'Cambió la validación de la edición al iniciar el encargo';
  end if;
end;
$$;

-- El editor compara el rango original con el que está anotando, incluso antes de guardar.
create or replace function public.propuestas_anotacion_previa(p_obra uuid)
returns table(secuencia_id uuid, forma text, arquitectura text, v_ini integer, v_fin integer)
language sql stable security definer set search_path = '' as $$
  select s.secuencia_id, f.nombre, a.nombre, (x->>'v_ini')::int, (x->>'v_fin')::int
  from public.fichas_completas c
  join public.importaciones_metricas i on i.importacion_id = c.importacion_reutilizada
  join public.metrica_minima_secuencias m on m.importacion_id = i.importacion_id
  join public.secuencias_metricas s on s.secuencia_id = m.secuencia_id and s.obra_id = c.obra_id
  join public.formas_metricas f on f.forma_id = m.forma_id and f.activo
  left join public.arquitecturas_forma a on a.arquitectura_id = m.arquitectura_id and a.activo
  join lateral jsonb_array_elements(i.datos_confirmados->'segmentos') x on x->>'ref' = m.segmento_ref
  where c.obra_id = p_obra and public.auth_puede_consultar_importacion(p_obra)
    and not exists(select 1 from public.anotaciones_metricas n where n.secuencia_id = s.secuencia_id);
$$;
revoke all on function public.propuestas_anotacion_previa(uuid) from public, anon;
grant execute on function public.propuestas_anotacion_previa(uuid) to authenticated;
