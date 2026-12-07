-- La relación del cuadro es con la obra. La jornada y el número son datos de lectura.
begin;

alter table public.cuadros add column if not exists obra_id uuid references public.obras(obra_id) on delete cascade;

do $$
begin
  if exists (
    select 1 from pg_attribute
    where attrelid = 'public.cuadros'::regclass
      and attname = 'jornada_id' and not attisdropped
  ) then
    -- El traslado conserva también las fechas originales y las marcas de publicación.
    alter table public.cuadros disable trigger trigger_cuadros_updated_at;
    alter table public.cuadros disable trigger trg_mark_resumen_dirty_cuadros;
    update public.cuadros c
    set obra_id = j.obra_id
    from public.jornadas j
    where j.jornada_id = c.jornada_id and c.obra_id is null;
    alter table public.cuadros enable trigger trigger_cuadros_updated_at;
    alter table public.cuadros enable trigger trg_mark_resumen_dirty_cuadros;
  end if;
end
$$;

alter table public.cuadros alter column obra_id set not null;
create index if not exists cuadros_obra_rango_idx on public.cuadros (obra_id, v_ini, v_fin);
alter table public.cuadros replica identity full;

drop policy if exists cuadros_select_assigned_reviewer on public.cuadros;
create policy cuadros_select_assigned_reviewer on public.cuadros
  for select to authenticated using (exists (
    select 1 from public.obras_revisores r
    where r.obra_id = cuadros.obra_id and r.revisor_id = auth.uid()
  ));

do $$
declare
  operacion text;
  nombre text;
  permiso text;
  detalle text := 'public.auth_obra_es_detallada(cuadros.obra_id)';
begin
  foreach operacion in array array['select', 'insert', 'update', 'delete'] loop
    nombre := 'cuadros_' || operacion || '_authenticated';
    permiso := format(
      $policy$exists (
        select 1 from public.fichas_completas o
        join public.editores e on e.user_id = auth.uid()
        join public.vocabularios vr on vr.termino_id = e.role
        where o.obra_id = cuadros.obra_id
          and coalesce(e.activo, true)
          and (lower(vr.termino) in (%s)
            or (lower(vr.termino) = 'editor' and o.editor_asignado = e.user_id))
      )$policy$,
      case when operacion = 'select' then '''admin'', ''ip'', ''revisor''' else '''admin'', ''ip''' end
    );
    execute format('drop policy if exists %I on public.cuadros', nombre);
    execute format('create policy %I on public.cuadros for %s to authenticated %s',
      nombre, operacion,
      case operacion
        when 'insert' then format('with check (%s)', permiso)
        when 'update' then format('using (%s) with check (%s)', permiso, permiso)
        else format('using (%s)', permiso)
      end
    );

    if operacion <> 'select' then
      nombre := 'cuadros_basicas_' || operacion;
      execute format('drop policy if exists %I on public.cuadros', nombre);
      execute format('create policy %I on public.cuadros as restrictive for %s to authenticated %s',
        nombre, operacion,
        case operacion
          when 'insert' then format('with check (%s)', detalle)
          when 'update' then format('using (%s) with check (%s)', detalle, detalle)
          else format('using (%s)', detalle)
        end
      );
    end if;
  end loop;
end
$$;

alter table public.cuadros drop column if exists jornada_id, drop column if exists cuadro_num;

create or replace view public.cuadros_estructura
with (security_invoker = true) as
select c.cuadro_id, c.obra_id, tramo.jornada_id, tramo.jornada_num,
  row_number() over (
    partition by c.obra_id, tramo.jornada_id
    order by c.v_ini, c.v_fin, c.cuadro_id
  )::integer as cuadro_num,
  c.v_ini, c.v_fin, c.created_at, c.updated_at
from public.cuadros c
left join lateral (
  select j.jornada_id, j.jornada_num,
    count(*) over () as coincidencias
  from public.jornadas j
  where j.obra_id = c.obra_id and c.v_ini >= j.v_ini and c.v_fin <= j.v_fin
  limit 1
) tramo on tramo.coincidencias = 1;

revoke all on public.cuadros_estructura from public, anon, authenticated;
grant select on public.cuadros_estructura to authenticated, service_role;

create or replace function public.mark_obra_resumen_dirty_by_cuadro()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  update public.obras_resumen
  set metrica_sucia = true
  where obra_id in (
    case when tg_op <> 'INSERT' then old.obra_id end,
    case when tg_op <> 'DELETE' then new.obra_id end
  );
  return null;
