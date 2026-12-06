create or replace function public.auth_puede_ver_obra(p_obra_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select public.auth_is_admin_or_ip() or exists (
    select 1
    from public.editores e
    join public.vocabularios v on v.termino_id = e.role
    join public.fichas_completas f on f.obra_id = p_obra_id
    where e.user_id = auth.uid() and coalesce(e.activo, true)
      and (f.editor_asignado = e.user_id or exists (
        select 1 from public.obras_revisores r
        where r.obra_id = f.obra_id and r.revisor_id = e.user_id
      ))
  );
$$;

-- Ejecutar la lectura del dashboard como IP sobre una obra fechada y ajena.
do $$
declare
  actor uuid;
  obra uuid;
  ve_fecha boolean;
  rol_original name := current_user;
begin
  select e.user_id, d.obra_id into actor, obra
  from public.editores e
  join public.vocabularios v on v.termino_id = e.role
  cross join public.obras_dataciones d
  where coalesce(e.activo, true) and lower(v.termino) = 'ip'
    and d.clase = 'referencia' and (d.inicio is not null or d.fin is not null)
    and not exists (
      select 1 from public.fichas_completas f
      where f.obra_id = d.obra_id and f.editor_asignado = e.user_id
    )
    and not exists (
      select 1 from public.obras_revisores r
      where r.obra_id = d.obra_id and r.revisor_id = e.user_id
    )
  order by (v.termino = 'ip'), e.user_id, d.obra_id
  limit 1;

  if actor is null then return; end if;

  perform set_config('request.jwt.claim.sub', actor::text, true);
  execute 'set local role authenticated';
  select exists (
    select 1 from public.obras_editoriales o
    where o.obra_id = obra and public.auth_puede_ver_obra(o.obra_id)
      and (o.fecha_inicio_trad is not null or o.fecha_fin_trad is not null)
  ) into ve_fecha;
  execute format('set local role %I', rol_original);

  if not ve_fecha then
    raise exception 'IP no puede consultar la datación de referencia en el listado global';
  end if;
end;
$$;
