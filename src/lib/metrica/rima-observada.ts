import { esExtensionExcepcional, rimaDelPatron, type TramoFragmentario } from './fragmentos';
import { separarRegimen } from './esquema-rima-escrito';
import { continuaElPatron, detalleDeVersosAdicionales, metricAdditionCoordinates, structuralAdditionRanges, unidadesParaRimaAdicional,
	type MetricVerseRange, type VersoAdicional, type TratamientoExtension } from './structural-additions';

export type TramoDeRimaObservada = TramoFragmentario & {
	tratamiento_extension?: TratamientoExtension | null;
	notacion_rima_observada?: string | null;
	esquema_rima_observado?: { notacion?: string | null } | null;
	notacion_rima_del_tramo?: string | null;
	forma_del_tramo?: { esquema?: string | null } | null;
	versos_adicionales?: readonly VersoAdicional[] | null;
};

/** Las letras conservan la identidad que tienen en el esquema aplicable al verso. */
export function limpiarRimaObservada(texto: string): string {
	return texto.replace(/[–—]/gu, '-').replace(/\s/gu, '');
}

export function errorDeRimaObservada(
	desviaciones: readonly TramoDeRimaObservada[]
): string | null {
	const tramos = desviaciones
		.filter((d) => Boolean(d.notacion_rima_observada?.trim()))
		.sort((a, b) => a.v_ini - b.v_ini);
	for (const [i, tramo] of tramos.entries()) {
		const notacion = limpiarRimaObservada(tramo.notacion_rima_observada!);
		if (tramo.dimension !== 'rima' || !/^[A-Za-z-]+$/u.test(notacion)) {
			return 'Escribe una letra por verso rimado y un guion por verso suelto.';
		}
		if (notacion.length !== tramo.v_fin - tramo.v_ini + 1) {
			return `La rima observada de los vv. ${tramo.v_ini}–${tramo.v_fin} debe tener una posición por verso.`;
		}
		if (i && tramos[i - 1].v_fin >= tramo.v_ini) {
			return 'Las desviaciones con un esquema de rima observado deben abarcar versos distintos.';
		}
	}
	return null;
}

export type PosicionDeRimaObservada = {
	verso: number;
	/** Un guion es un verso suelto. Nulo es una posición cuya rima no se conoce. */
	signo: string | null;
	desviacion: boolean;
	/** Los esquemas locales tienen sus propias clases de rima. */
	ambitoLocal: number | null;
	unidadDeRima: number | null;
	adicional: boolean;
};

function notacionPosicional(texto: string | null | undefined, tramo: Pick<TramoFragmentario, 'v_ini' | 'v_fin'>): string | null {
	const notacion = rimaDelPatron(separarRegimen(texto ?? '').notacion);
	return notacion?.length === tramo.v_fin - tramo.v_ini + 1 ? notacion : null;
}

