<script lang="ts">
	import type { AnotacionPrevia } from '$lib/server/anotacion-previa';
	import FormaSecuencia from '$lib/components/metrica/FormaSecuencia.svelte';

	let { referencia }: { referencia: AnotacionPrevia } = $props();
</script>

<div class="space-y-5 text-sm">
	{#if referencia.edicion}
		<p class="whitespace-pre-wrap"><strong>Edición de referencia</strong><br />{referencia.edicion}</p>
	{/if}
	{#each referencia.jornadas as grupo}
		{#if grupo.filas.length}
			<div class="overflow-x-auto">
				<table class="w-full min-w-[42rem] text-left">
					<caption class="pb-2 text-left font-semibold">
						{grupo.numero === null ? 'Sin jornadas asignadas' : 'Jornada ' + grupo.numero}
						<span class="ml-2 text-xs font-normal text-[color:var(--muted-foreground)]">vv. {grupo.filas[0].inicio}–{grupo.filas[grupo.filas.length - 1].fin}</span>
					</caption>
					<thead class="bg-[color:var(--muted)]">
						<tr>{#each ['Versos', 'En la edición', 'Forma del catálogo', 'Datos métricos', 'Notas'] as titulo}
							<th scope="col">{titulo}</th>
						{/each}</tr>
					</thead>
					<tbody>
						{#each grupo.filas as fila}
							<tr class="border-t border-[color:var(--border)] align-top">
								<td class="whitespace-nowrap tabular-nums">{fila.inicio}–{fila.fin}<span class="block text-xs text-[color:var(--muted-foreground)]">{fila.extension} vv.</span></td>
								<td>{fila.literal ?? '—'}</td>
								<td>
									<FormaSecuencia forma={fila.forma} arquitectura={fila.arquitectura} pendiente="Forma sin resolver" />
									{#if fila.posibilidades.length}<p class="text-xs">Posibilidades: {fila.posibilidades.join(' / ')}</p>{/if}
								</td>
								<td>
									{#each fila.datos as dato}
										<p><span class="font-medium">{dato.etiqueta}</span> {dato.valor}</p>
									{:else}—{/each}
								</td>
								<td>{#each fila.notas as nota}<p>{nota}</p>{:else}—{/each}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		{/if}
	{/each}
</div>

<style>
	th, td { padding: .5rem .75rem; overflow-wrap: anywhere; }
	th { min-width: 6rem; }
</style>