end
$$;

create or replace function public.sincronizar_total_versos_estructura()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  id_obra uuid;
  total integer;
begin
  for id_obra in
    select distinct id
    from (values
      (case when tg_op <> 'INSERT' then old.obra_id end),
      (case when tg_op <> 'DELETE' then new.obra_id end)
    ) as obras_afectadas(id)
    where id is not null
    order by id
  loop
    -- Serializa las escrituras del total para la misma obra, sin bloquear la FK.
    perform 1 from public.obras where obra_id = id_obra for no key update;
    if not found then
      continue;
    end if;

    select greatest(
      (select max(v_fin) from public.jornadas where obra_id = id_obra),
      (select max(v_fin) from public.cuadros where obra_id = id_obra)
    ) into total;

    update public.obras set total_versos = total
    where obra_id = id_obra and total_versos is distinct from total;
  end loop;
  return null;
end
$$;

drop trigger if exists sync_total_versos_jornadas on public.jornadas;
create trigger sync_total_versos_jornadas
  after insert or update of v_fin, obra_id or delete on public.jornadas
  for each row execute function public.sincronizar_total_versos_estructura();

drop trigger if exists sync_total_versos_cuadros on public.cuadros;
create trigger sync_total_versos_cuadros
  after insert or update of v_fin, obra_id or delete on public.cuadros
  for each row execute function public.sincronizar_total_versos_estructura();

