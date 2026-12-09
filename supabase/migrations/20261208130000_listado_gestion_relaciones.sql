begin;

create index if not exists relaciones_obras_principal_aprobada
  on public.relaciones_obras ((case when origen_acompana then otra_obra_id else obra_origen_id end))
  where aprobado_en is not null;

create or replace function public.gestionar_listado_relaciones(
  p_vista text, p_id uuid default null, p_texto text default '', p_estado text default '', p_pagina integer default 1
)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  consulta text := coalesce(public.normalizar_titulo_importacion(left(p_texto, 200)), '');
  tamano constant integer := 15;
  seleccion jsonb;
begin
  if auth.uid() is null or not public.auth_is_admin_or_ip() then
    raise exception 'Acceso reservado a Admin e IP.' using errcode = '42501';
  end if;

  if p_vista = 'aviso' then
    select (to_jsonb(r) - 'registrado_por' - 'aprobado_por') || jsonb_build_object(
      'obra_origen_titulo', o.titulo, 'otra_obra_titulo', d.titulo,
      'puede_editar', r.aprobado_en is null
    ) into seleccion
    from public.relaciones_obras r
    join public.obras o on o.obra_id = r.obra_origen_id
    left join public.obras d on d.obra_id = r.otra_obra_id
    where r.relacion_id = p_id;
    if seleccion is null then
      raise exception 'No se encontró el aviso o la relación.' using errcode = 'P0002';
    end if;
    return seleccion;
  end if;

  if p_vista not in ('avisos', 'conjuntos', 'piezas') or p_vista is null then
    raise exception 'Vista de relaciones desconocida.' using errcode = '22023';
  end if;

  return (
    with pares as (
      select r.relacion_id, r.posicion, r.jornada, r.orden, r.creado_en,
        r.otra_obra_id is not null as identificada,
        case when r.origen_acompana then d.obra_id else o.obra_id end as principal_id,
        case when r.origen_acompana then coalesce(d.titulo, r.referencia_obra) else o.titulo end as principal,
        case when r.origen_acompana then o.obra_id else d.obra_id end as pieza_id,
        case when r.origen_acompana then o.titulo else coalesce(d.titulo, r.referencia_obra) end as pieza,
        (consulta = '' or exists (
          select 1
          from unnest(array[o.titulo, d.titulo, r.referencia_obra]
            || coalesce(o.variantes_titulo, '{}') || coalesce(d.variantes_titulo, '{}')) as t(titulo)
          where strpos(public.normalizar_titulo_importacion(t.titulo), consulta) > 0
        )) as coincide
      from public.relaciones_obras r
      join public.obras o on o.obra_id = r.obra_origen_id
      left join public.obras d on d.obra_id = r.otra_obra_id
      where (p_vista = 'avisos' and r.aprobado_en is null
        and (p_estado is distinct from 'sin_ficha' or r.otra_obra_id is null)
        and (p_estado is distinct from 'identificada' or r.otra_obra_id is not null))
        or (p_vista in ('conjuntos', 'piezas') and r.aprobado_en is not null
          and (p_vista = 'conjuntos' or (case when r.origen_acompana then r.otra_obra_id else r.obra_origen_id end) = p_id))
    ), grupos as (
      select principal_id, principal, count(*) as piezas, count(*) filter (where coincide) as encontradas
      from pares where p_vista = 'conjuntos'
      group by principal_id, principal
      having bool_or(coincide)
    ), ordenado as (
      select to_jsonb(g) as dato,
        row_number() over (order by public.normalizar_titulo_importacion(principal), principal_id) as n
      from grupos g
      union all
      select to_jsonb(p) - 'coincide' - 'creado_en' as dato,
        row_number() over (order by
          case when p_vista = 'avisos' then creado_en end desc,
          case posicion when 'antes' then 1 when 'entre_jornadas' then 2 else 3 end,
          jornada, orden nulls last, public.normalizar_titulo_importacion(pieza), relacion_id) as n
      from pares p where p_vista <> 'conjuntos' and coincide
    ), total as (
      select count(*) as cantidad from ordenado
    ), limites as (
      select cantidad,
        least(greatest(coalesce(p_pagina, 1), 1), greatest(1, (cantidad + tamano - 1) / tamano)) as pagina
      from total
    )
    select jsonb_build_object(
      'total', l.cantidad,
      'pagina', l.pagina,
      'tamano', tamano,
      'titulo', case when p_vista = 'piezas' then (select o.titulo from public.obras o where o.obra_id = p_id) end,
      'filas', coalesce((
        select jsonb_agg(dato order by n) from ordenado
        where n between (l.pagina - 1) * tamano + 1 and l.pagina * tamano
      ), '[]'::jsonb)
    )
    from limites l
  );
end;
$$;
revoke all on function public.gestionar_listado_relaciones(text, uuid, text, text, integer) from public, anon;
grant execute on function public.gestionar_listado_relaciones(text, uuid, text, text, integer) to authenticated;

commit;
