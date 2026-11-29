<script lang="ts">
	let { inicio, fin, posiciones, medidas, rima }: {
		inicio: number;
		fin: number;
		posiciones?: number[] | null;
		medidas?: (number | null)[] | null;
		rima?: string | null;
	} = $props();
</script>

{#if posiciones?.length === fin - inicio + 1}
	<p class="text-xs text-[color:var(--muted-foreground)]">Correspondencia con el patrón</p>
	<ul class="flex flex-wrap gap-2" aria-label="Versos y posiciones del patrón">
		{#each posiciones as posicion, i (posicion)}
			{@const silabas = medidas?.[posicion - 1]}
			{@const letra = rima?.[posicion - 1]}
			<li class="space-y-0.5 border border-[color:var(--border)] px-3 py-2 text-sm">
				<p><strong>v. {inicio + i}</strong> · posición {posicion}</p>
				{#if silabas != null || letra}
					<p class="text-xs text-[color:var(--muted-foreground)]">
						{silabas != null ? `${silabas} sílabas` : ''}{silabas != null && letra ? ' · ' : ''}{letra === '-' ? 'suelto' : letra ? `rima ${letra}` : ''}
					</p>
				{/if}
			</li>
		{/each}
	</ul>
{:else}
	<p class="text-sm text-[color:var(--muted-foreground)]">Posiciones del patrón sin indicar.</p>
{/if}
