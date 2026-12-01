export type TramoFragmentario = {
	v_ini: number;
	v_fin: number;
	dimension: string;
	relacion_norma?: string;
	posiciones_del_patron?: number[] | null;
};

export function esExtensionExcepcional(tramo: TramoFragmentario): boolean {
	return tramo.dimension === 'estructura' && tramo.relacion_norma === 'extension_excepcional';
}

export function longitudFija(min: number | null | undefined, max: number | null | undefined): number | null {
	return typeof min === 'number' && Number.isInteger(min) && min > 1 && min === max ? min : null;
}

export function rimaDelPatron(notacion: string | null | undefined): string | null {
	const rima = notacion?.replace(/[\s:|]/gu, '').replace(/[–—]/gu, '-');
	return rima && /^[A-Za-z-]+$/u.test(rima) ? rima : null;
}

/** Aplica el patrón declarado a los versos conservados, manteniendo las posiciones sin resolver. */
export function proyectarPatronDelFragmento(
	tramo: Pick<TramoFragmentario, 'v_ini' | 'v_fin' | 'posiciones_del_patron'>,
	medidas: readonly (number | null)[] | null | undefined,
	rima: string | null
) {
	const posiciones = tramo.posiciones_del_patron;
	if (!posiciones?.length || posiciones.length !== tramo.v_fin - tramo.v_ini + 1) return null;
	return posiciones.map((posicion) => ({
		silabas: medidas?.[posicion - 1] ?? null,
		signo: rima?.[posicion - 1] ?? null
	}));
}

export function errorDePosicionesDelPatron(
	tramos: readonly TramoFragmentario[],
	longitud?: number | null
): string | null {
	const seleccionados = tramos.filter((tramo) => tramo.posiciones_del_patron != null)
		.sort((a, b) => a.v_ini - b.v_ini);
	for (const [i, tramo] of seleccionados.entries()) {
		const posiciones = tramo.posiciones_del_patron!;
		const versos = tramo.v_fin - tramo.v_ini + 1;
		if (!esExtensionExcepcional(tramo) || longitud === null || (longitud !== undefined && versos >= longitud)) {
			return 'Elige posiciones del patrón para un fragmento de una forma de extensión fija.';
		}
		if (posiciones.length !== versos || versos < 1) {
			return `Elige una posición del patrón por cada verso de los vv. ${tramo.v_ini}–${tramo.v_fin}.`;
		}
		if (posiciones.some((posicion, j) => !Number.isInteger(posicion) || posicion < 1 ||
			(longitud !== undefined && posicion > longitud) || (j > 0 && posicion <= posiciones[j - 1]))) {
			return 'Las posiciones deben quedar dentro del patrón, en su orden y sin repetirse.';
		}
		if (i > 0 && seleccionados[i - 1].v_fin >= tramo.v_ini) {
			return 'Cada verso puede corresponder a una sola posición del patrón.';
		}
	}
	return null;
}
