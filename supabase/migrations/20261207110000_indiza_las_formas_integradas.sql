begin;

create or replace function public.formas_busqueda_de_la_ficha(p_formas text[], p_ficha jsonb)
returns text[]
language sql
immutable
set search_path = ''
as $funcion$
  select array(
    select slug
    from (
      select unnest(p_formas) as slug
      union
      select tramo #>> '{forma_del_tramo,forma_slug}'
      from jsonb_path_query(p_ficha, '$.metrica.secuencias[*].desviaciones[*]') as d(tramo)
      where tramo ->> 'dimension' = 'estructura'
        and tramo ->> 'relacion_norma' = 'extension_excepcional'
        -- La primera versión de la anotación guardaba la arquitectura sin un tratamiento explícito.
        and coalesce(tramo ->> 'tratamiento_extension', 'otra_forma') = 'otra_forma'
    ) formas
    where nullif(slug, '') is not null
    order by slug
  );
$funcion$;

alter table public.obras_resumen add column if not exists formas_busqueda text[]
  generated always as (public.formas_busqueda_de_la_ficha(formas_presentes, ficha)) stored not null;

comment on column public.obras_resumen.formas_busqueda is
  'Formas principales y formas integradas expresamente registradas. Faceta del buscador.';

do $migracion$
declare
  definicion text := pg_get_functiondef('public.recompute_artefactos_globales()'::regprocedure);
  punto text := $sql$'formas_presentes', coalesce(r.formas_presentes, array[]::text[]),$sql$;
  campo text := $sql$'formas_busqueda', r.formas_busqueda,$sql$;
  integrada jsonb := '{"metrica":{"secuencias":[{"desviaciones":[{
    "dimension":"estructura", "relacion_norma":"extension_excepcional",
    "tratamiento_extension":"otra_forma", "forma_del_tramo":{"forma_slug":"quintilla"}
  }]}]}}';
  media_copla jsonb := '{"metrica":{"secuencias":[{"desviaciones":[{
    "dimension":"estructura", "relacion_norma":"extension_excepcional",
    "tratamiento_extension":"fragmento_patron", "notacion_rima_del_tramo":"abbab"
  }]}]}}';
begin
  if public.formas_busqueda_de_la_ficha(array['copla_real'], integrada)
      is distinct from array['copla_real', 'quintilla']
    or public.formas_busqueda_de_la_ficha(array['copla_real'], media_copla)
      is distinct from array['copla_real'] then
    raise exception 'La faceta de formas no distingue la quintilla integrada de una media copla';
  end if;

  if strpos(definicion, campo) = 0 then
    if strpos(definicion, punto) = 0 then
      raise exception 'Cambió el punto de entrada de la faceta de formas del índice de obras';
    end if;
    execute replace(definicion, punto, punto || E'\n\t\t\t' || campo);
  end if;
end;
$migracion$;

-- Actualiza el índice con las fichas ya materializadas y el flujo de publicación habitual.
select public.recompute_artefactos_globales();

commit;
