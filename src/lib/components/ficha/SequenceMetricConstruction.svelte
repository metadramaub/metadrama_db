<script lang="ts">
	import ChevronDown from 'lucide-svelte/icons/chevron-down';
	import { pluralizeMetricUnit } from '$lib/components/metrica/metric-distribution';
	import type { construirSecuenciaPublica, FilaConstruccion } from './construccion-metrica';

	const { construccion } = $props<{
		construccion: NonNullable<ReturnType<typeof construirSecuenciaPublica>>;
	}>();
	const comun = $derived(construccion.patrones.length === 1 ? construccion.patrones[0] : null);
	const usaIncognitas = $derived(construccion.notacionTirada?.includes('?') || hayIncognitas(construccion.filas));

	function hayIncognitas(filas: FilaConstruccion[]): boolean {
		return filas.some((fila) => fila.notacion?.includes('?') || hayIncognitas(fila.partes));
	}

	function rotuloVersos(inicio: number, fin: number) {
		return inicio === fin ? `v. ${inicio}` : `vv. ${inicio}–${fin}`;
	}

	function porPosicion(texto: string, inicio?: number) {
		let posicion = inicio;
		return texto.split(' | ').map((linea) => linea.split(' ').map((signo) => {
			const metro = /^\d+/u.exec(signo)?.[0] ?? '';
			const verso = posicion;
			if (posicion !== undefined) posicion += 1;
			return { metro, signo: signo.slice(metro.length), verso };
		}));
	}

	function marcasPorTramo(items: FilaConstruccion['marcas']) {
		const tramos = new Map<string, string[]>();
		for (const { v_ini, v_fin, texto } of items) {
			const rango = rotuloVersos(v_ini, v_fin);
			const anotaciones = tramos.get(rango) ?? [];
			anotaciones.push(texto);
			tramos.set(rango, anotaciones);
		}
		return [...tramos];
	}
</script>

