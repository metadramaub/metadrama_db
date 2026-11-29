begin;

do $decima_antigua$
declare
	v_forma uuid;
	v_consonante uuid;
	v_caparros uuid;
	v_navarro uuid;
	v_octo uuid;
	v_tetra uuid;
	v_penta uuid;
	v_quebrado uuid;
	v_densidad uuid;
	v_rima_total uuid;
	v_variante record;
	v_arquitectura uuid;
	v_medida uuid;
	v_patron text;
	v_notacion text;
	v_fuente record;
	v_ficha jsonb;
begin
	select forma_id into strict v_forma from public.formas_metricas where slug = 'decima' and activo;
	select termino_id into strict v_consonante from public.vocabularios
	where categoria = 'tipo_rima' and termino = 'consonante' and activo;
	select fuente_id into strict v_caparros from public.fuentes_metricas
	where autoria = 'José Domínguez Caparrós' and titulo = 'Métrica española' and anio = 2014;
	select fuente_id into strict v_navarro from public.fuentes_metricas
	where autoria = 'Tomás Navarro Tomás' and titulo = 'Métrica española' and anio = 1972;
	select metro_id into strict v_octo from public.metros where slug = 'octosilabo' and activo;
	select metro_id into strict v_tetra from public.metros where slug = 'tetrasilabo' and activo;
	select metro_id into strict v_penta from public.metros where slug = 'pentasilabo' and activo;
	select rasgo_id into strict v_quebrado from public.rasgos_metricos where slug = 'pie_quebrado' and activo;
	select r.rasgo_id, v.valor_id into strict v_densidad, v_rima_total
	from public.rasgos_metricos r join public.rasgo_valores v using (rasgo_id)
	where r.slug = 'densidad_de_rima' and r.activo and v.slug = 'total';

	update public.formas_metricas
	set definicion = 'Estrofa de rima consonante y, por lo común, diez versos. La antigua agrupa los versos en cuatro y seis o en seis y cuatro, con base octosilábica y posibilidad de quebrados. La espinela enlaza dos redondillas abrazadas mediante dos versos y presenta una pausa de sentido tras el cuarto. La aumentada prolonga el miembro final de la espinela.'
	where forma_id = v_forma;

	for v_variante in
		select * from (values
			('antigua_4_6', 'Antigua (4 + 6)', 4, 6, 7,
				'La estrofa comienza con un bloque de cuatro versos, normalmente de rimas abrazadas o cruzadas. Le sigue un bloque de seis de rima variable. Ambos pueden compartir consonancias. En Gil Vicente se documentan quebrados en el sexto y el noveno verso.',
				array['abbaccddcc', 'abbaccddcd', 'abbacddcdd', 'abbaacccaa', 'ababbaabbb', 'abbacdecde']),
			('antigua_6_4', 'Antigua (6 + 4)', 6, 4, 8,
				'La estrofa comienza con un bloque de seis versos y cierra con otro de cuatro. En la finida de Rodríguez del Padrón los quebrados caen en el tercero y el sexto. En Fernando de la Torre ocupan el segundo y el quinto.',
				array['abcabcdeed', 'aabaabcdcd', 'aabaabbccb'])
		) as variante(slug, nombre, primero, segundo, orden, descripcion, patrones)
	loop
		insert into public.arquitecturas_forma
			(forma_id, slug, nombre, descripcion, principal, demarcable, modalidad, tipo_rima_id,
				activo, orden, unidad_versos_min, unidad_versos_max)
		values (v_forma, v_variante.slug, v_variante.nombre, v_variante.descripcion, false, true,
			'admitida', v_consonante, true, v_variante.orden, 10, 10)
		on conflict (forma_id, slug) do nothing;

		select arquitectura_id into strict v_arquitectura from public.arquitecturas_forma
		where forma_id = v_forma and slug = v_variante.slug and activo
			and tipo_rima_id = v_consonante and unidad_versos_min = 10 and unidad_versos_max = 10;

		-- El esquema de la unidad puede enlazar los bloques. Las referencias a una redondilla
		-- o a una sextilla describen realizaciones concretas de estos bloques.
		insert into public.estructuras_secciones
			(arquitectura_id, tipo_seccion, slug, nombre, orden, repeticiones_min, repeticiones_max,
				versos_min, versos_max, primera_realizacion_define_patron)
		select v_arquitectura, 'bloque', s.slug, s.nombre, s.orden, 1, 1, s.versos, s.versos, false
		from (values
			('primer_bloque', 'Primer bloque', 1, v_variante.primero),
			('segundo_bloque', 'Segundo bloque', 2, v_variante.segundo)
		) s(slug, nombre, orden, versos)
		where not exists (select from public.estructuras_secciones e
			where e.arquitectura_id = v_arquitectura and e.slug = s.slug);

		insert into public.esquemas_metricos (arquitectura_id, slug, tipo_secuencia, medida_uniforme)
		values (v_arquitectura, '8-repetido', 'ciclo', false)
		on conflict (arquitectura_id, slug) do nothing;
		select esquema_metrico_id into strict v_medida from public.esquemas_metricos
		where arquitectura_id = v_arquitectura and slug = '8-repetido' and tipo_secuencia = 'ciclo';

		insert into public.esquema_metrico_posiciones (esquema_metrico_id, posicion, metro_id)
		values (v_medida, 1, v_octo)
		on conflict (esquema_metrico_id, posicion, alternativa) do nothing;
		insert into public.esquema_metrico_opciones (esquema_metrico_id, metro_id, rol, orden)
		values (v_medida, v_octo, 'dominante', 1), (v_medida, v_tetra, 'quebrado', 2),
			(v_medida, v_penta, 'quebrado', 3)
		on conflict (esquema_metrico_id, metro_id) do nothing;

		insert into public.arquitectura_rasgos (arquitectura_id, rasgo_id, valor_id, modalidad, nota)
		select v_arquitectura, r.rasgo, r.valor, r.modalidad, r.nota
		from (values
			(v_quebrado, null::uuid, 'admitida', 'La estrofa admite versos quebrados, cuya posición y medida pueden variar.'),
			(v_densidad, v_rima_total, 'definitoria', null)
		) r(rasgo, valor, modalidad, nota)
		where not exists (select from public.arquitectura_rasgos ar
			where ar.arquitectura_id = v_arquitectura and ar.rasgo_id = r.rasgo);

		insert into public.esquemas_rima
			(arquitectura_id, slug, nombre, modalidad, tipo_rima_id, tipo_secuencia)
		values (v_arquitectura, 'distribucion-variable', 'Distribución variable', 'definitoria',
			v_consonante, 'abierta')
		on conflict (arquitectura_id, slug) do nothing;

		foreach v_patron in array v_variante.patrones loop
			v_notacion := left(v_patron, v_variante.primero) || '|' || right(v_patron, v_variante.segundo);
			insert into public.esquemas_rima
				(arquitectura_id, slug, nombre, notacion, modalidad, tipo_rima_id, tipo_secuencia)
			values (v_arquitectura, v_patron, null, v_notacion, 'admitida', v_consonante, 'secuencia')
			on conflict (arquitectura_id, slug) do update set nombre = excluded.nombre;
			insert into public.esquema_rima_posiciones
				(esquema_rima_id, bloque, posicion, ubicacion, clase_rima, suelto)
			select r.esquema_rima_id, 1, p, 'final', substr(v_patron, p, 1), false
			from public.esquemas_rima r cross join generate_series(1, 10) p
			where r.arquitectura_id = v_arquitectura and r.slug = v_patron
			on conflict (esquema_rima_id, bloque, posicion, ubicacion) do nothing;
		end loop;

		insert into public.grupos_eleccion_metrica
			(arquitectura_id, slug, dimension, alcance, tipo_control, selecciones_min, selecciones_max,
				permite_aplicar_global, activo, orden, ayuda_editor)
		values
			(v_arquitectura, 'esquema_rima', 'rima', 'unidad', 'opciones_y_esquema', 1, 1,
				true, true, 1, 'Elige la rima de los diez versos. Una letra repetida enlaza los versos que riman, aunque estén en bloques distintos.'),
			(v_arquitectura, 'posiciones_pie_quebrado', 'metro', 'unidad', 'opciones', 0, 9,
				true, true, 2, 'Marca los versos quebrados y elige su medida.')
		on conflict (arquitectura_id, slug) do nothing;

		if (select array_agg(s.versos_min order by s.orden) from public.estructuras_secciones s
			where s.arquitectura_id = v_arquitectura and s.versos_min = s.versos_max)
			is distinct from array[v_variante.primero, v_variante.segundo] then
			raise exception 'La división de % no coincide con su arquitectura.', v_variante.nombre;
		end if;

		if (select array_agg(r.slug order by r.slug)
			from public.opciones_eleccion_metrica o join public.esquemas_rima r using (esquema_rima_id)
			join public.grupos_eleccion_metrica g using (grupo_eleccion_id)
			where g.arquitectura_id = v_arquitectura and g.slug = 'esquema_rima' and o.activo)
			is distinct from (select array_agg(p order by p) from unnest(v_variante.patrones) p) then
			raise exception 'El editor no ofrece los esquemas previstos de %.', v_variante.nombre;
		end if;

		if (select count(*) from public.opciones_eleccion_metrica o
			join public.grupos_eleccion_metrica g using (grupo_eleccion_id)
			where g.arquitectura_id = v_arquitectura and g.slug = 'posiciones_pie_quebrado' and o.activo
				and o.posicion_unidad between 1 and 10 and o.metro_id in (v_tetra, v_penta)) <> 20 then
			raise exception 'El editor no ofrece las dos medidas de quebrado por verso en %.', v_variante.nombre;
		end if;
	end loop;

	for v_fuente in
		select * from (values
			(v_caparros, '§ 10.2.9, pp. 204–205', 'Distingue la décima antigua de la copla real y la espinela. La antigua admite los órdenes de cuatro y seis o de seis y cuatro versos, y permite quebrados tetrasílabos. La rima es consonante, con dos a cinco clases. El grupo de cuatro suele llevar rimas abrazadas o cruzadas y admite realizaciones con rimas comunes a los dos grupos.'),
			(v_navarro, '§§ 66 y 68', 'Describe la disposición de cuatro y seis versos entre los antecedentes de la copla real. Documenta rimas abrazadas y cruzadas en los cuatro primeros versos y una segunda parte de rima variable. Da ejemplos de pie quebrado en ambos órdenes. En las de cuatro y seis, el grupo de seis suele dividirse en dos tercetos con un quebrado en cada uno; en las de seis y cuatro, sus ejemplos llevan los quebrados en el primer grupo.'))
		as fuente(id, localizador, resumen)
	loop
		insert into public.afirmaciones_fuentes_metricas (fuente_id, forma_id, localizador, resumen, confianza)
		select v_fuente.id, v_forma, v_fuente.localizador, v_fuente.resumen, 'alta'
		where not exists (select from public.afirmaciones_fuentes_metricas a
			where a.fuente_id = v_fuente.id and a.forma_id = v_forma and a.localizador = v_fuente.localizador);
	end loop;

	v_ficha := public.get_forma_metrica_publica_jerarquica('decima');
	if (select count(*) from jsonb_array_elements(v_ficha->'esquemasRima') e
		where e->>'notacion' in ('abba|ccddcc', 'aabaab|bccb')) <> 2 then
		raise exception 'La ficha de la décima no muestra los esquemas de ambas arquitecturas antiguas.';
	end if;
	if (select array_agg(p.posicion order by p.posicion)
		from public.esquema_rima_posiciones p join public.esquemas_rima r using (esquema_rima_id)
		join public.arquitecturas_forma a using (arquitectura_id)
		where a.forma_id = v_forma and a.slug = 'antigua_6_4' and r.slug = 'aabaabbccb'
			and p.bloque = 1 and p.clase_rima = 'b') is distinct from array[3, 6, 7, 10] then
		raise exception 'La consonancia compartida debe enlazar ambos bloques de la décima.';
	end if;
end;
$decima_antigua$;

commit;
