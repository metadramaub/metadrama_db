export const TRATAMIENTOS_EXTENSION = ['misma_forma', 'fragmento_patron', 'otra_forma', 'continuar_patron'] as const;
export type TratamientoExtension = (typeof TRATAMIENTOS_EXTENSION)[number];

export type MetricDeviationRange = {
	v_ini: number;
	v_fin: number;
	dimension: string;
	relacion_norma?: string;
	tratamiento_extension?: TratamientoExtension | null;
};

export type MetricVerseRange = { v_ini: number; v_fin: number };

export type VersoAdicional = {
	verso: number;
	silabas: number | null;
	rima: string | null;
	/** Primer verso de la unidad cuya clase de rima se usa. */
	unidad_rima: number | null;
};

export type TramoConVersosAdicionales = MetricDeviationRange & {
	versos_adicionales?: readonly VersoAdicional[] | null;
};

export function detalleDeVersosAdicionales(tramos: readonly TramoConVersosAdicionales[]): VersoAdicional[] {
	return tramos.filter(continuaElPatron).flatMap((tramo) => tramo.versos_adicionales ?? []);
}

export function errorDeVersosAdicionales(
	tramos: readonly TramoConVersosAdicionales[],
	inicio: number,
	fin: number,
	unidades: readonly MetricVerseRange[]
): string | null {
	const vistos = new Set<number>();
	for (const tramo of tramos) {
		for (const verso of tramo.versos_adicionales ?? []) {
			if (!continuaElPatron(tramo) || verso.verso < tramo.v_ini || verso.verso > tramo.v_fin) {
				return 'La medida y la rima del verso adicional deben quedar dentro de su tramo.';
			}
			if (vistos.has(verso.verso)) return 'Indica la medida y la rima de cada verso adicional una sola vez.';
			vistos.add(verso.verso);
			const candidatas = unidadesParaRimaAdicional(verso.verso, unidades);
			const rimado = Boolean(verso.rima && verso.rima !== '-');
			if (verso.unidad_rima !== null
				? !rimado || !candidatas.some((unidad) => unidad.v_ini === verso.unidad_rima)
				: rimado && candidatas.length > 1) {
				return 'Revisa la estrofa a la que pertenece la rima del verso adicional.';
			}
			if (verso.verso < inicio || verso.verso > fin) return 'El verso adicional debe quedar dentro de la secuencia.';
		}
	}
	return null;
}

export function leerVersosAdicionales(datos: unknown): VersoAdicional[] | null {
	return Array.isArray(datos) ? datos.map((verso) => ({ ...verso }) as VersoAdicional) : null;
}

export function unidadesParaRimaAdicional(verso: number, unidades: readonly MetricVerseRange[]): MetricVerseRange[] {
	const interior = unidades.find((unidad) => unidad.v_ini <= verso && verso <= unidad.v_fin);
	if (interior) return [interior];
	const anterior = unidades.reduce<MetricVerseRange | undefined>((candidata, unidad) =>
		unidad.v_fin < verso && (!candidata || unidad.v_fin > candidata.v_fin) ? unidad : candidata, undefined);
	const siguiente = unidades.reduce<MetricVerseRange | undefined>((candidata, unidad) =>
		unidad.v_ini > verso && (!candidata || unidad.v_ini < candidata.v_ini) ? unidad : candidata, undefined);
	return [anterior, siguiente].filter((unidad) => unidad !== undefined);
}

export function leerMedidaYRima(silabas: number | null, rima: string | null): string {
	return `${silabas ?? '?'}${rima === '-' ? '–' : rima ?? '?'}`;
}

export function continuaElPatron(tramo: Pick<MetricDeviationRange, 'dimension' | 'relacion_norma' | 'tratamiento_extension'>): boolean {
	return tramo.dimension === 'estructura' && (tramo.relacion_norma === 'sobra' ||
		(tramo.relacion_norma === 'extension_excepcional' && tramo.tratamiento_extension === 'continuar_patron'));
}

/** Unión de las adiciones válidas: una misma posición nunca se descuenta dos veces. */
export function structuralAdditionRanges(
	start: number,
	end: number,
	deviations: readonly MetricDeviationRange[] = []
): MetricVerseRange[] {
	return structuralRanges(start, end, deviations.filter(continuaElPatron));
}

/** Versos de la edición que no forman parte del reparto en unidades completas. */
export function rangesOutsideCompleteUnits(
	start: number, end: number, deviations: readonly MetricDeviationRange[]
): MetricVerseRange[] {
	return structuralRanges(start, end, deviations.filter(
		(d) => d.relacion_norma === 'extension_excepcional' || continuaElPatron(d)
	));
}

export function exceptionalLengthRanges(
	start: number, end: number, deviations: readonly MetricDeviationRange[]
): MetricVerseRange[] {
	return structuralRanges(start, end, deviations.filter(
		(d) => d.relacion_norma === 'extension_excepcional' && !continuaElPatron(d)
	));
}

function structuralRanges(
	start: number, end: number, deviations: readonly MetricDeviationRange[]
): MetricVerseRange[] {
	const ranges = deviations
		.filter(
			(d) =>
				d.dimension === 'estructura' &&
				Number.isInteger(d.v_ini) &&
				Number.isInteger(d.v_fin) &&
				d.v_ini >= start &&
				d.v_fin <= end &&
				d.v_fin >= d.v_ini
		)
		.map(({ v_ini, v_fin }) => ({ v_ini, v_fin }))
		.sort((a, b) => a.v_ini - b.v_ini);
	const merged: MetricVerseRange[] = [];
	for (const range of ranges) {
		const last = merged.at(-1);
		if (last && range.v_ini <= last.v_fin + 1) last.v_fin = Math.max(last.v_fin, range.v_fin);
		else merged.push(range);
	}
	return merged;
}

export function structuralAdditionCount(
	start: number,
	end: number,
	deviations: readonly MetricDeviationRange[] = []
): number {
	return structuralAdditionRanges(start, end, deviations).reduce(
		(total, range) => total + range.v_fin - range.v_ini + 1,
		0
	);
}

/** Posiciones de la norma ↔ numeración de la edición, que conserva todos los versos. */
export function metricAdditionCoordinates(ranges: readonly MetricVerseRange[]) {
	return {
		toNorm(verse: number) {
			return (
				verse -
				ranges.reduce(
					(total, range) => total + Math.max(0, Math.min(verse, range.v_fin) - range.v_ini + 1),
					0
				)
			);
		},
		toEdition(verse: number) {
			let result = verse;
			for (const range of ranges) {
				if (result >= range.v_ini) result += range.v_fin - range.v_ini + 1;
			}
			return result;
		}
	};
}
