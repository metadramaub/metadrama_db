const PALETA_DE_RIMAS = [
	{ recuadro: 'bg-rose-100 text-rose-950 ring-1 ring-inset ring-rose-200', letra: 'text-rose-700' },
	{ recuadro: 'bg-blue-100 text-blue-950 ring-1 ring-inset ring-blue-200', letra: 'text-blue-700' },
	{ recuadro: 'bg-emerald-100 text-emerald-950 ring-1 ring-inset ring-emerald-200', letra: 'text-emerald-700' },
	{ recuadro: 'bg-violet-100 text-violet-950 ring-1 ring-inset ring-violet-200', letra: 'text-violet-700' },
	{ recuadro: 'bg-orange-100 text-orange-950 ring-1 ring-inset ring-orange-200', letra: 'text-orange-800' },
	{ recuadro: 'bg-cyan-100 text-cyan-950 ring-1 ring-inset ring-cyan-200', letra: 'text-cyan-800' },
	{ recuadro: 'bg-fuchsia-100 text-fuchsia-950 ring-1 ring-inset ring-fuchsia-200', letra: 'text-fuchsia-700' },
	{ recuadro: 'bg-lime-100 text-lime-950 ring-1 ring-inset ring-lime-200', letra: 'text-lime-800' }
] as const;

/** Cada clase de rima conserva el mismo tono en las dos presentaciones. */
export function colorDeRima(clase: string | null, presentacion: 'recuadro' | 'letra' = 'recuadro'): string {
	const normalizada = String(clase ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
	let indice = 0;
	for (const caracter of normalizada) indice = (indice * 31 + caracter.charCodeAt(0)) >>> 0;
	return PALETA_DE_RIMAS[indice % PALETA_DE_RIMAS.length][presentacion];
}
