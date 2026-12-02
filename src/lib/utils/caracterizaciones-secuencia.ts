export interface CaracterizacionesObligatorias {
	inaugura_espacio: boolean | null;
	versos_partidos: boolean | null;
	generos_intervinientes: readonly string[] | null;
	intervencion_figuras_donaire: string | null;
	intervencion_personajes_sobrenaturales: string | null;
	evento_sobrenatural: boolean | null;
}

/** Revisión e indicadores distinguen las respuestas negativas de los campos pendientes. */
export function caracterizacionesPendientes(datos: Partial<CaracterizacionesObligatorias>) {
	return {
		inaugura_espacio: datos.inaugura_espacio == null,
		versos_partidos: datos.versos_partidos == null,
		generos_intervinientes: !datos.generos_intervinientes?.length,
		intervencion_figuras_donaire: !datos.intervencion_figuras_donaire,
		intervencion_personajes_sobrenaturales: !datos.intervencion_personajes_sobrenaturales,
		evento_sobrenatural: datos.evento_sobrenatural == null
	};
}
