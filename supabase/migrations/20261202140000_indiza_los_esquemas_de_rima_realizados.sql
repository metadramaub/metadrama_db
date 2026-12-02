-- El índice guarda claves forma/esquema. Incorpora las combinaciones elegidas y las
-- disposiciones definitorias que rigen un tramo completo de la construcción.
create or replace function public.ficha_claves_de_rima_realizada(p_ficha jsonb)
returns text[]
language sql
stable
set search_path = public
as $$
with secuencias as materialized (
  select value as s, p_ficha #> '{metrica,patrones_construccion}' as catalogo
  from jsonb_array_elements(p_ficha #> '{metrica,secuencias}')
), unidades as (
  select s, catalogo, (u.value ->> 0)::int as v_ini, (u.value ->> 1)::int as v_fin,
         u.value ->> 3 as seccion, u.value ->> 4 as arquitectura
  from secuencias cross join lateral jsonb_array_elements(s #> '{construccion,unidades}') u
  union all
  select s, catalogo, (s ->> 'v_ini')::int, (s ->> 'v_fin')::int, null, null
  from secuencias where s #> '{construccion,unidades}' is null
), normas as (
  select s, v_ini, v_fin, coalesce(
    catalogo #>> array['secciones', seccion, 'rima'],
    catalogo #>> array['arquitecturas', coalesce(
      arquitectura, catalogo #>> array['secciones', seccion, 'arquitectura'],
      case when seccion is null then s ->> 'arquitectura_id' end
    ), 'rima']
  )::uuid as esquema_rima_id
  from unidades
), usos as (
  select v.esquema_rima_id
  from secuencias cross join lateral jsonb_array_elements(s -> 'variedades') e
  join public.variedades_arquitectura v on v.variedad_id = (e.value ->> 'variedad_id')::uuid

  union

  select r.esquema_rima_id
  from normas n
  join public.esquemas_rima r using (esquema_rima_id)
  where r.modalidad = 'definitoria'
    and (case
      when r.tipo_secuencia = 'secuencia' and r.notacion ~ '^[A-Za-z:| -]+$'
        then char_length(regexp_replace(r.notacion, '[[:space:]:|]', '', 'g')) = n.v_fin - n.v_ini + 1
      when r.tipo_secuencia = 'ciclo' and r.notacion ~ '^\[[A-Za-z-]+\]…$'
        then char_length(r.notacion) - 3 <= n.v_fin - n.v_ini + 1
      else false
    end)
    and not exists (
      select 1 from jsonb_array_elements(n.s -> 'esquemas_rima') e
      where nullif(e.value ->> 'notacion', '') is not null
        and coalesce((e.value ->> 'realizacion_v_ini')::int, (n.s ->> 'v_ini')::int) <= n.v_fin
        and coalesce((e.value ->> 'realizacion_v_fin')::int, (n.s ->> 'v_fin')::int) >= n.v_ini
    )
    and not exists (
      select 1 from jsonb_array_elements(n.s -> 'variedades') e
      where coalesce((e.value ->> 'realizacion_v_ini')::int, (n.s ->> 'v_ini')::int) <= n.v_fin
        and coalesce((e.value ->> 'realizacion_v_fin')::int, (n.s ->> 'v_fin')::int) >= n.v_ini
    )
    and not exists (
      select 1 from jsonb_array_elements(n.s -> 'desviaciones') d
      where d.value ->> 'dimension' in ('rima', 'estructura')
        and (d.value ->> 'v_ini')::int <= n.v_fin and (d.value ->> 'v_fin')::int >= n.v_ini
    )
)
select coalesce(array_agg(distinct f.slug || '/' || r.slug order by f.slug || '/' || r.slug), '{}')
from usos u
join public.esquemas_rima r using (esquema_rima_id)
join public.arquitecturas_forma a using (arquitectura_id)
join public.formas_metricas f using (forma_id);
$$;

revoke all on function public.ficha_claves_de_rima_realizada(jsonb) from public, anon, authenticated;

do $$
declare
  definicion text := pg_get_functiondef('public.recompute_obra_resumen_metricas(uuid)'::regprocedure);
  punto text := 'v_ficha := public.ficha_publica_json(p_obra_id, false);';
  nueva text := 'select array_agg(distinct clave order by clave) into v_subtipos_presentes
    from unnest(coalesce(v_subtipos_presentes, ''{}'') || public.ficha_claves_de_rima_realizada(v_ficha)) clave;';
  obra uuid;
begin
  if position(nueva in definicion) = 0 then
    if position(punto in definicion) = 0 then
      raise exception 'Cambió el punto de entrada de la faceta de rima';
    end if;
    execute replace(definicion, punto, punto || E'\n  ' || nueva);
  end if;
  if public.ficha_claves_de_rima_realizada(null) is distinct from '{}'::text[] then
    raise exception 'Una obra sin ficha debe conservar las claves de rima anteriores';
  end if;
  select r.obra_id into obra from public.obras_resumen r
  join public.obras_editoriales o using (obra_id)
  join public.vocabularios estado on estado.termino_id = o.estado
  where estado.termino = 'publicado' and o.visible_publico and o.tipo_ficha = 'completa'
  limit 1;
  if obra is not null then
    -- Se ejecuta el productor, sin dejar una ficha actualizada fuera de la cola.
    begin
      perform public.recompute_obra_resumen_metricas(obra);
      raise exception using errcode = 'PZ001';
    exception when sqlstate 'PZ001' then
      null;
    end;
  end if;
end $$;
