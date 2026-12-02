<script lang="ts">
	import ChevronDown from 'lucide-svelte/icons/chevron-down';
	import { colorDeRima } from '$lib/metrica/color-rima';
	import { pluralizeMetricUnit } from '$lib/components/metrica/metric-distribution';
	import { agruparUnidadesContiguas, type construirSecuenciaPublica, type FilaConstruccion } from './construccion-metrica';

	const { construccion } = $props<{
		construccion: NonNullable<ReturnType<typeof construirSecuenciaPublica>>;
	}>();
	const tramos = $derived(agruparUnidadesContiguas(construccion.filas));
	const maxVisibles = $derived(tramos.length > 12 ? 8 : tramos.length);
	const marcasOcultas = $derived(tramos.slice(maxVisibles).flatMap(recogerMarcas));
	const usaIncognitas = $derived(construccion.notacionTirada?.includes('?') || hayIncognitas(construccion.filas) ||
		hayIncognitas(construccion.cadena?.filas ?? []));

	function hayIncognitas(filas: FilaConstruccion[]): boolean {
		return filas.some((fila) => fila.notacion?.includes('?') || hayIncognitas(fila.partes));
	}

	function recogerMarcas(filas: FilaConstruccion[]): FilaConstruccion['marcas'] {
		return filas.flatMap((fila) => [...fila.marcas, ...recogerMarcas(fila.partes)]);
	}

	function rango(inicio: number, fin: number) {
		return inicio === fin ? String(inicio) : `${inicio}–${fin}`;
	}

	function porPosicion(texto: string, versos: number[], posiciones?: number[]) {
		let indice = 0;
		return texto.split(' | ').map((linea) => linea.split(' ').map((signo) => {
			const metro = /^(?:\d+|\?(?=.))/u.exec(signo)?.[0] ?? '';
			const verso = versos[indice];
			const posicion = posiciones?.[indice];
			indice += 1;
			return { metro, signo: signo.slice(metro.length), verso, posicion };
		}));
	}

	function versosDe(fila: FilaConstruccion) {
		return Array.from({ length: fila.v_fin - fila.v_ini + 1 }, (_, i) => fila.v_ini + i);
	}

	function marcasPorTramo(items: FilaConstruccion['marcas']) {
		const tramos = new Map<string, Set<string>>();
		for (const { v_ini, v_fin, texto } of items) {
			const etiqueta = `${v_ini === v_fin ? 'v.' : 'vv.'} ${rango(v_ini, v_fin)}`;
			const anotaciones = tramos.get(etiqueta) ?? new Set<string>();
			anotaciones.add(texto);
			tramos.set(etiqueta, anotaciones);
		}
		return [...tramos];
	}
</script>

