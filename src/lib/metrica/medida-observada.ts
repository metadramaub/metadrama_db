import { detalleDeVersosAdicionales, leerMedidaYRima, metricAdditionCoordinates, structuralAdditionRanges,
	type TramoConVersosAdicionales } from './structural-additions';

export type TramoDeMedidaObservada = {
	v_ini: number;
	v_fin: number;
	silabas: number;
};

/** Nulo si hay medidas incompatibles. Indefinido si el verso carece de medida observada. */
export function medidaObservadaEn(tramos: readonly TramoDeMedidaObservada[], verso: number): number | null | undefined {
	let medida: number | undefined;
	for (const tramo of tramos) {
		if (verso < tramo.v_ini || verso > tramo.v_fin) continue;
		if (medida !== undefined && medida !== tramo.silabas) return null;
		medida = tramo.silabas;
	}
	return medida;
}

export function notacionConVersosAdicionales(
	inicio: number,
	fin: number,
	patron: readonly (number | null)[] | null | undefined,
	desviaciones: readonly TramoConVersosAdicionales[],
	medidas: readonly TramoDeMedidaObservada[],
	signoEn: (verso: number) => string | null
): string | null {
	const detalle = new Map(detalleDeVersosAdicionales(desviaciones).map((dato) => [dato.verso, dato]));
	if (!detalle.size || !patron?.length) return null;
	const adicionales = structuralAdditionRanges(inicio, fin, desviaciones);
	const coordenadas = metricAdditionCoordinates(adicionales);
	if (coordenadas.toNorm(fin) - inicio + 1 !== patron.length) return null;
	return Array.from({ length: fin - inicio + 1 }, (_, indice) => {
		const verso = inicio + indice;
		const adicional = adicionales.some((tramo) => verso >= tramo.v_ini && verso <= tramo.v_fin);
		const observada = medidaObservadaEn(medidas, verso);
		const silabas = detalle.get(verso)?.silabas ??
			(observada === undefined ? (adicional ? null : patron[coordenadas.toNorm(verso) - inicio]) : observada);
		return leerMedidaYRima(silabas ?? null, signoEn(verso));
	}).join(' ');
}
