<script lang="ts">
	import { resolverRimaObservada, type TramoDeRimaObservada } from '$lib/metrica/rima-observada';

	const { inicio, fin, patronBase, desviaciones, tramo }: {
		inicio: number;
		fin: number;
		patronBase?: string | null;
		desviaciones: readonly TramoDeRimaObservada[];
		tramo: TramoDeRimaObservada;
	} = $props();

	const rima = $derived(resolverRimaObservada(inicio, fin, patronBase, desviaciones));
	const ventana = $derived.by(() => {
		if (!rima.tramos.some((t) => t.v_ini === tramo.v_ini && t.v_fin === tramo.v_fin)) return [];
		const desde = Math.max(inicio, tramo.v_ini - 1);
		const hasta = Math.min(fin, tramo.v_fin + 1);
		return Array.from({ length: hasta - desde + 1 }, (_, i) => rima.posicion(desde + i))
			.filter((posicion) => posicion.signo !== null);
	});
</script>

{#if ventana.length}
	<section class="space-y-2" aria-label="Rima observada por verso">
		<p class="form-label">Rima observada por verso</p>
		<ul class="flex flex-wrap gap-1.5" aria-label="Posiciones de rima y versos contiguos">
			{#each ventana as posicion (posicion.verso)}
				<li
					class={`min-w-10 border border-[color:var(--border)] px-2 py-1 text-center tabular-nums ${posicion.desviacion ? 'bg-[color:var(--muted)]' : ''}`}
					aria-label={`Verso ${posicion.verso}, ${posicion.signo === '-' ? 'suelto' : 'rima ' + posicion.signo}`}
				>
					<span class="block text-xs text-[color:var(--muted-foreground)]">{posicion.verso}</span>
					<span class="block text-sm font-medium">{posicion.signo === '-' ? '–' : posicion.signo}</span>
				</li>
			{/each}
		</ul>
	</section>
{/if}
