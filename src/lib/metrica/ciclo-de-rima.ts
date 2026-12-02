/** Clase simbólica. Las series largas pueden agotar el alfabeto de una sola letra. */
function letraDeClase(indice: number): string {
	const letra = String.fromCharCode(97 + (indice % 26));
	return indice < 26 ? letra : letraDeClase(Math.floor(indice / 26) - 1) + letra;
}

/**
 * Cada grupo empieza con sus clases locales. Los enlaces del catálogo identifican
 * las que pasan de un grupo a otro, incluso si se representan con letras diferentes
 * en la plantilla del ciclo.
 */
export function resolverCicloDeRima(
	ciclo: string,
	longitud: number,
	enlaces: readonly [origen: number, destino: number, desplazamiento: number][]
): string[] {
	const periodo = ciclo.length;
	if (!periodo || longitud < 1) return [];
	const claves = Array.from({ length: longitud }, (_, i) =>
		Math.floor(i / periodo) * periodo + ciclo.toLowerCase().indexOf(ciclo[i % periodo].toLowerCase()));
	const padres = [...claves];
	function raiz(i: number): number {
		while (padres[i] !== i) {
			padres[i] = padres[padres[i]];
			i = padres[i];
		}
		return i;
	}
	for (let bloque = 0; bloque * periodo < longitud; bloque += 1) {
		for (const [origen, destino, desplazamiento] of enlaces) {
			if (origen < 1 || origen > periodo || destino < 1 || destino > periodo) continue;
			const i = bloque * periodo + origen - 1;
			const j = (bloque + desplazamiento) * periodo + destino - 1;
			if (i >= longitud || j < 0 || j >= longitud || ciclo[origen - 1] === '-' || ciclo[destino - 1] === '-') continue;
			padres[raiz(j)] = raiz(i);
		}
	}
	const letras = new Map<number, string>();
	return claves.map((_, i) => {
		const signo = ciclo[i % periodo];
		if (signo === '-') return signo;
		const clase = raiz(i);
		if (!letras.has(clase)) letras.set(clase, letraDeClase(letras.size));
		const letra = letras.get(clase)!;
		return signo === signo.toUpperCase() ? letra.toUpperCase() : letra;
	});
}
