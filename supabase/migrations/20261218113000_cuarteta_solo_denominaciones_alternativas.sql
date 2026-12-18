-- El encabezado se toma de formas_metricas. La ficha muestra todos los alias
-- bajo «Otras denominaciones», incluso los marcados como preferentes.
begin;
do $alias$
declare
  f uuid;
begin
  select forma_id into strict f from public.formas_metricas
    where slug = 'cuarteta_asonantada' and nombre = 'Cuarteta asonantada';
  delete from public.denominaciones_metricas
    where forma_id = f and preferente and nombre = 'Cuarteta asonantada'
      and slug_normalizado = 'cuarteta_asonantada' and origen_termino_id is null;
  if (select array_agg(slug_normalizado::text order by slug_normalizado)
      from public.denominaciones_metricas where forma_id = f)
      is distinct from array['cantar','copla','cuarteta','cuarteta_suelta','polo','tirana']
    or (select count(*) from public.afirmaciones_fuentes_metricas where forma_id = f) <> 8 then
    raise exception 'Revisar las denominaciones y fuentes de la cuarteta asonantada';
  end if;
end
$alias$;
commit;