/** Resuelve el tramo y su contexto sobre la misma serie de rima que consulta el análisis. */
export function resolverRimaObservada(
	inicio: number,
	fin: number,
	patronBase: string | null | undefined,
	desviaciones: readonly TramoDeRimaObservada[],
	unidades: readonly (MetricVerseRange & { notacion?: string | null })[] = []
) {
	const adiciones = structuralAdditionRanges(inicio, fin, desviaciones);
	const coordenadas = metricAdditionCoordinates(adiciones);
	const base = limpiarRimaObservada(patronBase ?? '');
	const ciclo = /^\[([A-Za-z-]+)\](?:…|\.\.\.)$/u.exec(base)?.[1];
	const patronFijo = rimaDelPatron(base);
	const serie = patronFijo?.length === coordenadas.toNorm(fin) - inicio + 1 ? patronFijo : null;
	const fragmentos = desviaciones.filter((d) => esExtensionExcepcional(d) && !continuaElPatron(d))
		.map((d) => ({
			...d,
			rimaLocal: notacionPosicional(d.forma_del_tramo?.esquema ?? d.notacion_rima_del_tramo, d)
		}));
	const rimaExplicita = desviaciones.flatMap((d) => {
		const notacion = d.notacion_rima_observada?.trim()
			? limpiarRimaObservada(d.notacion_rima_observada)
			: notacionPosicional(d.esquema_rima_observado?.notacion, d);
		return d.dimension === 'rima' && notacion && d.v_ini >= inicio && d.v_fin <= fin &&
			/^[A-Za-z-]+$/u.test(notacion) && notacion.length === d.v_fin - d.v_ini + 1
			? [{ v_ini: d.v_ini, v_fin: d.v_fin, notacion }]
			: [];
	}).sort((a, b) => a.v_ini - b.v_ini);
	const detalleAdicional = new Map(detalleDeVersosAdicionales(desviaciones).map((verso) => [verso.verso, verso]));
	const tramos = [...rimaExplicita, ...[...detalleAdicional.values()].flatMap((verso) =>
		verso.rima == null || rimaExplicita.some((tramo) => tramo.v_ini <= verso.verso && tramo.v_fin >= verso.verso)
			? [] : [{ v_ini: verso.verso, v_fin: verso.verso, notacion: verso.rima }]
	)].sort((a, b) => a.v_ini - b.v_ini);

	return {
		tramos,
		posicion(verso: number): PosicionDeRimaObservada {
			const tramo = tramos.find((t) => verso >= t.v_ini && verso <= t.v_fin);
			const fragmentosDelVerso = fragmentos.filter((d) => verso >= d.v_ini && verso <= d.v_fin);
			const fragmento = fragmentosDelVerso.find((d) => d.posiciones_del_patron) ?? fragmentosDelVerso[0];
			const detalle = detalleAdicional.get(verso);
			const unidad = unidades.find((u) => u.v_ini <= verso && verso <= u.v_fin);
			const candidata = detalle && !unidad ? unidadesParaRimaAdicional(verso, unidades) : [];
			const esAdicional = adiciones.some((d) => d.v_ini <= verso && verso <= d.v_fin);
			const posicionEnPatron = fragmento?.posiciones_del_patron?.[verso - fragmento.v_ini];
			const indice = coordenadas.toNorm(verso) - inicio;
			const rimaLocal = fragmento?.rimaLocal?.[verso - fragmento.v_ini];
			const integrada = fragmento?.tratamiento_extension === 'otra_forma' || Boolean(fragmento?.forma_del_tramo);
			const rimaDeUnidad = unidad && (detalleAdicional.size > 0
				? rimaDelPatron(unidad.notacion) ?? patronFijo
				: null);
			const indiceDeUnidad = unidad
				? indice - (coordenadas.toNorm(unidad.v_ini - 1) + 1 - inicio) : -1;
			const signoDeUnidad = unidad && rimaDeUnidad?.length ===
				coordenadas.toNorm(unidad.v_fin) - coordenadas.toNorm(unidad.v_ini - 1)
				? rimaDeUnidad[indiceDeUnidad] : undefined;
			const signoBase = verso < inicio || verso > fin || esAdicional
				? null
				: rimaLocal ?? (integrada ? null : ciclo?.[indice % ciclo.length] ?? (fragmento
					? (posicionEnPatron ? patronFijo?.[posicionEnPatron - 1] : null)
					: signoDeUnidad ?? serie?.[indice])) ?? null;
			return {
				verso,
				signo: detalle?.rima ?? tramo?.notacion[verso - tramo.v_ini] ?? signoBase,
				desviacion: Boolean(tramo),
				ambitoLocal: fragmento && (integrada || fragmento.rimaLocal) ? fragmento.v_ini : null,
				unidadDeRima: detalle?.unidad_rima ?? unidad?.v_ini ?? (candidata.length === 1 ? candidata[0].v_ini : null),
				adicional: detalle !== undefined
			};
		}
	};
}

export function rimaAplicadaAlTramo(
	rima: ReturnType<typeof resolverRimaObservada>,
	tramo: Pick<TramoFragmentario, 'v_ini' | 'v_fin'>
): string | null {
	if (!rima.tramos.some((observado) => observado.v_ini <= tramo.v_fin && observado.v_fin >= tramo.v_ini)) return null;
	return Array.from({ length: tramo.v_fin - tramo.v_ini + 1 },
		(_, i) => rima.posicion(tramo.v_ini + i).signo ?? '?').join('');
}

export type ResumenDeRimaObservada = {
	/** Cada par se identifica por su segundo verso. */
	paresConsecutivos: number[];
	/** Nulo si el último verso queda fuera de lo observado. */
	ultimoVersoRimado: boolean | null;
};

export function resumirRimaObservada(
	rima: ReturnType<typeof resolverRimaObservada>,
	fin: number
): ResumenDeRimaObservada | null {
	if (!rima.tramos.length) return null;
	const pares = new Set<number>();
	for (const tramo of rima.tramos) {
		for (let verso = tramo.v_ini; verso <= Math.min(fin, tramo.v_fin + 1); verso++) {
			const actual = rima.posicion(verso);
			const anterior = rima.posicion(verso - 1);
			if (actual.ambitoLocal === anterior.ambitoLocal &&
				(!(actual.adicional || anterior.adicional) || actual.unidadDeRima === anterior.unidadDeRima) &&
				actual.signo && actual.signo !== '-' && anterior.signo?.toLowerCase() === actual.signo.toLowerCase()) {
				pares.add(verso);
			}
		}
	}
	const ultimo = rima.posicion(fin);
	return {
		paresConsecutivos: [...pares],
		ultimoVersoRimado: ultimo.desviacion && ultimo.signo !== null ? ultimo.signo !== '-' : null
	};
}