{#snippet letra(signo: string)}
	<span role={signo === '□' ? 'img' : undefined} aria-label={signo === '□' ? 'Verso ausente' : undefined}
		class={/^[a-zñ]+$/iu.test(signo)
		? `inline-block min-w-[1.05rem] rounded-sm px-0.5 text-center font-semibold ${colorDeRima(signo)}`
		: 'px-0.5 text-[color:var(--muted-foreground)]'}>{signo}</span>
{/snippet}

{#snippet esquema(texto: string, versos: number[] = [], marcas: FilaConstruccion['marcas'] = [], posiciones?: number[], vertical = false, cantidad = 1)}
	{@const partes = porPosicion(texto, versos, posiciones)}
	<span class="flex flex-wrap items-baseline gap-x-2 gap-y-1 font-mono text-[0.8rem] leading-5 sm:text-sm">
		{#each partes as parte, i}
			<span class={vertical ? 'grid gap-1' : 'inline-flex max-w-full flex-wrap gap-x-1.5 gap-y-1'} class:metric-cut={i > 0 && !vertical}>
				{#each parte as { metro, signo, verso, posicion }, j}
					{@const anotadas = verso === undefined ? [] : marcas.filter((m) => m.v_ini <= verso && verso <= m.v_fin)}
					<span
						class="whitespace-nowrap tabular-nums"
						class:metric-mark={anotadas.length > 0}
						title={anotadas.length ? `Verso ${verso}: ${anotadas.map((m) => m.texto).join(', ')}`
							: signo.includes('?') ? 'Dato sin determinar' : signo === '–' ? 'Verso suelto' : undefined}
					>
						{#if vertical && verso !== undefined}
							<span class="mr-2 font-sans text-xs text-[color:var(--muted-foreground)]">{verso}</span>
						{/if}
						{#if metro}<span class="text-[color:var(--muted-foreground)]">{metro}</span>{/if}{#if signo}{@render letra(signo)}{/if}
						{#if cantidad > 1 && i === partes.length - 1 && j === parte.length - 1}
							<span class="ml-1.5 font-sans text-xs text-[color:var(--muted-foreground)]">
								<span aria-hidden="true">×{cantidad}</span><span class="sr-only">{cantidad} {pluralizeMetricUnit(construccion.unidadContada, cantidad)}</span>
							</span>
						{/if}
						{#if posicion !== undefined}
							<span class="block text-center font-sans text-[0.65rem] leading-4 text-[color:var(--muted-foreground)]">pos. {posicion}</span>
						{/if}
					</span>
				{/each}
			</span>
		{/each}
	</span>
{/snippet}

{#snippet notas(datos: string[])}
	{#if datos.length}
		<ul class="space-y-0.5 text-xs leading-5 text-[color:var(--muted-foreground)]">
			{#each datos as dato}<li>{dato}</li>{/each}
		</ul>
	{/if}
{/snippet}

{#snippet marcas(items: FilaConstruccion['marcas'])}
	{#if items.length}
		<ul class="space-y-1 border-l-2 border-[color:var(--orange)] pl-2 text-xs leading-5">
			{#each marcasPorTramo(items) as [versos, anotaciones] (versos)}
				<li class="flex items-start gap-2">
					<span class="shrink-0 tabular-nums text-[color:var(--muted-foreground)]">{versos}</span>
					<span>
						{#each anotaciones as anotacion}<span class="block">{anotacion}</span>{/each}
					</span>
				</li>
			{/each}
		</ul>
	{/if}
{/snippet}

{#snippet linea(fila: FilaConstruccion, fin = fila.v_fin, cantidad = 1)}
	<span class="grid min-w-0 flex-1 grid-cols-[4.5rem_minmax(0,1fr)] items-baseline gap-x-2 sm:grid-cols-[5.25rem_minmax(0,1fr)]">
		<span class="whitespace-nowrap text-xs tabular-nums text-[color:var(--muted-foreground)]">
			<span class="sr-only">Versos </span>{rango(fila.v_ini, fin)}
		</span>
		<span class="min-w-0 space-y-0.5">
			{#if fila.rotulo}<span class="block text-sm font-medium">{fila.rotulo}</span>{/if}
			{#if fila.notacion}{@render esquema(fila.notacion, versosDe(fila), fila.marcas, fila.posiciones, false, cantidad)}{/if}
		</span>
	</span>
{/snippet}

{#snippet flecha()}
	<ChevronDown class="metric-chevron relative top-0.5 h-3.5 w-3.5 shrink-0 text-[color:var(--muted-foreground)] transition-transform" aria-hidden="true" />
{/snippet}

{#snippet unidades(grupos: FilaConstruccion[][], interior = false)}
	<ol class={interior ? 'divide-y divide-[color:var(--border)] border-l border-[color:var(--border)] pl-2 sm:pl-3'
		: 'divide-y divide-[color:var(--border)]'} aria-label={interior ? 'Partes de la unidad' : 'Unidades en orden de versos'}>
		{#each grupos as grupo (grupo[0].id)}
			{@const fila = grupo[0]}
			<li class="py-2">
				{#if grupo.length > 1 || fila.partes.length}
					<details class="metric-fila">
						<summary class="flex cursor-pointer list-none items-start gap-1.5 rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 [&::-webkit-details-marker]:hidden">
							{@render flecha()}
							{@render linea(fila, grupo.at(-1)?.v_fin ?? fila.v_fin, grupo.length)}
						</summary>
						<div class="mt-1.5 ml-1">
							{@render unidades((grupo.length > 1 ? grupo : fila.partes).map((parte) => [parte]), true)}
						</div>
					</details>
				{:else}
					<div class="pl-5">{@render linea(fila)}</div>
				{/if}
				{#if fila.palabrasFinales?.length}
					<div class="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-1 pl-5 text-xs">
						<span class="text-[color:var(--muted-foreground)]">Palabras finales</span>
						<ol class="flex flex-wrap gap-1 font-mono" aria-label="Orden de las palabras finales">
							{#each fila.palabrasFinales as palabra}
								<li>{@render letra(palabra)}</li>
							{/each}
						</ol>
					</div>
				{/if}
				{#if fila.datos.length || fila.marcas.length}
					<div class="mt-1.5 space-y-1 pl-5">
						{@render notas(fila.datos)}
						{@render marcas(fila.marcas)}
					</div>
				{/if}
			</li>
		{/each}
	</ol>
{/snippet}

{#snippet dibujoCadena(filas: FilaConstruccion[])}
	<ol class="flex flex-wrap gap-2" aria-label="Versos de la cadena">
		{#each filas as fila (fila.id)}
			<li class="rounded-md border border-[color:var(--border)] px-2 py-1.5 sm:px-2.5">
				{#if fila.rotulo === 'Remate'}<p class="mb-1 text-xs font-medium">Remate</p>{/if}
				{#if fila.notacion}
					{@render esquema(fila.notacion, versosDe(fila), fila.marcas, undefined, true)}
				{/if}
				{@render notas(fila.datos)}
			</li>
		{/each}
	</ol>
{/snippet}

<div class="min-w-0 space-y-3 text-sm">
	{#if construccion.datos.length}
		<ul class="flex flex-col items-start gap-y-1 leading-5">
			{#each construccion.datos as dato}<li>{dato}</li>{/each}
		</ul>
	{/if}

	{#if construccion.enlaceInterior}
		<div class="space-y-2">
			<p>El final de cada verso rima con el interior del siguiente.</p>
			<table class="rounded-md bg-[color:var(--muted)] text-left text-xs" aria-label="Pauta de la rima interior">
				<thead class="text-[color:var(--muted-foreground)]">
					<tr><th class="px-2 py-1.5 font-normal" scope="col">Verso</th><th class="px-2 py-1.5 font-normal" scope="col">Interior</th><th class="px-2 py-1.5 font-normal" scope="col">Final</th></tr>
				</thead>
				<tbody class="font-mono">
					<tr><th class="px-2 py-1 font-normal" scope="row">1</th><td></td><td class="px-2">{@render letra('A')}</td></tr>
					<tr><th class="px-2 py-1 font-normal" scope="row">2</th><td class="px-2">{@render letra('A')}</td><td class="px-2">{@render letra('B')}</td></tr>
					<tr><th class="px-2 py-1 font-normal" scope="row">3</th><td class="px-2">{@render letra('B')}</td><td class="px-2">{@render letra('C')}</td></tr>
				</tbody>
			</table>
		</div>
	{/if}

	{#if construccion.cicloTirada}
		<div class="space-y-1">
			{#if construccion.cicloConExcepciones}<p class="text-xs text-[color:var(--muted-foreground)]">Pauta general</p>{/if}
			<div class="inline-flex max-w-full items-baseline gap-2 rounded-md bg-[color:var(--muted)] px-2.5 py-1">
				{@render esquema(construccion.cicloTirada)}<span aria-label="continúa la tirada">…</span>
			</div>
		</div>
	{/if}

	{#if construccion.notacionTirada}
		{#if construccion.notacionTirada.length > 120}
			<details class="metric-fila">
				<summary class="flex w-fit cursor-pointer list-none items-start gap-1.5 rounded-sm font-medium [&::-webkit-details-marker]:hidden">
					{@render flecha()} <span>Ver los versos de la tirada</span>
				</summary>
				<div class="mt-2 rounded-md bg-[color:var(--muted)] p-2.5">
					{@render esquema(construccion.notacionTirada, construccion.versosTirada, construccion.marcas)}
				</div>
			</details>
		{:else}
			{@render esquema(construccion.notacionTirada, construccion.versosTirada, construccion.marcas)}
		{/if}
	{/if}
	{@render marcas(construccion.marcas)}

	{#if construccion.cadena}
		{@const cadena = construccion.cadena}
		<div class="space-y-2">
			<p class="font-medium">{cadena.titulo}</p>
			{#if cadena.deducida}<p class="text-xs text-[color:var(--muted-foreground)]">Reparto deducido del rango y de la pauta métrica</p>{/if}
			{@render dibujoCadena(cadena.filas.slice(0, 3))}
			{#if cadena.filas.length > 3}
				<details class="metric-fila">
					<summary class="flex w-fit cursor-pointer list-none items-start gap-1.5 rounded-sm font-medium [&::-webkit-details-marker]:hidden">
						{@render flecha()} <span>Ver el resto de la cadena</span>
					</summary>
					<div class="mt-2">{@render dibujoCadena(cadena.filas.slice(3))}</div>
				</details>
			{/if}
			{@render marcas(cadena.marcas)}
		</div>
	{/if}

	{#if tramos.length}
		{@render unidades(tramos.slice(0, maxVisibles))}
		{#if tramos.length > maxVisibles}
			<details class="metric-fila">
				<summary class="flex w-fit cursor-pointer list-none items-start gap-1.5 rounded-sm font-medium [&::-webkit-details-marker]:hidden">
					{@render flecha()} <span>Ver el resto en orden</span>
				</summary>
				<div class="mt-1">{@render unidades(tramos.slice(maxVisibles))}</div>
			</details>
			{#if marcasOcultas.length}<div class="metric-marcas-resto">{@render marcas(marcasOcultas)}</div>{/if}
		{/if}
	{/if}

	{#if usaIncognitas}
		<p class="text-xs text-[color:var(--muted-foreground)]"><span class="font-mono font-semibold">?</span> Dato sin determinar</p>
	{/if}
</div>

<style>
	.metric-fila > summary :global(.metric-chevron) { transform: rotate(-90deg); }
	.metric-fila[open] > summary :global(.metric-chevron) { transform: rotate(0); }
	.metric-fila[open] + .metric-marcas-resto { display: none; }

	.metric-cut {
		padding-left: 0.4rem;
		border-left: 1px solid var(--border);
	}

	.metric-mark {
		text-decoration-line: underline;
		text-decoration-color: var(--orange);
		text-underline-offset: 0.25em;
	}
</style>
