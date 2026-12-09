begin;

create table if not exists public.relaciones_obras (
  relacion_id uuid primary key default gen_random_uuid(),
  obra_origen_id uuid not null references public.obras(obra_id) on delete restrict,
  otra_obra_id uuid references public.obras(obra_id) on delete restrict,
  referencia_obra text,
  origen_acompana boolean not null,
  posicion text not null check (posicion in ('antes', 'entre_jornadas', 'al_final')),
  jornada integer,
  orden integer check (orden > 0),
  fuente text not null check (char_length(fuente) <= 20000 and fuente ~ '[^[:space:]]'),
  registrado_por uuid references public.editores(user_id) on delete set null,
  aprobado_por uuid references public.editores(user_id) on delete set null,
  aprobado_en timestamptz,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default clock_timestamp(),
  check (otra_obra_id is distinct from obra_origen_id),
  check (otra_obra_id is not null or coalesce(referencia_obra, '') ~ '[^[:space:]]'),
  check (char_length(referencia_obra) <= 2000),
  check (case when posicion = 'entre_jornadas' then jornada is not null and jornada > 0 else jornada is null end),
  check (aprobado_en is null or otra_obra_id is not null)
);

create index if not exists relaciones_obras_origen on public.relaciones_obras (obra_origen_id);
create index if not exists relaciones_obras_destino on public.relaciones_obras (otra_obra_id);
create unique index if not exists relaciones_obras_pareja_aprobada on public.relaciones_obras
  (least(obra_origen_id, otra_obra_id), greatest(obra_origen_id, otra_obra_id))
  where aprobado_en is not null;

alter table public.relaciones_obras enable row level security;
revoke all on table public.relaciones_obras from public, anon, authenticated;
grant select on table public.relaciones_obras to service_role;

create or replace function public.puede_proponer_relacion(p_obra uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select public.auth_is_admin_or_ip() or exists (
    select 1 from public.fichas_completas f
    join public.editores e on e.user_id = f.editor_asignado
    join public.vocabularios v on v.termino_id = e.role
    where f.obra_id = p_obra and e.user_id = auth.uid()
      and coalesce(e.activo, true) and v.termino = 'editor'
  );
$$;
revoke all on function public.puede_proponer_relacion(uuid) from public, anon, authenticated;

create or replace function public.buscar_obras_para_relacion(p_obra uuid, p_texto text)
returns table (obra_id uuid, titulo text, autores text[], genero text)
language plpgsql stable security definer set search_path = '' as $$
declare
  consulta text := public.normalizar_titulo_importacion(left(p_texto, 200));
begin
  if auth.uid() is null or not public.auth_puede_ver_obra(p_obra) then
    raise exception 'Sin acceso a esta obra' using errcode = '42501';
  end if;
  if coalesce(char_length(consulta), 0) < 2 then return; end if;
  return query
    select o.obra_id, o.titulo, public.autores_de_obra_editorial(o.obra_id),
      coalesce(v.etiqueta, v.termino)
    from public.obras o left join public.vocabularios v on v.termino_id = o.genero_id
    where o.obra_id <> p_obra
      and (public.auth_puede_ver_obra(o.obra_id) or public.obra_publica_visible(o.obra_id))
      and (
        strpos(public.normalizar_titulo_importacion(o.titulo), consulta) > 0
        or exists (select 1 from unnest(o.variantes_titulo) a(titulo)
                   where strpos(public.normalizar_titulo_importacion(a.titulo), consulta) > 0)
      )
    order by (public.normalizar_titulo_importacion(o.titulo) = consulta) desc, o.titulo, o.obra_id
    limit 20;
end;
$$;
revoke all on function public.buscar_obras_para_relacion(uuid, text) from public, anon;
grant execute on function public.buscar_obras_para_relacion(uuid, text) to authenticated;

create or replace function public.listar_relaciones_editoriales(p_obra uuid default null)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  gestor boolean := public.auth_is_admin_or_ip();
begin
  if auth.uid() is null or (not gestor and (p_obra is null or not public.auth_puede_ver_obra(p_obra))) then
    raise exception 'Sin acceso a estas relaciones' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'gestor', gestor,
    'puede_proponer', p_obra is not null and public.puede_proponer_relacion(p_obra),
    'relaciones', coalesce((
      select jsonb_agg(
        (to_jsonb(r) - 'registrado_por' - 'aprobado_por') || jsonb_build_object(
          'obra_origen_titulo', case when acceso.origen then o.titulo end,
          'otra_obra_titulo', case when acceso.otra then d.titulo end,
          'obra_origen_id', case when acceso.origen then r.obra_origen_id end,
          'otra_obra_id', case when acceso.otra then r.otra_obra_id end,
          'puede_editar', r.aprobado_en is null and (
            gestor or (r.registrado_por = auth.uid() and public.puede_proponer_relacion(r.obra_origen_id))
          )
        )
        order by r.creado_en desc, r.relacion_id
      )
      from public.relaciones_obras r
      join public.obras o on o.obra_id = r.obra_origen_id
      left join public.obras d on d.obra_id = r.otra_obra_id
      cross join lateral (select
        (gestor or public.auth_puede_ver_obra(o.obra_id) or public.obra_publica_visible(o.obra_id)) as origen,
        (gestor or public.auth_puede_ver_obra(d.obra_id) or public.obra_publica_visible(d.obra_id)) as otra
      ) acceso
      where p_obra is null or r.obra_origen_id = p_obra
        or (r.otra_obra_id = p_obra and r.aprobado_en is not null)
    ), '[]'::jsonb)
  );
