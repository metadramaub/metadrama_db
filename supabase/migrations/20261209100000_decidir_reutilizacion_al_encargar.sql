alter table public.fichas_completas
  add column if not exists reutilizar_anotacion_previa boolean;

comment on column public.fichas_completas.reutilizar_anotacion_previa is
  'Decisión de Admin/IP al encargar una obra con anotación previa. NULL indica que no se ha tomado esa decisión.';

create or replace function public.encargar_obra_desde_anotacion(
  p_obra uuid, p_editor uuid, p_reutilizar boolean
) returns void language plpgsql security definer set search_path = '' as $$
declare
  modo_anterior boolean;
begin
  if p_reutilizar is null then
    raise exception 'Indica si se reutilizará la anotación previa' using errcode = '22023';
  end if;

  -- El productor existente comprueba los permisos y conserva el historial de asignación.
  perform public.encargar_completa_desde_basica(p_obra, p_editor);
  select reutilizar_anotacion_previa into modo_anterior
  from public.fichas_completas where obra_id = p_obra;
  if modo_anterior is not null and modo_anterior <> p_reutilizar then
    raise exception 'El punto de partida del encargo ya se ha decidido' using errcode = '23514';
  end if;
  update public.fichas_completas set reutilizar_anotacion_previa = p_reutilizar
  where obra_id = p_obra and reutilizar_anotacion_previa is null;
end;
$$;
revoke all on function public.encargar_obra_desde_anotacion(uuid, uuid, boolean) from public, anon;
grant execute on function public.encargar_obra_desde_anotacion(uuid, uuid, boolean) to authenticated;

do $$
begin
  if to_regprocedure('public.iniciar_desde_anotacion_privado(uuid,boolean,text)') is null then
    alter function public.iniciar_completa_desde_basica(uuid, boolean, text)
      rename to iniciar_desde_anotacion_privado;
  end if;
end;
$$;
revoke all on function public.iniciar_desde_anotacion_privado(uuid, boolean, text)
  from public, anon, authenticated;

create or replace function public.iniciar_completa_desde_basica(
  p_obra uuid, p_reutilizar boolean, p_edicion text
) returns void language plpgsql security definer set search_path = '' as $$
declare
  ficha public.fichas_completas%rowtype;
begin
  perform 1 from public.obras where obra_id = p_obra for update;
  select * into ficha from public.fichas_completas where obra_id = p_obra for update;
  if not found or not public.auth_puede_ver_obra(p_obra) or
    (not public.auth_is_admin_or_ip() and ficha.editor_asignado is distinct from auth.uid()) then
    raise exception 'Solo el editor responsable o Admin/IP pueden iniciar la edición' using errcode = '42501';
  end if;
  if ficha.inicio_elaboracion is not null then
    return;
  end if;
  if ficha.reutilizar_anotacion_previa is null then
    -- La web publicada aún permite que el editor elija en los encargos creados con el flujo anterior.
    -- Pasar una cita no nula conserva ese comportamiento durante la prueba del nuevo dashboard.
    perform public.iniciar_desde_anotacion_privado(p_obra, p_reutilizar, coalesce(p_edicion, ''));
    return;
  end if;
  if p_reutilizar is distinct from ficha.reutilizar_anotacion_previa then
    raise exception 'El punto de partida es distinto al del encargo. Recarga la página' using errcode = '23514';
  end if;
  perform public.iniciar_desde_anotacion_privado(p_obra, ficha.reutilizar_anotacion_previa, p_edicion);
end;
$$;
revoke all on function public.iniciar_completa_desde_basica(uuid, boolean, text) from public, anon;
grant execute on function public.iniciar_completa_desde_basica(uuid, boolean, text) to authenticated;

create or replace function public.contar_obras_con_datos_metricos()
returns bigint language sql stable set search_path = '' as $$
  select count(*) from (
    select i.obra_id from public.importaciones_metricas i
    where i.usada_en_corpus and exists (
      select 1 from jsonb_array_elements(i.datos_confirmados->'segmentos') segmento
      where nullif(segmento#>>'{identificacion,forma_slug}', '') is not null
    )
    union
    select s.obra_id from public.secuencias_metricas s
    where exists (
      select 1 from public.anotaciones_metricas a where a.secuencia_id = s.secuencia_id
    )
  ) obras_con_datos;
$$;
revoke all on function public.contar_obras_con_datos_metricos() from public, anon, authenticated;
grant execute on function public.contar_obras_con_datos_metricos() to service_role;
