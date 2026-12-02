const PALETA_DE_RIMAS = [
	'bg-rose-100 text-rose-950 ring-1 ring-inset ring-rose-200',
	'bg-blue-100 text-blue-950 ring-1 ring-inset ring-blue-200',
	'bg-emerald-100 text-emerald-950 ring-1 ring-inset ring-emerald-200',
	'bg-violet-100 text-violet-950 ring-1 ring-inset ring-violet-200',
	'bg-orange-100 text-orange-950 ring-1 ring-inset ring-orange-200',
	'bg-cyan-100 text-cyan-950 ring-1 ring-inset ring-cyan-200',
	'bg-fuchsia-100 text-fuchsia-950 ring-1 ring-inset ring-fuchsia-200',
	'bg-lime-100 text-lime-950 ring-1 ring-inset ring-lime-200'
] as const;

/** La caja distingue el arte del verso; el color identifica su clase de rima. */
export function colorDeRima(clase: string | null): string {
	const normalizada = String(clase ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
	let indice = 0;
	for (const caracter of normalizada) indice = (indice * 31 + caracter.charCodeAt(0)) >>> 0;
	return PALETA_DE_RIMAS[indice % PALETA_DE_RIMAS.length];
}