end;
$$;
revoke all on function public.listar_relaciones_editoriales(uuid) from public, anon;
grant execute on function public.listar_relaciones_editoriales(uuid) to authenticated;

create or replace function public.mutar_relacion_obra(p_accion text, p_datos jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  gestor boolean := public.auth_is_admin_or_ip();
  id uuid := (p_datos->>'relacion_id')::uuid;
  origen uuid;
  otra uuid;
  duplicada uuid;
  actual public.relaciones_obras%rowtype;
begin
  if actor is null then raise exception 'Inicia sesión' using errcode = '42501'; end if;
  if p_accion is null or p_accion not in ('guardar', 'aprobar', 'retirar', 'eliminar') then
    raise exception 'Operación desconocida' using errcode = '22023';
  end if;
  if id is not null then
    select * into actual from public.relaciones_obras r where r.relacion_id = id for update;
    if not found then raise exception 'Aviso de relación no encontrado' using errcode = 'P0002'; end if;
    origen := actual.obra_origen_id;
    if not (gestor or (
      p_accion in ('guardar', 'eliminar') and actual.aprobado_en is null
      and coalesce(actor = actual.registrado_por, false) and public.puede_proponer_relacion(origen)
    )) then raise exception 'Sin permiso para modificar esta relación' using errcode = '42501'; end if;
    if actual.actualizado_en is distinct from (p_datos->>'actualizado_en')::timestamptz then
      raise exception 'El aviso ha cambiado. Vuelve a abrirlo antes de guardar o aprobar.' using errcode = 'PT409';
    end if;
  elsif p_accion = 'guardar' then
    origen := (p_datos->>'obra_origen_id')::uuid;
    if origen is null or not public.puede_proponer_relacion(origen) then
      raise exception 'Sin permiso para registrar un aviso en esta obra' using errcode = '42501';
    end if;
  else
    raise exception 'Falta el identificador de la relación' using errcode = '22023';
  end if;

  if p_accion = 'aprobar' then
    if actual.aprobado_en is not null then return jsonb_build_object('relacion_id', id); end if;
    if actual.otra_obra_id is null then
      raise exception 'Identifica la otra obra antes de aprobar el aviso' using errcode = '23514';
    end if;
    perform pg_advisory_xact_lock(hashtextextended(
      least(origen, actual.otra_obra_id)::text || ':' || greatest(origen, actual.otra_obra_id)::text, 0));
    select r.relacion_id into duplicada from public.relaciones_obras r
    where r.aprobado_en is not null
      and least(r.obra_origen_id, r.otra_obra_id) = least(origen, actual.otra_obra_id)
      and greatest(r.obra_origen_id, r.otra_obra_id) = greatest(origen, actual.otra_obra_id);
    if duplicada is not null then return jsonb_build_object('duplicada_id', duplicada); end if;
    update public.relaciones_obras set aprobado_en = now(), aprobado_por = actor,
      actualizado_en = clock_timestamp() where relacion_id = id;
  elsif p_accion = 'retirar' then
    update public.relaciones_obras set aprobado_en = null, aprobado_por = null,
      actualizado_en = clock_timestamp() where relacion_id = id;
  elsif p_accion = 'eliminar' then
    if actual.aprobado_en is not null then
      raise exception 'Retira la relación antes de eliminar el aviso' using errcode = '23514';
    end if;
    delete from public.relaciones_obras where relacion_id = id;
  else
    if actual.aprobado_en is not null then
      raise exception 'Retira la relación antes de editarla' using errcode = '23514';
    end if;
    otra := (p_datos->>'otra_obra_id')::uuid;
    if otra is not null and not (public.auth_puede_ver_obra(otra) or public.obra_publica_visible(otra)) then
      raise exception 'La otra obra no está disponible. Indica el título o referencia.' using errcode = '42501';
    end if;
    if id is null then
      insert into public.relaciones_obras (
        obra_origen_id, otra_obra_id, referencia_obra, origen_acompana, posicion, jornada, orden, fuente, registrado_por
      ) values (
        origen, otra, nullif(btrim(p_datos->>'referencia_obra'), ''), (p_datos->>'origen_acompana')::boolean,
        p_datos->>'posicion', (p_datos->>'jornada')::integer, (p_datos->>'orden')::integer, p_datos->>'fuente', actor
      ) returning relacion_id into id;
    else
      update public.relaciones_obras r set otra_obra_id = otra,
        referencia_obra = nullif(btrim(p_datos->>'referencia_obra'), ''),
        origen_acompana = (p_datos->>'origen_acompana')::boolean, posicion = p_datos->>'posicion',
        jornada = (p_datos->>'jornada')::integer, orden = (p_datos->>'orden')::integer,
        fuente = p_datos->>'fuente', actualizado_en = clock_timestamp()
      where r.relacion_id = id;
    end if;
  end if;
  return jsonb_build_object('relacion_id', id);
end;
$$;
revoke all on function public.mutar_relacion_obra(text, jsonb) from public, anon;
grant execute on function public.mutar_relacion_obra(text, jsonb) to authenticated;

insert into public.secciones_publicas (seccion_id, label, descripcion, activa, scope_minimo, orden)
values ('ficha.relaciones', 'Obras relacionadas', 'Piezas que acompañan a la obra y fuente de la relación.', true, 'anon', 125)
on conflict (seccion_id) do nothing;

create or replace function public.get_obra_relaciones_publicas(p_obra uuid, p_vista_previa boolean default false)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'titulo', contraparte.titulo,
    'slug', contraparte.slug,
    'es_obra_principal', r.origen_acompana = (r.obra_origen_id = p_obra),
    'posicion', r.posicion,
    'jornada', r.jornada,
    'orden', r.orden,
    'fuente', r.fuente
  ) order by
    case r.posicion when 'antes' then 1 when 'entre_jornadas' then 2 else 3 end,
    r.jornada, r.orden nulls last, contraparte.titulo, r.relacion_id), '[]'::jsonb)
  from public.relaciones_obras r
  join public.obras contraparte on contraparte.obra_id =
    case when r.obra_origen_id = p_obra then r.otra_obra_id else r.obra_origen_id end
  where r.aprobado_en is not null and (r.obra_origen_id = p_obra or r.otra_obra_id = p_obra)
    and (case when p_vista_previa then
      public.can_view_obra_ficha_publica(p_obra, true)
      and public.can_view_obra_ficha_publica(contraparte.obra_id, true)
    else public.obra_publica_visible(p_obra) and public.obra_publica_visible(contraparte.obra_id) end)
    and exists (
      select 1 from public.secciones_publicas s
      where s.seccion_id = 'ficha.relaciones' and s.activa
        and (s.scope_minimo = 'anon'
          or (s.scope_minimo = 'authenticated' and auth.uid() is not null)
          or (s.scope_minimo = 'admin_ip' and public.puede_proponer_relacion(p_obra)))
    );
$$;
revoke all on function public.get_obra_relaciones_publicas(uuid, boolean) from public;
grant execute on function public.get_obra_relaciones_publicas(uuid, boolean) to anon, authenticated;

commit;
