/** Complementos aprobados fuera del Excel: nunca se escriben sobre el documento del editor. */
export function incorporarRespuestasAdicionales(respuestas, adicionales) {
	for (const fila of adicionales) {
		if (!fila.clave || !fila.respuesta || !fila.origen || !fila.motivo) {
			throw new Error('La respuesta adicional necesita clave, respuesta, origen y motivo.');
		}
		if (respuestas.has(fila.clave)) {
			throw new Error(`La respuesta adicional ${fila.clave} sobrescribiría una fila ya recibida.`);
		}
		respuestas.set(fila.clave, { ...fila });
	}
}

/** Prepara una copia para el plan; conserva el Excel y la obra originales para el rastro y las guardas. */
export function prepararResoluciones(obra, respuestas, resoluciones, catalogo) {
	const preparada = structuredClone(obra);
	const efectivas = new Map([...respuestas].map(([k, v]) => [k, { ...v }]));
	for (const cambio of resoluciones?.respuestas_revisadas ?? []) {
		const original = respuestas.get(cambio.clave);
		if (
			!cambio.motivo ||
			!original ||
			Object.entries(cambio.esperado).some(([k, v]) => original[k] !== v)
		) {
			throw new Error(`Ha cambiado la respuesta revisada ${cambio.clave}.`);
		}
		efectivas.set(cambio.clave, { ...original, ...cambio.usar });
	}
	for (const [id, cambio] of Object.entries(resoluciones?.secuencias ?? {})) {
		const s = preparada.secuencias.find((s) => s.secuencia_id === id);
		if (!s) continue; // Una pasada posterior omite lo que ya está migrado.
		if (Object.entries(cambio.origen).some(([k, v]) => s[k] !== v)) {
			throw new Error(`Ha cambiado la secuencia revisada ${id}.`);
		}
		if (cambio.arquitectura_id) {
			const arquitectura = catalogo.get(cambio.arquitectura_id);
			if (!arquitectura)
				throw new Error('La arquitectura revisada ya no está activa.');
			s.forma_propuesta_id = arquitectura.forma_id;
			s.forma_propuesta = arquitectura.forma_nombre;
			s.arquitectura_propuesta_id = cambio.arquitectura_id;
			s.arquitectura_propuesta = arquitectura.arquitectura_nombre;
		}
		const grupos = Object.keys(cambio.elecciones ?? {});
		s.respuestas = s.respuestas.filter((r) => !grupos.includes(r.grupo_eleccion_id));
		for (const [grupo, eleccion] of Object.entries(cambio.elecciones ?? {})) {
			efectivas.set(`R|${id}|${grupo}`, {
				clave: `R|${id}|${grupo}`,
				...(typeof eleccion === 'string' ? { respuesta: eleccion } : eleccion),
				origen: 'resolucion_aprobada',
				motivo: cambio.motivo
			});
		}
	}
	return { obra: preparada, respuestas: efectivas };
}