{#snippet esquema(texto: string, inicio?: number, marcas: FilaConstruccion['marcas'] = [])}
	<span class="flex flex-wrap items-baseline gap-x-2 gap-y-1 font-mono text-[0.8rem] leading-5 sm:text-sm">
		{#each porPosicion(texto, inicio) as parte, i}
			<span class="inline-flex max-w-full flex-wrap gap-x-2 gap-y-0.5" class:metric-cut={i > 0}>
				{#each parte as { metro, signo, verso }}
					{@const anotadas = verso === undefined ? [] : marcas.filter((m) => m.v_ini <= verso && verso <= m.v_fin)}
					<span
						class="whitespace-nowrap tabular-nums"
						class:metric-mark={anotadas.length > 0}
						title={anotadas.length ? `v. ${verso} · ${anotadas.map((m) => m.texto).join(', ')}`
							: signo.includes('?') ? 'Dato sin determinar' : undefined}
					>
						{#if metro}<span class="text-[color:var(--muted-foreground)]">{metro}</span>{/if}{#if signo}<span class="font-semibold">{signo}</span>{/if}
					</span>
				{/each}
			</span>
		{/each}
	</span>
{/snippet}

{#snippet notas(datos: string[])}
	{#if datos.length}
		<ul class="flex flex-wrap gap-x-4 gap-y-1 text-xs leading-5 text-[color:var(--muted-foreground)]">
			{#each datos as dato}<li>{dato}</li>{/each}
		</ul>
	{/if}
{/snippet}

{#snippet marcas(items: FilaConstruccion['marcas'])}
	{#if items.length}
		<ul class="mt-1.5 space-y-0.5 border-l-2 border-[color:var(--orange)] pl-2 text-xs leading-5">
			{#each marcasPorTramo(items) as [rango, anotaciones] (rango)}
				<li><span class="tabular-nums text-[color:var(--muted-foreground)]">{rango}</span> · {anotaciones.join(' · ')}</li>
			{/each}
		</ul>
	{/if}
{/snippet}

{#snippet cabecera(fila: FilaConstruccion, interior: boolean)}
	<span class="flex w-full min-w-0 items-baseline justify-between gap-x-3">
		<span class={interior ? 'font-medium' : 'font-semibold'}>{fila.nombre}</span>
		<span class="shrink-0 text-xs tabular-nums text-[color:var(--muted-foreground)]">
			{rotuloVersos(fila.v_ini, fila.v_fin)}
		</span>
	</span>
{/snippet}

{#snippet unidades(filas: FilaConstruccion[], compartida: typeof comun, interior = false)}
	<ol
		class={interior ? 'divide-y divide-[color:var(--border)] border-l border-[color:var(--border)] pl-3 sm:pl-4'
			: 'divide-y divide-[color:var(--border)]'}
		aria-label={interior ? 'Partes de la unidad' : 'Unidades en orden de versos'}
	>
		{#each filas as fila (fila.id)}
			{@const mostrarNotacion = fila.notacion && fila.notacion !== compartida?.notacion ? fila.notacion : null}
			<li class="py-2.5">
				{#if fila.partes.length}
					<details class="metric-fila">
						<summary class="flex cursor-pointer list-none items-baseline gap-2 rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 [&::-webkit-details-marker]:hidden">
							<ChevronDown class="metric-chevron relative top-0.5 h-3.5 w-3.5 shrink-0 text-[color:var(--muted-foreground)] transition-transform" aria-hidden="true" />
							<span class="min-w-0 flex-1">
								{@render cabecera(fila, interior)}
								{#if mostrarNotacion}
									<span class="mt-1 block">{@render esquema(mostrarNotacion, fila.v_ini, fila.marcas)}</span>
								{/if}
							</span>
						</summary>
						<div class="mt-2 ml-1.5">
							{@render unidades(fila.partes, null, true)}
						</div>
					</details>
				{:else}
					{@render cabecera(fila, interior)}
					{#if mostrarNotacion}
						<div class="mt-1">{@render esquema(mostrarNotacion, fila.v_ini, fila.marcas)}</div>
					{/if}
				{/if}
				{#if !compartida}
					{@render notas(fila.datos)}
				{/if}
				{@render marcas(fila.marcas)}
			</li>
		{/each}
	</ol>
{/snippet}

<div class="space-y-3 text-sm">
	{#if construccion.datos.length || construccion.notacionTirada || construccion.cicloTirada || construccion.marcas.length}
		<div class="space-y-1.5">
			{#if construccion.datos.length}
				<ul class="flex flex-wrap gap-x-4 gap-y-1 leading-6">
					{#each construccion.datos as dato}<li>{dato}</li>{/each}
				</ul>
			{/if}
			{#if construccion.cicloTirada}
				<div class="inline-flex items-baseline gap-2 rounded-md bg-[color:var(--muted)] px-2.5 py-1" aria-label="Ciclo de rima">
					{@render esquema(construccion.cicloTirada)}
					<span class="text-xs text-[color:var(--muted-foreground)]">se repite</span>
				</div>
			{/if}
			{#if construccion.notacionTirada}
				{#if construccion.notacionTirada.length > 120}
					<details>
						<summary class="w-fit cursor-pointer rounded-sm text-xs font-medium text-[color:var(--muted-foreground)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2">Ver esquema verso a verso</summary>
						<div class="mt-2 max-h-52 overflow-y-auto rounded-md bg-[color:var(--muted)] p-2.5">
							{@render esquema(construccion.notacionTirada)}
						</div>
					</details>
				{:else}
					{@render esquema(construccion.notacionTirada)}
				{/if}
			{/if}
			{@render marcas(construccion.marcas)}
		</div>
	{/if}

	{#if construccion.patrones.length}
		<div class="w-fit max-w-full rounded-md bg-[color:var(--muted)] px-3 py-2 sm:px-4">
			{#if comun}<p class="mb-1 text-xs font-medium text-[color:var(--muted-foreground)]">Patrón común</p>{/if}
			<ol class="divide-y divide-[color:var(--border)]" aria-label="Patrones de la secuencia">
				{#each construccion.patrones as patron}
					<li class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-1">
						<div class="min-w-0 space-y-0.5">
							{@render esquema(patron.notacion)}
							{@render notas(patron.datos)}
						</div>
						<span class="text-xs tabular-nums text-[color:var(--muted-foreground)]">{patron.cantidad} {pluralizeMetricUnit(construccion.unidadContada, patron.cantidad)}</span>
					</li>
				{/each}
			</ol>
		</div>
	{/if}

	{#if construccion.filas.length}
		{#if construccion.patrones.length || construccion.filas.length > 8}
			<details class="group/lista" open={construccion.filas.length <= 8}>
				<summary class="flex cursor-pointer list-none items-center gap-2 rounded-sm py-1 font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 [&::-webkit-details-marker]:hidden">
					<ChevronDown class="h-4 w-4 -rotate-90 text-[color:var(--muted-foreground)] transition-transform group-open/lista:rotate-0" aria-hidden="true" />
					<span>Ver {pluralizeMetricUnit(construccion.unidadContada, construccion.filas.length)} en orden</span>
				</summary>
				<div class="mt-1 border-t border-[color:var(--border)]">
					{@render unidades(construccion.filas, comun)}
				</div>
			</details>
		{:else}
			{@render unidades(construccion.filas, null)}
		{/if}
	{/if}

	{#if usaIncognitas}
		<p class="text-xs text-[color:var(--muted-foreground)]"><span class="font-mono font-semibold">?</span> Dato sin determinar</p>
	{/if}
</div>

<style>
	.metric-fila > summary :global(.metric-chevron) {
		transform: rotate(-90deg);
	}

	.metric-fila[open] > summary :global(.metric-chevron) {
		transform: rotate(0);
	}

	.metric-cut {
		padding-left: 0.5rem;
		border-left: 1px solid var(--muted-foreground);
	}

	.metric-mark {
		text-decoration-line: underline;
		text-decoration-color: var(--orange);
		text-underline-offset: 0.25em;
	}
</style>
