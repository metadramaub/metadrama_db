<script lang="ts">
	import { ChevronDown } from 'lucide-svelte';
	import type { construirSecuenciaPublica, FilaConstruccion } from './construccion-metrica';

	const { construccion } = $props<{
		construccion: NonNullable<ReturnType<typeof construirSecuenciaPublica>>;
	}>();

	function hayIncognitas(filas: FilaConstruccion[]): boolean {
		return filas.some((fila) => fila.notacion?.includes('?') || hayIncognitas(fila.partes));
	}
</script>

{#snippet marcas(items: FilaConstruccion['marcas'])}
	{#if items.length}
		<ul class="mt-2 flex flex-wrap gap-1.5 text-xs">
			{#each items as item}
				<li class="rounded-md bg-[color:var(--muted)] px-2 py-1">
					<span class="tabular-nums">{item.v_ini === item.v_fin ? `v. ${item.v_ini}` : `vv. ${item.v_ini}–${item.v_fin}`}</span> · {item.texto}
				</li>
			{/each}
		</ul>
	{/if}
{/snippet}

{#snippet partes(filas: FilaConstruccion[], patronComun: string | null, interior = false)}
	<ol
		class={interior
			? 'mt-2 border-l border-[color:var(--border)] pl-3 sm:pl-4'
			: 'divide-y divide-[color:var(--border)]'}
		aria-label={interior ? 'Partes de la unidad' : 'Unidades en orden de versos'}
	>
		{#each filas as fila (fila.id)}
			<li class={interior ? 'py-1.5' : 'px-3.5 py-3 sm:px-4'}>
				<div class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
					<span class={interior ? 'font-medium' : 'font-semibold'}>{fila.nombre}</span>
					<span class="text-xs tabular-nums text-[color:var(--muted-foreground)]">
						{fila.v_ini === fila.v_fin ? `v. ${fila.v_ini}` : `vv. ${fila.v_ini}–${fila.v_fin}`}
					</span>
				</div>
				{#if fila.notacion && fila.notacion !== patronComun}
					<p class="mt-1.5 font-mono text-xs leading-relaxed sm:text-sm">{fila.notacion}</p>
				{/if}
				{#each fila.datos as dato}
					<p class="mt-1 text-xs text-[color:var(--muted-foreground)]">{dato}</p>
				{/each}
				{@render marcas(fila.marcas)}
				{#if fila.partes.length}
					<details class="mt-2" open={!fila.notacion}>
						<summary class="cursor-pointer rounded-sm text-xs font-medium text-[color:var(--muted-foreground)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2">
							Ver partes
						</summary>
						{@render partes(fila.partes, null, true)}
					</details>
				{/if}
			</li>
		{/each}
	</ol>
{/snippet}

{#if construccion.datos.length || construccion.notacionTirada || construccion.marcas.length}
	<div class="mb-3 space-y-1.5 rounded-lg border border-[color:var(--border)] px-3.5 py-3 text-sm sm:px-4">
		{#each construccion.datos as dato}
			<p>{dato}</p>
		{/each}
		{#if construccion.notacionTirada}
			{#if construccion.notacionTirada.length > 150}
				<details>
					<summary class="cursor-pointer font-medium">Ver esquema verso a verso</summary>
					<p class="mt-2 font-mono text-xs leading-relaxed sm:text-sm">{construccion.notacionTirada}</p>
				</details>
			{:else}
				<p class="font-mono text-xs leading-relaxed sm:text-sm">{construccion.notacionTirada}</p>
			{/if}
		{/if}
		{@render marcas(construccion.marcas)}
	</div>
{/if}

{#if construccion.filas.length}
	<div class="rounded-lg border border-[color:var(--border)] text-sm">
		{#if construccion.patronComun}
			<div class="px-3.5 py-3 sm:px-4">
				<p class="text-xs text-[color:var(--muted-foreground)]">Patrón común a las {construccion.filas.length} unidades</p>
				<p class="mt-1 font-mono text-xs leading-relaxed sm:text-sm">{construccion.patronComun}</p>
			</div>
			<details class="group border-t border-[color:var(--border)]" open={construccion.filas.length <= 8}>
				<summary class="flex cursor-pointer list-none items-center justify-between gap-2 px-3.5 py-3 font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-inset sm:px-4 [&::-webkit-details-marker]:hidden">
					<span>Ver unidades en orden</span>
					<ChevronDown class="h-4 w-4 transition-transform group-open:rotate-180" aria-hidden="true" />
				</summary>
				<div class="border-t border-[color:var(--border)]">
					{@render partes(construccion.filas, construccion.patronComun)}
				</div>
			</details>
		{:else}
			{@render partes(construccion.filas, null)}
		{/if}
	</div>
{/if}

{#if construccion.notacionTirada?.includes('?') || hayIncognitas(construccion.filas)}
	<p class="mt-2 text-xs text-[color:var(--muted-foreground)]">? indica un dato sin determinar.</p>
{/if}
