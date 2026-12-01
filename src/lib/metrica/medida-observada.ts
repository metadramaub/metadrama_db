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
