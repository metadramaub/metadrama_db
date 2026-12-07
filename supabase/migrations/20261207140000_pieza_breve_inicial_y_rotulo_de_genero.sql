begin;

alter table public.obras add column genero_literal text
  check (char_length(genero_literal) <= 2000);

update public.vocabularios set activo = false
where categoria = 'genero' and termino = 'loa';

insert into public.vocabularios (categoria, termino, etiqueta, orden, activo)
values ('genero', 'pieza_breve_inicial', 'Pieza breve inicial', 50, true);

set local search_path = public, extensions;

create or replace view public.obras_editoriales with (security_invoker = true) as
SELECT o.obra_id,
    o.titulo,
    o.titulo_normalizado,
    o.variantes_titulo,
    dr.inicio AS fecha_inicio_trad,
    dr.fin AS fecha_fin_trad,
    dr.fuente AS fuente_fecha,
    dm.inicio AS fecha_inicio_metadrama,
    dm.fin AS fecha_fin_metadrama,
    COALESCE(f.edicion_base, (i.datos_confirmados #>> '{metadatos,edicion_base}'::text[])) AS edicion,
    f.editor_asignado,
    f.fecha_asignacion,
    COALESCE(f.estado, ( SELECT vocabularios.termino_id
           FROM vocabularios
          WHERE (((vocabularios.categoria)::text = 'estado'::text) AND ((vocabularios.termino)::text = 'borrador'::text)))) AS estado,
    COALESCE(f.visible_publico, false) AS visible_publico,
    f.fecha_cambio_estado,
    f.observaciones,
    o.genero_id,
    o.total_versos,
    f.bibliografia,
    o.created_at,
    o.updated_at,
    f.autor_ficha_publico,
    o.slug,
    COALESCE(f.sin_figuras_donaire, false) AS sin_figuras_donaire,
    COALESCE(f.sin_personajes_sobrenaturales, false) AS sin_personajes_sobrenaturales,
    COALESCE(f.sin_eventos_sobrenaturales, false) AS sin_eventos_sobrenaturales,
    f.fecha_publicacion,
        CASE
            WHEN (f.obra_id IS NOT NULL) THEN 'normal'::text
            WHEN (i.importacion_id IS NOT NULL) THEN 'basica'::text
            ELSE 'sin_ficha'::text
        END AS tipo_ficha,
    f.inicio_elaboracion,
    f.procedencia_registro,
    i.importacion_id,
    i.importado_por,
    COALESCE(( SELECT array_agg(c.codigo ORDER BY c.codigo) AS array_agg
           FROM (obras_corpus oc
             JOIN corpus c USING (corpus_id))
          WHERE (oc.obra_id = o.obra_id)), '{}'::text[]) AS corpus,
    autores_de_obra_editorial(o.obra_id) AS autores,
    COALESCE(( SELECT jsonb_agg((to_jsonb(d.*) - 'obra_id'::text) ORDER BY d.clase) AS jsonb_agg
           FROM obras_dataciones d
          WHERE (d.obra_id = o.obra_id)), '[]'::jsonb) AS dataciones,
    o.genero_literal
   FROM ((((obras o
     LEFT JOIN fichas_completas f USING (obra_id))
     LEFT JOIN importaciones_metricas i ON (((i.obra_id = o.obra_id) AND i.usada_en_corpus)))
     LEFT JOIN obras_dataciones dr ON (((dr.obra_id = o.obra_id) AND (dr.clase = 'referencia'::text))))
     LEFT JOIN obras_dataciones dm ON (((dm.obra_id = o.obra_id) AND (dm.clase = 'metrica'::text))));

CREATE OR REPLACE FUNCTION public.escribir_obra_editorial()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
 actor uuid:=auth.uid(); gestor boolean:=public.auth_is_admin_or_ip();
 servicio boolean:=coalesce(nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'role',current_setting('request.jwt.claim.role',true),'')='service_role'
                   or (actor is null and session_user in ('postgres','supabase_admin'));
 id uuid; borrador uuid; actual public.fichas_completas%rowtype; fechas jsonb; marca_actual timestamptz;
begin
 select termino_id into borrador from public.vocabularios where categoria='estado' and termino='borrador';
 if tg_op='INSERT' then
  if not(gestor or servicio or (new.tipo_ficha='basica' and public.auth_puede_importar_metrica())) then
   raise exception 'No puedes crear obras' using errcode='42501';
  end if;
  id:=coalesce(new.obra_id,gen_random_uuid());
  insert into public.obras(obra_id,titulo,titulo_normalizado,variantes_titulo,genero_id,genero_literal,total_versos,slug)
  values(id,new.titulo,new.titulo_normalizado,new.variantes_titulo,new.genero_id,nullif(btrim(new.genero_literal),''),new.total_versos,coalesce(new.slug,''));
  perform public.escribir_dataciones_obra(id,coalesce(new.dataciones,jsonb_build_array(
   jsonb_build_object('clase','referencia','inicio',new.fecha_inicio_trad,'fin',new.fecha_fin_trad,'fuente',new.fuente_fecha),
   jsonb_build_object('clase','metrica','inicio',new.fecha_inicio_metadrama,'fin',new.fecha_fin_metadrama))));
  if new.tipo_ficha in ('normal', 'completa') or new.editor_asignado is not null or
     (new.tipo_ficha is null and (new.edicion is not null or new.estado is not null)) then
   insert into public.fichas_completas(obra_id,editor_asignado,fecha_asignacion,procedencia_registro,
    estado,edicion_base,bibliografia,observaciones,visible_publico,sin_figuras_donaire,
    sin_personajes_sobrenaturales,sin_eventos_sobrenaturales)
   values(id,new.editor_asignado,case when new.editor_asignado is not null then now() end,
    'nuevo',coalesce(new.estado,borrador),new.edicion,new.bibliografia,new.observaciones,
    coalesce(new.visible_publico,false),coalesce(new.sin_figuras_donaire,false),
    coalesce(new.sin_personajes_sobrenaturales,false),coalesce(new.sin_eventos_sobrenaturales,false));
  end if;
  -- Al importar, la fila de importación se escribe después y el tipo de la proyección aún es sin_ficha.
  new.obra_id:=id;
  if new.tipo_ficha = 'completa' then new.tipo_ficha := 'normal'; end if;
  select slug,created_at,updated_at,dataciones into new.slug,new.created_at,new.updated_at,new.dataciones from public.obras_editoriales where obra_id=id;
  return new;
 end if;
 id:=old.obra_id;
 select updated_at into marca_actual from public.obras where obra_id=id for update;
 if not found then raise exception 'Obra no encontrada' using errcode='P0002'; end if;
 if marca_actual is distinct from old.updated_at then
  raise exception 'La obra ha cambiado durante el guardado. Conserva los cambios y recarga los datos' using errcode='40001';
 end if;
 if new.obra_id is distinct from old.obra_id and tg_op='UPDATE' then raise exception 'No se cambia la identidad'; end if;
 if tg_op='DELETE' then
  if not(gestor or servicio) then raise exception 'No puedes eliminar obras' using errcode='42501'; end if;
  delete from public.obras where obra_id=id; return old;
 end if;
 if not(gestor or servicio or public.auth_puede_editar_obra(id)) then
  -- La RPC del importador completa extensión antes de confirmar la copia, sin elaboración completa.
  if not(public.auth_puede_importar_metrica() and (old.tipo_ficha='sin_ficha' or exists(
      select 1 from public.importaciones_metricas where obra_id=id and importado_por=actor)) and
    (to_jsonb(new)-'total_versos')=(to_jsonb(old)-'total_versos')) then
   raise exception 'No puedes editar esta obra' using errcode='42501';
  end if;
 end if;
 if new.tipo_ficha is distinct from old.tipo_ficha then
  raise exception 'Utiliza la operación de inicio o importación de ficha' using errcode='23514';
 end if;
 if old.tipo_ficha<>'normal' and row(new.editor_asignado,new.edicion,new.bibliografia,new.observaciones,
  new.visible_publico,new.estado,new.sin_figuras_donaire,new.sin_personajes_sobrenaturales,new.sin_eventos_sobrenaturales)
  is distinct from row(old.editor_asignado,old.edicion,old.bibliografia,old.observaciones,
  old.visible_publico,old.estado,old.sin_figuras_donaire,old.sin_personajes_sobrenaturales,old.sin_eventos_sobrenaturales) then
  raise exception 'Estos datos requieren una ficha normal' using errcode='PT409';
 end if;
 if not(gestor or servicio) and row(new.editor_asignado,new.visible_publico,new.autor_ficha_publico)
    is distinct from row(old.editor_asignado,old.visible_publico,old.autor_ficha_publico) then
  raise exception 'Asignación y publicación reservadas a gestores' using errcode='42501';
 end if;
 if not(gestor or servicio) and new.estado is distinct from old.estado and not exists(
  select 1 from public.vocabularios a cross join public.vocabularios b
  where a.termino_id=old.estado and b.termino_id=new.estado and
   (a.termino||':'||b.termino) in ('borrador:vista_previa','vista_previa:borrador',
     'vista_previa:listo_para_publicar','listo_para_publicar:borrador')) then
  raise exception 'Transición editorial no permitida' using errcode='42501';
 end if;
 if not(gestor or servicio) and old.tipo_ficha='normal' and old.estado<>borrador and
    (to_jsonb(new)-'estado') is distinct from (to_jsonb(old)-'estado') then
  raise exception 'El contenido solo se edita en borrador' using errcode='42501';
 end if;
 update public.obras set titulo=new.titulo,titulo_normalizado=new.titulo_normalizado,
  variantes_titulo=new.variantes_titulo,genero_id=new.genero_id,
  genero_literal=nullif(btrim(new.genero_literal),''),
  total_versos=new.total_versos,slug=new.slug where obra_id=id;
 if new.dataciones is distinct from old.dataciones then
  perform public.escribir_dataciones_obra(id,new.dataciones);
 elsif row(new.fecha_inicio_trad,new.fecha_fin_trad,new.fuente_fecha,new.fecha_inicio_metadrama,new.fecha_fin_metadrama)
   is distinct from row(old.fecha_inicio_trad,old.fecha_fin_trad,old.fuente_fecha,old.fecha_inicio_metadrama,old.fecha_fin_metadrama) then
  -- Compatibilidad temporal con clientes anteriores; las demás ediciones no pierden los calificadores.
  select jsonb_agg(coalesce((select to_jsonb(d)-'obra_id' from public.obras_dataciones d
   where d.obra_id=id and d.clase=x->>'clase'),'{}')||x) into fechas from jsonb_array_elements(jsonb_build_array(
   jsonb_build_object('clase','referencia','inicio',new.fecha_inicio_trad,'fin',new.fecha_fin_trad,'fuente',new.fuente_fecha),
   jsonb_build_object('clase','metrica','inicio',new.fecha_inicio_metadrama,'fin',new.fecha_fin_metadrama))) x;
  perform public.escribir_dataciones_obra(id,fechas);
 end if;
 update public.fichas_completas set editor_asignado=new.editor_asignado,
  fecha_asignacion=case when editor_asignado is distinct from new.editor_asignado then now() else fecha_asignacion end,
  edicion_base=new.edicion,bibliografia=new.bibliografia,observaciones=new.observaciones,
  estado=new.estado,visible_publico=new.visible_publico,fecha_cambio_estado=case when estado is distinct from new.estado then now() else fecha_cambio_estado end,
  sin_figuras_donaire=new.sin_figuras_donaire,sin_personajes_sobrenaturales=new.sin_personajes_sobrenaturales,
  sin_eventos_sobrenaturales=new.sin_eventos_sobrenaturales,updated_at=now() where obra_id=id;
 select * into new from public.obras_editoriales where obra_id=id;
 return new;
end $function$;

create trigger obras_genero_dirty
after update of genero_id, genero_literal on public.obras
for each row
when (old.genero_id is distinct from new.genero_id or old.genero_literal is distinct from new.genero_literal)
execute function public.mark_obra_resumen_dirty();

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
				'genero_literal', v_obra.genero_literal,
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

create or replace function public.esquema_documento_minimo() returns json
language sql immutable set search_path = '' as $$
  select $schema${"$schema":"https://json-schema.org/draft/2020-12/schema","type":"object","properties":{"esquema":{"type":"string","const":"versologia-ficha-minima/0.2"},"obra_ref":{"type":"string","minLength":1},"metadatos":{"type":"object","properties":{"titulo":{"type":"string","minLength":1},"autor_nombre":{"type":"string"},"genero":{"type":"string","minLength":1},"edicion_base":{"type":"string","minLength":1},"fecha_inicio":{"anyOf":[{"type":"integer","exclusiveMinimum":0,"maximum":2147483647},{"type":"null"}]},"fecha_fin":{"anyOf":[{"type":"integer","exclusiveMinimum":0,"maximum":2147483647},{"type":"null"}]},"inicio_inclusivo":{"type":"boolean"},"fin_inclusivo":{"type":"boolean"},"fecha_aproximada":{"type":"boolean"},"variantes_titulo":{"type":"array","items":{"type":"string","minLength":1}},"propuestas_autoria":{"type":"array","items":{"type":"object","propertyNames":{"type":"string"},"additionalProperties":{}}},"fuente_fecha":{"default":null,"anyOf":[{"type":"string","minLength":1},{"type":"null"}]},"fundamento_autoria":{"default":null,"anyOf":[{"type":"string","minLength":1},{"type":"null"}]},"observaciones":{"type":"array","items":{"type":"string","minLength":1}},"genero_literal":{"type":"string","maxLength":2000}},"required":["titulo","autor_nombre","genero","edicion_base","fecha_inicio","fecha_fin","fuente_fecha","fundamento_autoria","observaciones"],"additionalProperties":false},"jornadas":{"minItems":1,"type":"array","items":{"type":"object","properties":{"numero":{"type":"integer","exclusiveMinimum":0,"maximum":2147483647},"v_ini":{"type":"integer","exclusiveMinimum":0,"maximum":2147483647},"v_fin":{"type":"integer","exclusiveMinimum":0,"maximum":2147483647},"rotulo_literal":{"anyOf":[{"type":"string","minLength":1},{"type":"null"}]}},"required":["numero","v_ini","v_fin","rotulo_literal"],"additionalProperties":false}},"segmentos":{"minItems":1,"type":"array","items":{"type":"object","properties":{"ref":{"type":"string","minLength":1},"v_ini":{"type":"integer","exclusiveMinimum":0,"maximum":2147483647},"v_fin":{"type":"integer","exclusiveMinimum":0,"maximum":2147483647},"segmentacion":{"type":"string","enum":["provisional","confirmada"]},"origen":{"type":"object","properties":{"tramo_ref":{"type":"string","minLength":1},"denominacion_literal":{"anyOf":[{"type":"string","minLength":1},{"type":"null"}]},"fuente_id":{"type":"string","minLength":1},"pagina":{"anyOf":[{"type":"integer","exclusiveMinimum":0,"maximum":2147483647},{"type":"null"}]},"notas_ref":{"type":"array","items":{"type":"string","minLength":1}},"tramos_ref":{"minItems":2,"type":"array","items":{"type":"string","minLength":1}},"correcciones":{"type":"array","minItems":1,"items":{"type":"object","properties":{"tramo_ref":{"type":"string","minLength":1},"v_ini":{"type":"integer","exclusiveMinimum":0,"maximum":2147483647},"v_fin":{"type":"integer","exclusiveMinimum":0,"maximum":2147483647},"n_versos_fuente":{"anyOf":[{"type":"integer","exclusiveMinimum":0,"maximum":2147483647},{"type":"null"}]},"motivo":{"type":"string","minLength":1,"maxLength":2000}},"required":["tramo_ref","v_ini","v_fin","n_versos_fuente","motivo"],"additionalProperties":false}}},"required":["tramo_ref","denominacion_literal","fuente_id","pagina","notas_ref"],"additionalProperties":false},"identificacion":{"anyOf":[{"type":"object","properties":{"forma_slug":{"type":"string","minLength":1},"arquitectura_slug":{"anyOf":[{"type":"string","minLength":1},{"type":"null"}]}},"required":["forma_slug","arquitectura_slug"],"additionalProperties":false},{"type":"null"}]},"candidatas":{"type":"array","items":{"type":"object","properties":{"forma_slug":{"type":"string","minLength":1},"arquitectura_slug":{"anyOf":[{"type":"string","minLength":1},{"type":"null"}]}},"required":["forma_slug","arquitectura_slug"],"additionalProperties":false}},"regla_id":{"anyOf":[{"type":"string","minLength":1},{"type":"null"}]},"nota":{"anyOf":[{"type":"string","minLength":1},{"type":"null"}]},"detalles_fuente":{"type":"array","items":{"anyOf":[{"type":"object","properties":{"literal":{"type":"string","minLength":1},"dimension":{"type":"string","const":"estructura"},"tipo_seccion":{"type":"string","const":"remate"},"nombre":{"type":"string","minLength":1},"n_versos":{"type":"integer","exclusiveMinimum":0,"maximum":2147483647},"posicion":{"type":"string","const":"final"}},"required":["literal","dimension","tipo_seccion","nombre","n_versos","posicion"],"additionalProperties":false},{"type":"object","properties":{"literal":{"type":"string","minLength":1},"rasgo_slug":{"type":"string","minLength":1},"valor_slug":{"type":"string","minLength":1}},"required":["rasgo_slug","valor_slug"],"additionalProperties":false},{"type":"object","properties":{"literal":{"type":"string","minLength":1},"dimension":{"type":"string","const":"asonancia"}},"required":["literal"],"additionalProperties":false}]}},"desviaciones":{"type":"array","items":{"type":"object","properties":{"v_ini":{"type":"integer","exclusiveMinimum":0,"maximum":2147483647},"v_fin":{"type":"integer","exclusiveMinimum":0,"maximum":2147483647},"dimension":{"type":"string","enum":["metro","estructura"]},"relacion_norma":{"type":"string","enum":["menor_que_norma","mayor_que_norma","sobra","falta","otra"]},"metro_observado_slug":{"type":"string","minLength":1},"nota_ref":{"type":"string","minLength":1},"texto_fuente":{"type":"string","minLength":1},"nota":{"anyOf":[{"type":"string","minLength":1},{"type":"null"}]}},"required":["v_ini","v_fin","dimension","relacion_norma","nota_ref","texto_fuente","nota"],"additionalProperties":false}},"caracterizaciones":{"type":"array","items":{"anyOf":[{"type":"object","properties":{"termino":{"type":"string","const":"prosa"},"v_ini":{"type":"integer","exclusiveMinimum":0,"maximum":2147483647},"v_fin":{"type":"integer","exclusiveMinimum":0,"maximum":2147483647},"tramo_ref":{"type":"string","minLength":1},"literal":{"type":"string","minLength":1}},"required":["termino","v_ini","v_fin","tramo_ref","literal"],"additionalProperties":false},{"type":"object","properties":{"termino":{"type":"string","const":"cantado"},"v_ini":{"type":"integer","exclusiveMinimum":0,"maximum":2147483647},"v_fin":{"type":"integer","exclusiveMinimum":0,"maximum":2147483647},"tramo_ref":{"type":"string","minLength":1},"nota_ref":{"type":"string","minLength":1},"literal":{"type":"string","minLength":1}},"required":["termino","v_ini","v_fin","tramo_ref","nota_ref","literal"],"additionalProperties":false}]}}},"required":["ref","v_ini","v_fin","segmentacion","origen","identificacion","candidatas","regla_id","nota","detalles_fuente","desviaciones"],"additionalProperties":false}},"comprobacion":{"type":"object","properties":{"avisos_longitud":{"type":"array","items":{"type":"object","properties":{"segmento_ref":{"type":"string","minLength":1},"v_ini":{"type":"integer","exclusiveMinimum":0,"maximum":2147483647},"v_fin":{"type":"integer","exclusiveMinimum":0,"maximum":2147483647},"mensaje":{"type":"string","minLength":1}},"required":["segmento_ref","v_ini","v_fin","mensaje"],"additionalProperties":false}}},"required":["avisos_longitud"],"additionalProperties":false},"numeracion":{"type":"object","properties":{"tipo":{"type":"string","const":"por_jornada"},"desplazamientos":{"minItems":2,"type":"array","items":{"type":"object","properties":{"jornada":{"type":"integer","exclusiveMinimum":0,"maximum":2147483647},"desplazamiento":{"type":"integer","minimum":0,"maximum":9007199254740991}},"required":["jornada","desplazamiento"],"additionalProperties":false}}},"required":["tipo","desplazamientos"],"additionalProperties":false},"procedencia":{"type":"object","properties":{"reglas_version":{"type":"string","minLength":1},"catalogo_revision":{"type":"integer","minimum":0,"maximum":9007199254740991},"extraccion_sha256":{"type":"string","pattern":"^[a-f0-9]{64}$"},"entradas_sha256":{"type":"object","propertyNames":{"type":"string","minLength":1},"additionalProperties":{"type":"string","pattern":"^[a-f0-9]{64}$"}},"ejecucion":{"type":"object","properties":{"generador":{"anyOf":[{"type":"string","minLength":1,"maxLength":2000},{"type":"null"}]},"modelo":{"anyOf":[{"type":"string","minLength":1,"maxLength":2000},{"type":"null"}]},"modo":{"anyOf":[{"type":"string","minLength":1,"maxLength":2000},{"type":"null"}]},"plan":{"anyOf":[{"type":"string","minLength":1,"maxLength":2000},{"type":"null"}]},"parametros":{"anyOf":[{"type":"string","minLength":1,"maxLength":2000},{"type":"null"}]},"prompt_version":{"anyOf":[{"type":"string","minLength":1,"maxLength":2000},{"type":"null"}]}},"required":["generador","modelo","prompt_version"],"additionalProperties":false}},"required":["reglas_version","catalogo_revision","extraccion_sha256","entradas_sha256"],"additionalProperties":false}},"required":["esquema","obra_ref","metadatos","jornadas","segmentos","procedencia"],"additionalProperties":false}$schema$::json;
$$;

CREATE OR REPLACE FUNCTION public.guardar_ficha_basica(p_peticion uuid, p_autor uuid, p_datos jsonb, p_entrada_original jsonb, p_coincidencias_revisadas uuid[] DEFAULT '{}'::uuid[], p_obra uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
<<importar>>
declare
  v_actor uuid:=auth.uid(); v_obra uuid:=coalesce(p_obra,gen_random_uuid()); v_importacion uuid:=gen_random_uuid();
  v_grupo uuid:=gen_random_uuid(); v_atribucion uuid:=gen_random_uuid(); v_secuencia uuid;
  v_anterior public.importaciones_metricas%rowtype;
  v_genero uuid; v_borrador uuid; v_tradicional uuid; v_unica uuid; v_individual uuid;
  v_meta jsonb; v_fila jsonb; v_candidata jsonb; v_detalle jsonb; v_desviacion jsonb;
  v_forma uuid; v_arquitectura uuid; v_inicio integer; v_fin integer;
  v_prev integer; v_num integer; v_total bigint:=0; v_ahora timestamptz:=now();
  v_revisadas uuid[]; v_coincidencias uuid[]; v_desplazamientos jsonb;
begin
  if not public.auth_puede_importar_metrica() then
    raise exception using errcode='42501',message='La sesión no puede importar métrica';
  end if;
  if p_peticion is null or (p_autor is null and not (
    public.auth_is_admin_or_ip() and (p_obra is not null or p_datos#>'{metadatos,propuestas_autoria}' is not null)
  ))
    or p_datos is null or p_entrada_original is null
    or jsonb_typeof(p_entrada_original)<>'object' or pg_column_size(p_entrada_original)>10485760
    or pg_column_size(p_datos)>10485760 then
    raise exception using errcode='22023',message='Petición incompleta o documento demasiado grande';
  end if;
  select coalesce(array_agg(distinct id order by id),array[]::uuid[]) into v_revisadas
    from unnest(coalesce(p_coincidencias_revisadas,array[]::uuid[])) ids(id) where id is not null;
  -- La misma clave se serializa incluso entre dos transacciones simultáneas.
  perform pg_advisory_xact_lock(hashtextextended(v_actor::text||':'||p_peticion::text,0));
  select * into v_anterior from public.importaciones_metricas
    where importado_por=v_actor and peticion_id=p_peticion;
  if found then
    if (p_obra is not null and v_anterior.obra_id<>p_obra) or v_anterior.datos_confirmados is distinct from p_datos
      or v_anterior.autor_id is distinct from p_autor
      or v_anterior.entrada_original is distinct from p_entrada_original
      or v_anterior.coincidencias_revisadas is distinct from v_revisadas then
      raise exception using errcode='23505',message='La petición ya se usó con otros datos';
    end if;
    return jsonb_build_object('obra_id',v_anterior.obra_id,'importacion_id',v_anterior.importacion_id,'repetida',true);
  end if;
  if p_obra is not null then
    perform 1 from public.obras where obra_id=p_obra for update;
    if not found then raise exception 'Obra de destino no encontrada' using errcode='P0002'; end if;
    if exists(select 1 from public.obras o join public.vocabularios v on v.termino_id=o.genero_id
      where o.obra_id=p_obra and v.categoria='genero' and v.termino='pieza_breve_inicial') then
      raise exception 'La pieza breve inicial se registra en el editor de obras' using errcode='23514';
    end if;
    if exists(select 1 from public.fichas_completas where obra_id=p_obra)
      or exists(select 1 from public.importaciones_metricas where obra_id=p_obra)
      or exists(select 1 from public.secuencias_metricas where obra_id=p_obra)
      or exists(select 1 from public.jornadas where obra_id=p_obra) then
      raise exception 'La obra ya tiene ficha o estructura; no se sobrescribe' using errcode='23514';
    end if;
  end if;
  if not extensions.jsonb_matches_schema(public.esquema_documento_minimo(),p_datos) then
    raise exception using errcode='23514',message='El documento no cumple el contrato de ficha mínima';
  end if;
  if not extensions.jsonb_matches_schema(public.esquema_extraccion_minima(),p_entrada_original)
    or (p_entrada_original->>'obra_ref') is distinct from (p_datos->>'obra_ref') then
    raise exception using errcode='23514',message='Falta la extracción original de esta obra';
  end if;
  -- Ediciones que numeran cada jornada desde 1: desplazamientos recalculados desde el original.
  v_desplazamientos:=public.comprobar_numeracion_minima(p_datos,p_entrada_original);
  v_meta:=p_datos->'metadatos';
  if (v_meta ? 'propuestas_autoria' or v_meta ? 'variantes_titulo')
    and (p_obra is not null or p_autor is not null or not public.auth_is_admin_or_ip()) then
    raise exception 'Los metadatos del borrador solo se pueden guardar al crear una obra' using errcode='42501';
  end if;
  if btrim(v_meta->>'titulo')='' or btrim(v_meta->>'edicion_base')='' then
    raise exception using errcode='23514',message='Título y edición no pueden estar vacíos';
  end if;
  if p_autor is not null and not exists (select 1 from public.autores where autor_id=p_autor
    and btrim(nombre_completo)=btrim(v_meta->>'autor_nombre')) then
    raise exception using errcode='23514',message='Selecciona un autor del catálogo y su nombre vigente';
  end if;
  select termino_id into v_genero from public.vocabularios
    where categoria='genero' and termino=v_meta->>'genero' and coalesce(activo,true)
      and termino<>'pieza_breve_inicial';
  select termino_id into v_borrador from public.vocabularios where categoria='estado' and termino='borrador';
  select termino_id into v_tradicional from public.vocabularios where categoria='tipo_atribucion' and termino='tradicional';
  select termino_id into v_unica from public.vocabularios where categoria='modalidad_atribucion' and termino='unica';
  select termino_id into v_individual from public.vocabularios where categoria='composicion_autoria' and termino='individual';
  if v_genero is null or v_borrador is null or v_tradicional is null or v_unica is null or v_individual is null then
    raise exception using errcode='23514',message='Faltan referencias del vocabulario';
  end if;
  if (v_meta->>'fecha_inicio')::integer + (case when (v_meta->>'inicio_inclusivo')::boolean is false then 1 else 0 end)
    > (v_meta->>'fecha_fin')::integer - (case when (v_meta->>'fin_inclusivo')::boolean is false then 1 else 0 end) then
    raise exception using errcode='23514',message='Fechas invertidas';
  end if;
  -- Un título coincidente pide revisión; no impone identidad, ni siquiera con el mismo autor.
  perform pg_advisory_xact_lock(hashtextextended(public.normalizar_titulo_importacion(v_meta->>'titulo'),1));
  select coalesce(array_agg(c.obra_id order by c.obra_id),array[]::uuid[]) into v_coincidencias
    from public.coincidencias_importacion_metrica(v_meta->>'titulo') c;
  if v_coincidencias is distinct from v_revisadas then
    raise exception using errcode='23505',message='Revisa las coincidencias antes de confirmar que se trata de otra obra';
  end if;
  v_prev:=null; v_num:=0;
  for v_fila in select value from jsonb_array_elements(p_datos->'jornadas') loop
    v_num:=v_num+1; v_inicio:=(v_fila->>'v_ini')::integer; v_fin:=(v_fila->>'v_fin')::integer;
    if (v_fila->>'numero')::integer<>v_num or v_fin<v_inicio
      or (v_prev is not null and v_inicio::bigint<>v_prev::bigint+1) then
      raise exception using errcode='23514',message='Jornadas desordenadas, discontinuas o con rangos invertidos';
    end if;
    v_prev:=v_fin;
  end loop;
  if (p_datos#>>'{segmentos,0,v_ini}')::integer<>(p_datos#>>'{jornadas,0,v_ini}')::integer or
    (p_datos->'segmentos'->-1->>'v_fin')::integer<>v_prev then
    raise exception using errcode='23514',message='Jornadas y segmentos no cubren el mismo rango';
  end if;
  if (select count(*)<>count(distinct value->>'ref') from jsonb_array_elements(p_datos->'segmentos')) then
    raise exception using errcode='23514',message='Referencias de segmento repetidas';
  end if;

  if p_obra is null then
  insert into public.obras_editoriales(obra_id,titulo,estado,tipo_ficha,visible_publico,genero_id,genero_literal,
    edicion,observaciones,variantes_titulo)
  values(v_obra,v_meta->>'titulo',v_borrador,'basica',false,v_genero,nullif(btrim(v_meta->>'genero_literal'),''),v_meta->>'edicion_base',
    (select string_agg(value,E'\n' order by ord) from jsonb_array_elements_text(v_meta->'observaciones') with ordinality as o(value,ord)),
    array(select jsonb_array_elements_text(v_meta->'variantes_titulo')));
  else
    update public.obras set genero_id=coalesce(genero_id,v_genero),
      genero_literal=coalesce(genero_literal,nullif(btrim(v_meta->>'genero_literal'),'')) where obra_id=p_obra;
  end if;
  insert into public.obras_dataciones(obra_id,clase,inicio,fin,fuente,inicio_inclusivo,fin_inclusivo,aproximada)
  select v_obra,'referencia',(v_meta->>'fecha_inicio')::integer,(v_meta->>'fecha_fin')::integer,v_meta->>'fuente_fecha',
    coalesce((v_meta->>'inicio_inclusivo')::boolean,true),
    coalesce((v_meta->>'fin_inclusivo')::boolean,true),
    coalesce((v_meta->>'fecha_aproximada')::boolean,false)
    where (v_meta->>'fecha_inicio' is not null or v_meta->>'fecha_fin' is not null or nullif(v_meta->>'fuente_fecha','') is not null)
    on conflict(obra_id,clase) do update set inicio=excluded.inicio,fin=excluded.fin,
      fuente=coalesce(obras_dataciones.fuente,excluded.fuente),
      inicio_inclusivo=excluded.inicio_inclusivo,fin_inclusivo=excluded.fin_inclusivo,
      aproximada=excluded.aproximada
    where obras_dataciones.inicio is null and obras_dataciones.fin is null;
  if p_autor is not null and not exists(select 1 from public.atribuciones where obra_id=v_obra) then
  insert into public.grupos_atribucion(grupo_atribucion_id,obra_id) values(v_grupo,v_obra);
  insert into public.atribuciones(atribucion_id,obra_id,grupo_atribucion_id,tipo_atribucion_id,
    modalidad_atribucion_id,composicion_autoria_id,perfil_metrico,fuente_autoria)
  values(v_atribucion,v_obra,v_grupo,v_tradicional,v_unica,v_individual,true,v_meta->>'fundamento_autoria');
  insert into public.atribucion_autores(atribucion_id,autor_id,orden) values(v_atribucion,p_autor,1);
  insert into public.atribucion_evidencias(atribucion_id,tipo_atribucion_id,fuente_autoria,orden)
    values(v_atribucion,v_tradicional,v_meta->>'fundamento_autoria',1);
  end if;
  insert into public.jornadas(obra_id,jornada_num,v_ini,v_fin)
    select v_obra,(j->>'numero')::integer,(j->>'v_ini')::integer,(j->>'v_fin')::integer
    from jsonb_array_elements(p_datos->'jornadas') as r(j);
  insert into public.importaciones_metricas(importacion_id,obra_id,peticion_id,importado_por,
    importado_en,autor_id,genero_id,entrada_original,datos_confirmados,sha256_jsonb,coincidencias_revisadas)
  values(v_importacion,v_obra,p_peticion,v_actor,v_ahora,p_autor,v_genero,
    p_entrada_original,p_datos,encode(extensions.digest(convert_to(p_datos::text,'UTF8'),'sha256'),'hex'),v_revisadas);
  if v_meta ? 'propuestas_autoria' then
    perform public.guardar_autoria_global_previa(v_obra, v_meta->'propuestas_autoria');
  end if;

  v_prev:=null;
  for v_fila in select value from jsonb_array_elements(p_datos->'segmentos') loop
    v_inicio:=(v_fila->>'v_ini')::integer; v_fin:=(v_fila->>'v_fin')::integer;
    if v_fin<v_inicio or (v_prev is not null and v_inicio::bigint<>v_prev::bigint+1) or not exists (
      select 1 from public.jornadas j where j.obra_id=v_obra and v_inicio>=j.v_ini
        and importar.v_fin<=j.v_fin) then
      raise exception using errcode='23514',message='Segmentos discontinuos, invertidos o fuera de jornada';
    end if;
    v_prev:=v_fin; v_total:=v_total+v_fin::bigint-v_inicio+1;
    perform public.comprobar_origen_minimo(v_fila,p_entrada_original,v_desplazamientos);
    perform public.comprobar_destino_minimo(v_fila->'identificacion');
    v_forma:=null; v_arquitectura:=null;
    if v_fila->'identificacion'<>'null'::jsonb then
      select forma_id into v_forma from public.formas_metricas where slug=v_fila#>>'{identificacion,forma_slug}';
      select arquitectura_id into v_arquitectura from public.arquitecturas_forma where forma_id=v_forma
        and slug=v_fila#>>'{identificacion,arquitectura_slug}';
    end if;
    if v_arquitectura is not null and jsonb_array_length(v_fila->'candidatas')>0 then
      raise exception using errcode='23514',message='Una arquitectura identificada no mantiene candidatas';
    end if;
    if (select count(*)<>count(distinct value) from jsonb_array_elements(v_fila->'candidatas')) then
      raise exception using errcode='23514',message='Candidatas repetidas';
    end if;
    for v_candidata in select value from jsonb_array_elements(v_fila->'candidatas') loop
      perform public.comprobar_destino_minimo(v_candidata);
      if v_forma is not null and ((v_candidata->>'forma_slug') is distinct from
        (v_fila#>>'{identificacion,forma_slug}') or v_candidata->>'arquitectura_slug' is null) then
        raise exception using errcode='23514',message='Candidata incompatible con la forma identificada';
      end if;
    end loop;
    for v_detalle in select value from jsonb_array_elements(v_fila->'detalles_fuente') loop
      if v_detalle ? 'rasgo_slug' and (v_forma is null or
        (v_detalle->>'rasgo_slug'='distico_final' and v_fin::bigint-v_inicio+1<2) or not exists (
          select 1 from public.rasgos_metricos r join public.rasgo_valores rv using(rasgo_id)
          join public.arquitectura_rasgos ar using(rasgo_id)
          join public.arquitecturas_forma a using(arquitectura_id)
          where r.slug=v_detalle->>'rasgo_slug' and rv.slug=v_detalle->>'valor_slug'
            and r.activo and rv.activo and a.activo and a.forma_id=v_forma
            and (ar.valor_id is null or ar.valor_id=rv.valor_id)
            and (v_arquitectura is null or a.arquitectura_id=v_arquitectura))) then
        raise exception using errcode='23514',message='Rasgo o valor ajeno a la forma y arquitectura conocidas';
      end if;
      if v_detalle->>'tipo_seccion'='remate' and (
        (v_detalle->>'n_versos')::integer>v_fin::bigint-v_inicio+1 or v_forma is null or not exists (
          select 1 from public.estructuras_secciones s join public.arquitecturas_forma a using(arquitectura_id)
          where a.forma_id=v_forma and a.activo and s.tipo_seccion=v_detalle->>'tipo_seccion'
            and (s.versos_min is null or (v_detalle->>'n_versos')::integer>=s.versos_min)
            and (s.versos_max is null or (v_detalle->>'n_versos')::integer<=s.versos_max)
            and (v_arquitectura is null or a.arquitectura_id=v_arquitectura))) then
        raise exception using errcode='23514',message='Detalle revisado sin contexto de catálogo o fuera del pasaje';
      end if;
    end loop;
    for v_desviacion in select value from jsonb_array_elements(v_fila->'desviaciones') loop
      if (v_desviacion->>'v_ini')::integer<v_inicio or (v_desviacion->>'v_fin')::integer>v_fin
        or (v_desviacion->>'v_fin')::integer<(v_desviacion->>'v_ini')::integer
        or not (v_fila#>'{origen,notas_ref}' ? (v_desviacion->>'nota_ref'))
        or not exists (select 1 from jsonb_array_elements(p_entrada_original->'notas') n
          where n->>'id'=v_desviacion->>'nota_ref'
            and n->>'texto_literal'=v_desviacion->>'texto_fuente')
        or (v_desviacion->>'dimension'='metro' and v_desviacion->>'relacion_norma' in ('sobra','falta'))
        or (v_desviacion->>'dimension'='estructura' and v_desviacion->>'relacion_norma' in ('menor_que_norma','mayor_que_norma'))
        or (v_desviacion->>'metro_observado_slug' is not null and not exists (
          select 1 from public.metros where slug=v_desviacion->>'metro_observado_slug' and activo)) then
        raise exception using errcode='23514',message='Desviación fuera del pasaje o sin referencia válida';
      end if;
    end loop;
    v_secuencia:=gen_random_uuid();
    insert into public.secuencias_metricas(secuencia_id,obra_id,v_ini,v_fin,n_versos)
      values(v_secuencia,v_obra,v_inicio,v_fin,v_fin-v_inicio+1);
    insert into public.metrica_minima_secuencias(secuencia_id,importacion_id,segmento_ref,forma_id,
      arquitectura_id,segmentacion,datos_minimos)
    values(v_secuencia,v_importacion,v_fila->>'ref',v_forma,v_arquitectura,v_fila->>'segmentacion',
      v_fila - array['ref','v_ini','v_fin','identificacion','segmentacion']);
  end loop;
  update public.obras_editoriales set total_versos=v_total::integer where obra_id=v_obra;
  return jsonb_build_object('obra_id',v_obra,'importacion_id',v_importacion,'repetida',false);
end;
$function$;

create or replace function public.destino_importacion_metrica(p_obra uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.auth_puede_importar_metrica() then
    raise exception 'No puedes importar' using errcode = '42501';
  end if;
  return (
    select jsonb_build_object('obra_id', o.obra_id, 'titulo', o.titulo)
    from public.obras_editoriales o
    where o.obra_id = p_obra and o.tipo_ficha = 'sin_ficha'
      and not exists (
        select 1 from public.vocabularios v
        where v.termino_id = o.genero_id and v.categoria = 'genero' and v.termino = 'pieza_breve_inicial'
      )
  );
end;
$$;

commit;