CREATE OR REPLACE FUNCTION public.ficha_publica_base_json(p_obra_id uuid, p_include_hidden boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
	v_obra public.obras_editoriales%rowtype;
begin
 if exists(select 1 from public.obras_editoriales where obra_id=p_obra_id and tipo_ficha='basica') then
  raise exception using errcode='42501',message='La ficha básica requiere el productor combinado, todavía no habilitado';
 end if; /* importador:aislado */
	select o.*
	into v_obra
	from public.obras_editoriales o
	where o.obra_id = p_obra_id
	limit 1;

	if not found then
		return null;
	end if;

	return (
		with jornadas_json as (
			select coalesce(
				jsonb_agg(
					jsonb_build_object(
						'jornada_id', j.jornada_id,
						'jornada_num', j.jornada_num,
						'v_ini', j.v_ini,
						'v_fin', j.v_fin
					)
					order by j.jornada_num
				),
				'[]'::jsonb
			) as items
			from public.jornadas j
			where j.obra_id = v_obra.obra_id
		),
		cuadros_json as (
			select coalesce(
				jsonb_agg(
					jsonb_build_object(
						'cuadro_id', c.cuadro_id,
						'jornada_id', c.jornada_id,
						'cuadro_num', c.cuadro_num,
						'v_ini', c.v_ini,
						'v_fin', c.v_fin
					)
					order by c.v_ini, c.v_fin, c.cuadro_id
				),
				'[]'::jsonb
			) as items
			from public.cuadros_estructura c
			where c.obra_id = v_obra.obra_id
		),
		grupos_base as (
			select
				g.grupo_atribucion_id,
				g.obra_id as obra_ref_id,
				g.jornada_id,
				j.jornada_num,
				g.created_at
			from public.grupos_atribucion g
			left join public.jornadas j on j.jornada_id = g.jornada_id
			where coalesce(g.obra_id, j.obra_id) = v_obra.obra_id
		),
		propuestas_base as (
			select
				a.atribucion_id,
				a.grupo_atribucion_id,
				a.composicion_autoria_id,
				coalesce(vc.etiqueta, vc.termino, 'individual') as composicion_autoria_term,
				a.created_at
			from public.atribuciones a
			join grupos_base gb on gb.grupo_atribucion_id = a.grupo_atribucion_id
			left join public.vocabularios vc on vc.termino_id = a.composicion_autoria_id
		),
		autoria_autores_json as (
			select coalesce(
				jsonb_agg(
					jsonb_build_object(
						'autor_id', t.autor_id,
						'nombre_completo', t.nombre_completo
					)
					order by t.nombre_completo
				),
				'[]'::jsonb
			) as items
			from (
				select distinct au.autor_id, au.nombre_completo
				from grupos_base gb
				join propuestas_base pb on pb.grupo_atribucion_id = gb.grupo_atribucion_id
				join public.atribucion_autores aa on aa.atribucion_id = pb.atribucion_id
				join public.autores au on au.autor_id = aa.autor_id
				where gb.jornada_id is null
					and (
						select count(*)
						from propuestas_base pb_count
						where pb_count.grupo_atribucion_id = gb.grupo_atribucion_id
					) = 1
			) t
		),
		grupos_autoria_json as (
			select coalesce(
				jsonb_agg(
					jsonb_build_object(
						'grupo_atribucion_id', gb.grupo_atribucion_id,
						'scope', case when gb.jornada_id is null then 'obra' else 'jornada' end,
						'obra_id', gb.obra_ref_id,
						'jornada_id', gb.jornada_id,
						'jornada_num', gb.jornada_num,
						'propuestas', coalesce(prop.items, '[]'::jsonb)
					)
					order by case when gb.jornada_id is null then 0 else 1 end, coalesce(gb.jornada_num, 0), gb.created_at
				),
				'[]'::jsonb
			) as items
			from grupos_base gb
			left join lateral (
				select coalesce(
					jsonb_agg(
						jsonb_build_object(
							'atribucion_id', pb.atribucion_id,
							'composicion_autoria_id', pb.composicion_autoria_id,
							'composicion_autoria_term', pb.composicion_autoria_term,
							'autores', coalesce(aut.items, '[]'::jsonb),
							'evidencias', coalesce(evi.items, '[]'::jsonb)
						)
						order by pb.created_at, pb.atribucion_id
					),
					'[]'::jsonb
				) as items
				from propuestas_base pb
				left join lateral (
					select coalesce(
						jsonb_agg(
							jsonb_build_object(
								'autor_id', au.autor_id,
								'nombre_completo', au.nombre_completo
							)
							order by coalesce(aa.orden, 2147483647), au.nombre_completo
						),
						'[]'::jsonb
					) as items
					from public.atribucion_autores aa
					join public.autores au on au.autor_id = aa.autor_id
					where aa.atribucion_id = pb.atribucion_id
				) aut on true
				left join lateral (
					select coalesce(
						jsonb_agg(
							jsonb_build_object(
								'atribucion_evidencia_id', ae.atribucion_evidencia_id,
								'tipo_atribucion_id', ae.tipo_atribucion_id,
								'tipo_atribucion_term', coalesce(vt.etiqueta, vt.termino, 'sin_tipo'),
								'fuente_autoria', ae.fuente_autoria
							)
							order by coalesce(vt.termino, ''), ae.created_at, ae.atribucion_evidencia_id
						),
						'[]'::jsonb
					) as items
					from public.atribucion_evidencias ae
					left join public.vocabularios vt on vt.termino_id = ae.tipo_atribucion_id
					where ae.atribucion_id = pb.atribucion_id
				) evi on true
				where pb.grupo_atribucion_id = gb.grupo_atribucion_id
			) prop on true
		),
		caracterizaciones_by_secuencia as (
			select
				scr.secuencia_id,
				coalesce(
					jsonb_agg(
						jsonb_build_object(
							'caracterizacion_rango_id', scr.caracterizacion_rango_id,
							'tipo_caracterizacion_rango_id', scr.tipo_caracterizacion_rango_id,
							'tipo_caracterizacion_rango_term', coalesce(tv.etiqueta, tv.termino, 'sin_tipo'),
							'v_ini', scr.v_ini,
							'v_fin', scr.v_fin,
							'observaciones', case when exists (
                                select 1 from public.traslados_observaciones_caracterizacion t
                                where t.caracterizacion_rango_id = scr.caracterizacion_rango_id
                              ) then null else scr.observaciones end
						)
						order by scr.v_ini, scr.v_fin, scr.caracterizacion_rango_id
					),
					'[]'::jsonb
				) as items
			from public.secuencias_caracterizaciones_rango scr
			join public.secuencias_metricas sm on sm.secuencia_id = scr.secuencia_id
			left join public.vocabularios tv on tv.termino_id = scr.tipo_caracterizacion_rango_id
			where sm.obra_id = v_obra.obra_id
			group by scr.secuencia_id
		),
		subtipos_by_secuencia as (
			-- **Los esquemas de una tirada se cuentan, no se enumeran.** El esquema de rima se responde
			-- una vez por estrofa, asi que una tirada de setenta y ocho redondillas traia setenta y ocho
			-- entradas y el codigo de barras se llenaba de rayas. Lo que dice algo es cuantas estrofas
			-- llevan cada disposicion: abba 64, abab 14. La clave conserva su nombre viejo porque es la
			-- que la ficha ya sabe pintar.
			select
				secuencia_id,
				coalesce(
					jsonb_agg(
						jsonb_build_object(
							'subtipo_estrofa_id', esquema_rima_id,
							'subtipo_estrofa_term', nombre,
							'notacion', notacion,
							'unidades', unidades
						)
						order by unidades desc, nombre
					),
					'[]'::jsonb
				) as items
			from (
				select
					sm.secuencia_id,
					er.esquema_rima_id,
					coalesce(er.nombre, er.notacion, 'sin_subtipo') as nombre,
					er.notacion,
					count(*)::int as unidades
				from public.secuencias_metricas sm
				join public.anotaciones_metricas a on a.secuencia_id = sm.secuencia_id
				join public.anotacion_elecciones e on e.anotacion_id = a.anotacion_id
				join public.esquemas_rima er on er.esquema_rima_id = e.esquema_rima_id
				where sm.obra_id = v_obra.obra_id
				group by sm.secuencia_id, er.esquema_rima_id, er.nombre, er.notacion
			) contados
			group by secuencia_id
		),
		rasgos_by_secuencia as (
			-- **Lo que se observo y no es la forma.** La asonancia de un romance, la densidad de rima de
			-- una silva, el distico final de una tirada de sueltos: respuestas de la anotacion que hasta
			-- hoy no salian de la base. Solo de asonancias hay cincuenta y siete que nadie veia.
			select
				sm.secuencia_id,
				coalesce(
					jsonb_agg(
						distinct jsonb_build_object(
							'rasgo_slug', rm.slug,
							'rasgo_term', rm.nombre,
							'valor_slug', rv.slug,
							'valor_term', rv.nombre
						)
					),
					'[]'::jsonb
				) as items
			from public.secuencias_metricas sm
			join public.anotaciones_metricas a on a.secuencia_id = sm.secuencia_id
			join public.anotacion_elecciones e on e.anotacion_id = a.anotacion_id
			join public.rasgo_valores rv on rv.valor_id = e.valor_rasgo_id
			join public.rasgos_metricos rm on rm.rasgo_id = rv.rasgo_id
			where sm.obra_id = v_obra.obra_id
			group by sm.secuencia_id
		),
		metros_by_secuencia as (
			-- La medida de los versos tal como se respondio, con cuantas estrofas la llevan.
			select
				secuencia_id,
				coalesce(
					jsonb_agg(
						jsonb_build_object('metro_slug', slug, 'metro_term', nombre, 'unidades', unidades)
						order by unidades desc, nombre
					),
					'[]'::jsonb
				) as items
			from (
				select sm.secuencia_id, m.slug, m.nombre, count(*)::int as unidades
				from public.secuencias_metricas sm
				join public.anotaciones_metricas a on a.secuencia_id = sm.secuencia_id
				join public.anotacion_elecciones e on e.anotacion_id = a.anotacion_id
				join public.metros m on m.metro_id = e.metro_id
				where sm.obra_id = v_obra.obra_id
				group by sm.secuencia_id, m.slug, m.nombre
			) contados
			group by secuencia_id
		),
		desviaciones_by_secuencia as (
			-- **Lo que se aparta de la norma**: la laguna, el verso corto, la rima que no esta en el
			-- repertorio. Es de lo poco que el editor anota sobre lo que ve y no sobre lo que la forma
			-- prescribe, y tampoco llegaba a la ficha.
			select
				sm.secuencia_id,
				coalesce(
					jsonb_agg(
						jsonb_build_object(
							'dimension', d.dimension,
							'relacion_norma', d.relacion_norma,
      'versos_adicionales', d.versos_adicionales,
    'metro_observado', (
      select jsonb_build_object('id', m.metro_id, 'slug', m.slug, 'nombre', m.nombre, 'silabas', m.silabas)
      from public.metros m where m.metro_id = d.metro_observado_id
    ),
    'esquema_rima_observado', (
      select jsonb_build_object('id', er.esquema_rima_id, 'slug', er.slug, 'nombre', er.nombre, 'notacion', er.notacion)
      from public.esquemas_rima er where er.esquema_rima_id = d.esquema_rima_observado_id
    ),
    'seccion_observada', (
      select jsonb_build_object('id', ss.seccion_id, 'slug', ss.slug, 'nombre', ss.nombre)
      from public.estructuras_secciones ss where ss.seccion_id = d.seccion_observada_id
    ),
    'repeticion_observada', (
      select jsonb_build_object('id', rm.repeticion_id, 'slug', rm.slug, 'nombre', rm.nombre)
      from public.repeticiones_metricas rm where rm.repeticion_id = d.repeticion_observada_id
    ),
    'rasgo_observado', (
      select jsonb_build_object('id', rv.valor_id, 'slug', rv.slug, 'nombre', rv.nombre,
        'rasgo_id', r.rasgo_id, 'rasgo_slug', r.slug, 'rasgo_nombre', r.nombre)
      from public.rasgo_valores rv join public.rasgos_metricos r using (rasgo_id)
      where rv.valor_id = d.valor_rasgo_observado_id
    ),

							'v_ini', d.v_ini,
							'v_fin', d.v_fin,
							'observaciones', d.observaciones, 'notacion_rima_observada', d.notacion_rima_observada, 'posiciones_del_patron', d.posiciones_del_patron, 'tratamiento_extension', d.tratamiento_extension, 'notacion_rima_del_tramo', case
        when d.tratamiento_extension = 'fragmento_patron' then d.notacion_rima_del_tramo end
						)
    || coalesce((
      select jsonb_build_object('forma_del_tramo', jsonb_build_object(
        'forma', f.nombre, 'forma_slug', f.slug, 'arquitectura', ar.nombre,
        'arquitectura_slug', ar.slug, 'esquema', coalesce(er.notacion, d.notacion_rima_del_tramo)
      ))
      from public.arquitecturas_forma ar
      join public.formas_metricas f using (forma_id)
      left join public.esquemas_rima er on er.esquema_rima_id = d.esquema_rima_del_tramo_id
      where ar.arquitectura_id = d.arquitectura_del_tramo_id
    ), '{}'::jsonb)
						order by d.v_ini
					),
					'[]'::jsonb
				) as items
			from public.secuencias_metricas sm
			join public.anotaciones_metricas a on a.secuencia_id = sm.secuencia_id
			join public.anotacion_desviaciones d on d.anotacion_id = a.anotacion_id
			where sm.obra_id = v_obra.obra_id
			group by sm.secuencia_id
		),
		secuencias_json as (
			select coalesce(
				jsonb_agg(
					jsonb_build_object(
						'secuencia_id', sm.secuencia_id,
						'v_ini', sm.v_ini,
						'v_fin', sm.v_fin,
						'n_versos', sm.n_versos,
						'estrofa_tipo_id', fo.arquitectura_id,
						'estrofa_tipo_term', coalesce(fo.arquitectura_nombre, fo.forma_nombre, 'sin_estrofa'),
						'estrofa_forma_term', coalesce(fo.forma_nombre, 'sin_estrofa'),
						'estrofa_forma_slug', fo.forma_slug,
						'estrofa_tipo_forma', fo.tipo_forma,
						'inaugura_espacio', sm.inaugura_espacio,
						'versos_partidos', sm.versos_partidos,
						'intervencion_personajes_femeninos', sm.intervencion_personajes_femeninos,
						'generos_intervinientes', sm.generos_intervinientes,
						'intervencion_figuras_donaire', sm.intervencion_figuras_donaire,
						'intervencion_personajes_sobrenaturales', sm.intervencion_personajes_sobrenaturales,
						'evento_sobrenatural', sm.evento_sobrenatural,
						'sinopsis', sm.sinopsis,
						'jornada_id', jornada_ref.jornada_id,
						'jornada_num', jornada_ref.jornada_num,
						'cuadro_id', cuadro_ref.cuadro_id,
						'cuadro_num', cuadro_ref.cuadro_num,
						'cuadro_continua', cuadro_ref.v_fin is not null and sm.v_fin > cuadro_ref.v_fin,
						'caracterizaciones_rango', coalesce(cseq.items, '[]'::jsonb),
						'subtipos_estrofa', coalesce(sseq.items, '[]'::jsonb),
						'rasgos', coalesce(rseq.items, '[]'::jsonb),
						'metros', coalesce(mseq.items, '[]'::jsonb),
						'desviaciones', coalesce(dseq.items, '[]'::jsonb),

      'patron_metro_base', case when exists (
        select 1 from jsonb_array_elements(dseq.items) item where item ->> 'posiciones_del_patron' is not null or item ->> 'versos_adicionales' is not null
      ) then (
        select jsonb_agg(medida.silabas order by medida.posicion)
        from (
          select n.posicion, case when count(distinct m.silabas) = 1 then min(m.silabas) end as silabas
          from public.arquitecturas_forma ar
          cross join lateral generate_series(1, ar.unidad_versos_max) n(posicion)
          left join public.esquemas_metricos em on em.arquitectura_id = ar.arquitectura_id and em.seccion_id is null
          left join public.esquema_metrico_posiciones p on p.esquema_metrico_id = em.esquema_metrico_id and p.posicion = n.posicion
          left join public.metros m on m.metro_id = p.metro_id
          where ar.arquitectura_id = fo.arquitectura_id and ar.unidad_versos_min = ar.unidad_versos_max
          group by n.posicion
        ) medida
      ) end,
    'patron_rima_base', case when exists (
        select 1 from jsonb_array_elements(dseq.items) item
        where item ->> 'notacion_rima_observada' is not null or item ->> 'posiciones_del_patron' is not null or item ->> 'versos_adicionales' is not null or item ->> 'tratamiento_extension' = 'continuar_patron'
      ) then (
        select case when count(*) = 1 then min(er.notacion) end
        from public.esquemas_rima er
        where er.arquitectura_id = fo.arquitectura_id and er.seccion_id is null
          and er.modalidad = 'definitoria' and nullif(btrim(er.notacion), '') is not null
      ) end
					)
					order by sm.v_ini
				),
				'[]'::jsonb
			) as items
			from public.secuencias_metricas sm
			left join public.formas_de_la_obra(v_obra.obra_id) fo on fo.secuencia_id = sm.secuencia_id
			-- **Una secuencia pertenece al cuadro donde empieza.** Antes se exigia que cupiera entera,
			-- y como el tablado se vacia muchas veces en mitad de una tirada -pasa en el 31 % de los
			-- cambios de cuadro de Fuente Ovejuna y de Peribanez-, esas secuencias se quedaban sin
			-- cuadro: nulos donde habia un dato. Que la tirada siga sonando despues del corte no es un
			-- problema que resolver, es lo que hay que poder medir, y para eso va `cuadro_continua`.
			left join lateral (
				select j.jornada_id, j.jornada_num
				from public.jornadas j
				where j.obra_id = sm.obra_id
					and sm.v_ini between j.v_ini and j.v_fin
				order by j.jornada_num
				limit 1
			) jornada_ref on true
			left join lateral (
				select c.cuadro_id, c.cuadro_num, c.v_fin
				from public.cuadros_estructura c
				where c.obra_id = sm.obra_id
					and sm.v_ini between c.v_ini and c.v_fin
				order by (c.jornada_id = jornada_ref.jornada_id) desc nulls last,
					c.v_fin - c.v_ini, c.v_ini, c.cuadro_id
				limit 1
			) cuadro_ref on true
			left join caracterizaciones_by_secuencia cseq on cseq.secuencia_id = sm.secuencia_id
			left join subtipos_by_secuencia sseq on sseq.secuencia_id = sm.secuencia_id
			left join rasgos_by_secuencia rseq on rseq.secuencia_id = sm.secuencia_id
			left join metros_by_secuencia mseq on mseq.secuencia_id = sm.secuencia_id
			left join desviaciones_by_secuencia dseq on dseq.secuencia_id = sm.secuencia_id
			where sm.obra_id = v_obra.obra_id
		),
		sinopsis_metrica_json as (
			select coalesce(
				jsonb_agg(
					jsonb_build_object(
						'secuencia_id', sm.secuencia_id,
						'v_ini', sm.v_ini,
						'v_fin', sm.v_fin,
						'n_versos', sm.n_versos,
						'estrofa_tipo_id', fo.arquitectura_id,
						'estrofa_tipo_term', coalesce(fo.arquitectura_nombre, fo.forma_nombre, 'sin_estrofa'),
						-- **La forma nombra el pasaje; la arquitectura es el detalle.** La sinopsis rotulaba
						-- «Octosilabica consonante» donde tenia que decir «Quintilla», y no podia arreglarse
						-- en la pantalla porque este bloque no mandaba el nombre de la forma.
						'estrofa_forma_term', coalesce(fo.forma_nombre, 'sin_estrofa'),
						'estrofa_forma_slug', fo.forma_slug,
						'estrofa_tipo_forma', fo.tipo_forma,
						'sinopsis', sm.sinopsis
					)
					order by sm.v_ini
				),
				'[]'::jsonb
			) as items
			from public.secuencias_metricas sm
			left join public.formas_de_la_obra(v_obra.obra_id) fo on fo.secuencia_id = sm.secuencia_id
			where sm.obra_id = v_obra.obra_id
		),
		distribucion_base as (
			select
				coalesce(fo.forma_nombre, 'sin_estrofa') as forma,
				fo.forma_slug,
				fo.tipo_forma as forma_tipo_forma,
				sum(fo.n_versos)::int as versos
			from public.formas_de_la_obra(v_obra.obra_id) fo
			group by 1, 2, 3
		),
		distribucion_totales as (
			select coalesce(sum(d.versos), 0)::numeric as versos_totales
			from distribucion_base d
		),
		distribucion_json as (
			select coalesce(
				jsonb_agg(
					jsonb_build_object(
						'forma', d.forma,
						'forma_slug', d.forma_slug,
						'forma_tipo_forma', d.forma_tipo_forma,
						'versos', d.versos,
						'porcentaje',
							case
								when t.versos_totales > 0 then round((d.versos::numeric * 100.0) / t.versos_totales, 2)
								else 0
							end
					)
					order by d.versos desc, d.forma
				),
				'[]'::jsonb
			) as items
			from distribucion_base d
			cross join distribucion_totales t
		),
		comentarios_publicos_json as (
			select public.get_obra_comentarios_publicos(v_obra.obra_id, p_include_hidden) as items
		)
		select jsonb_build_object(
			'obra',
			jsonb_build_object(
				'obra_id', v_obra.obra_id,
				'titulo', v_obra.titulo,
				'variantes_titulo', coalesce(v_obra.variantes_titulo, '{}'::text[]),
				'dataciones', v_obra.dataciones, 'fecha_inicio_trad', v_obra.fecha_inicio_trad,
				'fecha_fin_trad', v_obra.fecha_fin_trad,
				'fuente_fecha', v_obra.fuente_fecha,
				'genero_term', (
					select coalesce(vg.etiqueta, vg.termino)
					from public.vocabularios vg
					where vg.termino_id = v_obra.genero_id
					limit 1
				),
				'total_versos', v_obra.total_versos,
				'edicion', v_obra.edicion,
				'observaciones', v_obra.observaciones,
				'bibliografia', v_obra.bibliografia,
				'updated_at', v_obra.updated_at,
				'autor_ficha_publico', v_obra.autor_ficha_publico,
				'autor_ficha_email_publico', (
					select e.email
					from public.editores e
					where e.user_id = v_obra.editor_asignado
					limit 1
				),
				'autor_ficha_orcid_publico', (
					select e.orcid
					from public.editores e
					where e.user_id = v_obra.editor_asignado
					limit 1
				),
				'visible_publico', v_obra.visible_publico
			),
			'autoria',
			jsonb_build_object(
				'autores', (select items from autoria_autores_json),
				'grupos', (select items from grupos_autoria_json)
			),
			'estructura',
			jsonb_build_object(
				'jornadas', (select items from jornadas_json),
				'cuadros', (select items from cuadros_json)
			),
			'metrica',
			jsonb_build_object(
				'secuencias', (select items from secuencias_json),
				'distribucion_formas', (select items from distribucion_json)
			),
			'sinopsis_metrica',
			jsonb_build_object(
				'secuencias', (select items from sinopsis_metrica_json)
			),
			'comentarios_publicos',
			coalesce((select items from comentarios_publicos_json), '[]'::jsonb)
		)
	);
end;
$function$;

CREATE OR REPLACE FUNCTION public.recompute_obra_resumen_estructura(p_obra_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
 if exists(select 1 from public.obras_editoriales where obra_id=p_obra_id and tipo_ficha='basica') then
  raise exception using errcode='42501',message='La ficha básica requiere el productor combinado, todavía no habilitado';
 end if; /* importador:aislado */
  update public.obras_resumen
  set
    jornadas_tramos = (
      select coalesce(
        jsonb_agg(
          jsonb_build_object('i', j.v_ini, 'f', j.v_fin, 'n', j.jornada_num)
          order by j.v_ini, j.v_fin, j.jornada_num
        ),
        '[]'::jsonb
      )
      from public.jornadas j
      where j.obra_id = p_obra_id
    ),
    cuadros_tramos = (
      select coalesce(
        jsonb_agg(
          jsonb_build_object(
            'i', c.v_ini,
            'f', c.v_fin,
            'n', c.cuadro_num,
            'j', c.jornada_num
          )
          order by c.v_ini, c.v_fin, c.cuadro_id
        ),
        '[]'::jsonb
      )
      from public.cuadros_estructura c
      where c.obra_id = p_obra_id
    )
  where obra_id = p_obra_id;
end;
$function$;

CREATE OR REPLACE FUNCTION public.eliminar_ficha_basica(p_importacion uuid, p_confirmacion text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  importacion public.importaciones_metricas%rowtype;
  obra_destino uuid;
  jornadas_guardadas jsonb;
  jornadas_importadas jsonb;
begin
  if not public.auth_is_admin_or_ip() or not public.auth_puede_importar_metrica() then
    raise exception using errcode = '42501', message = 'Solo admin o IP pueden eliminar fichas básicas';
  end if;

  -- El guardado de básicas y el inicio de completas bloquean primero la obra.
  select o.obra_id into obra_destino
    from public.obras o join public.importaciones_metricas i using (obra_id)
    where i.importacion_id = p_importacion
    for update of o;
  select * into importacion
    from public.importaciones_metricas
    where importacion_id = p_importacion and obra_id = obra_destino
    for update;
  if not found then
    raise exception using errcode = 'P0002', message = 'La ficha ya no está disponible';
  end if;
  if not importacion.usada_en_corpus
    or exists (select 1 from public.fichas_completas where obra_id = obra_destino) then
    raise exception using errcode = '23514', message = 'La obra ya no tiene una ficha básica vigente';
  end if;
  if btrim(p_confirmacion) is distinct from btrim(importacion.datos_confirmados #>> '{metadatos,titulo}') then
    raise exception using errcode = '22023', message = 'Escribe el título de la obra para confirmar';
  end if;

  perform 1 from public.jornadas where obra_id = obra_destino for update;
  perform 1 from public.secuencias_metricas where obra_id = obra_destino for update;

  select jsonb_agg(jsonb_build_array(jornada_num, v_ini, v_fin) order by jornada_num)
    into jornadas_guardadas from public.jornadas where obra_id = obra_destino;
  select jsonb_agg(jsonb_build_array((j->>'numero')::int, (j->>'v_ini')::int, (j->>'v_fin')::int)
    order by (j->>'numero')::int)
    into jornadas_importadas from jsonb_array_elements(importacion.datos_confirmados->'jornadas') j;

  -- Las jornadas no tienen FK a la importación. Cotejamos sus rangos y
  -- comprobamos las dependencias antes de retirar la estructura importada.
  if jornadas_guardadas is distinct from jornadas_importadas
    or exists (select 1 from public.cuadros where obra_id = obra_destino)
    or exists (
      select 1 from public.jornadas j where j.obra_id = obra_destino and (
        exists (select 1 from public.atribuciones where jornada_id = j.jornada_id)
        or exists (select 1 from public.grupos_atribucion where jornada_id = j.jornada_id)
        or exists (select 1 from public.comentarios_internos where jornada_id = j.jornada_id)
      )
    )
    or exists (
      select 1 from public.secuencias_metricas s where s.obra_id = obra_destino and (
        not exists (select 1 from public.metrica_minima_secuencias m
          where m.secuencia_id = s.secuencia_id and m.importacion_id = p_importacion)
        or num_nonnulls(s.estrofa_tipo_id, s.inaugura_espacio, s.intervencion_personajes_femeninos,
          s.intervencion_figuras_donaire, s.intervencion_personajes_sobrenaturales, s.sinopsis,
          s.versos_partidos, s.evento_sobrenatural, s.generos_intervinientes) > 0
        or exists (select 1 from public.anotaciones_metricas where secuencia_id = s.secuencia_id)
        or exists (select 1 from public.comentarios_internos where secuencia_id = s.secuencia_id)
        or exists (select 1 from public.migracion_secuencias where secuencia_id = s.secuencia_id)
        or exists (select 1 from public.secuencias_subtipos_estrofa where secuencia_id = s.secuencia_id)
        or exists (select 1 from public.secuencias_caracterizaciones_rango where secuencia_id = s.secuencia_id)
      )
    ) then
    raise exception using errcode = '23514',
      message = 'La obra contiene estructura o anotaciones ajenas a la importación';
  end if;

  delete from public.secuencias_metricas s using public.metrica_minima_secuencias m
    where s.obra_id = obra_destino and s.secuencia_id = m.secuencia_id and m.importacion_id = p_importacion;
  delete from public.jornadas where obra_id = obra_destino;
  delete from public.importaciones_metricas where importacion_id = p_importacion;
  update public.obras set total_versos = null where obra_id = obra_destino;

  return jsonb_build_object('eliminada', true, 'obra_id', obra_destino);
end;
$function$;

commit;
