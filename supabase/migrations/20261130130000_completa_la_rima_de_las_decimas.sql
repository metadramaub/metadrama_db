-- Las décimas de otras medidas copiaron la notación de la espinela, pero
-- quedaron sin las posiciones con las que se dibuja y se consulta el esquema.
begin;

do $decima$
declare
	v_forma uuid;
	v_variante record;
	v_esquema uuid;
	v_notacion text;
	v_letras text;
	v_ficha jsonb;
begin
	select forma_id into strict v_forma from public.formas_metricas where slug = 'decima' and activo;

	for v_variante in
		select * from (values
			('endecasilabica', 'ABBA:ACCDDC'),
			('heptasilabica', 'abba:accddc'),
			('hexasilabica', 'abba:accddc'),
			('pentasilabica', 'abba:accddc')
		) as variante(slug, notacion)
	loop
		select r.esquema_rima_id into strict v_esquema
		from public.arquitecturas_forma a join public.esquemas_rima r using (arquitectura_id)
		where a.forma_id = v_forma and a.slug = v_variante.slug and a.activo
			and a.unidad_versos_min = 10 and a.unidad_versos_max = 10
			and r.tipo_secuencia = 'secuencia' and r.seccion_id is null
			and lower(r.notacion) = 'abba:accddc';

		v_notacion := v_variante.notacion;
		v_letras := replace(v_notacion, ':', '');
		update public.esquemas_rima set notacion = v_notacion
		where esquema_rima_id = v_esquema and notacion is distinct from v_notacion;

		insert into public.esquema_rima_posiciones
			(esquema_rima_id, bloque, posicion, ubicacion, clase_rima, suelto)
		select v_esquema, 1, n, 'final', substr(v_letras, n, 1), false
		from generate_series(1, 10) n
		on conflict (esquema_rima_id, bloque, posicion, ubicacion) do nothing;

		if (select string_agg(clase_rima, '' order by posicion) from public.esquema_rima_posiciones
			where esquema_rima_id = v_esquema and bloque = 1 and ubicacion = 'final' and not suelto)
			is distinct from v_letras then
			raise exception 'La rima de la décima % no coincide con la notación.', v_variante.slug;
		end if;
	end loop;

	update public.arquitecturas_forma
	set descripcion = 'El bloque de cuatro versos suele presentar rimas abrazadas o cruzadas, como la [redondilla](/recursos/catalogo-metrico/redondilla). Le sigue un bloque de seis de rima variable. Ambos pueden compartir consonancias. En Gil Vicente se documentan quebrados en el sexto y el noveno verso.'
	where forma_id = v_forma and slug = 'antigua_4_6';

	update public.arquitecturas_forma
	set descripcion = 'La estrofa comienza con un bloque de seis versos. El de cuatro puede adoptar la rima de la [redondilla](/recursos/catalogo-metrico/redondilla). En el cierre de *Los siete gozos de amor*, de Juan Rodríguez del Padrón, son quebrados el tercero y el sexto verso. En Fernando de la Torre, el segundo y el quinto.'
	where forma_id = v_forma and slug = 'antigua_6_4';

	v_ficha := public.get_forma_metrica_publica_jerarquica('decima');
	if (select count(*) from jsonb_array_elements(v_ficha->'arquitecturas') a
		where a->>'slug' in ('endecasilabica', 'heptasilabica', 'hexasilabica', 'pentasilabica')
		and exists (
			select from jsonb_array_elements(v_ficha->'esquemasRima') e
			where e->>'arquitectura_id' = a->>'arquitectura_id' and
				(select count(*) from jsonb_array_elements(v_ficha->'posicionesRimaCompletas') p
				where p->>'esquema_rima_id' = e->>'esquema_rima_id') = 10
		)) <> 4 then
		raise exception 'Faltan posiciones de rima en la ficha de las décimas de otras medidas.';
	end if;
end;
$decima$;

commit;
