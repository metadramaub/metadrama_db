<script lang="ts">
	import FichaFuente from '$lib/components/ficha/FichaFuente.svelte';
	import { frasePosicionRelacion, type RelacionPublica } from '$lib/types/relaciones.types';
	import { renderMarkdown } from '$lib/utils/markdown';

	const { tituloObra, relaciones }: { tituloObra: string; relaciones: RelacionPublica[] } = $props();
	const variasFuentes = $derived(relaciones.length > 1);
	const principales = $derived(relaciones.filter((relacion) => relacion.es_obra_principal));
	const piezas = $derived(relaciones.filter((relacion) => !relacion.es_obra_principal));
	const tituloPrincipales = $derived(
		principales.length === 1 ? 'Obra a la que acompaña' : 'Obras a las que acompaña'
	);
</script>

{#snippet enlace(relacion: RelacionPublica)}
	<a href={'/obras/' + encodeURIComponent(relacion.slug)} class="font-medium italic underline underline-offset-2">{relacion.titulo}</a>
{/snippet}

{#snippet lista(vinculos: RelacionPublica[])}
	<ul class="mt-2 space-y-1.5 text-sm leading-6">
		{#each vinculos as relacion (relacion.slug)}
			<li>
				{#if relacion.es_obra_principal}
					<cite class="italic">{tituloObra}</cite> se sitúa {frasePosicionRelacion(relacion)} {@render enlace(relacion)}.
				{:else}
					{@render enlace(relacion)} se sitúa {frasePosicionRelacion(relacion)} <cite class="italic">{tituloObra}</cite>.
				{/if}
			</li>
		{/each}
	</ul>
{/snippet}

<section class="mt-7 border-t border-[color:var(--border)] pt-5" aria-labelledby="relaciones-de-la-obra">
	<div class="flex flex-wrap items-baseline gap-x-5 gap-y-1">
		<h2 id="relaciones-de-la-obra" class="text-base font-semibold">
			{piezas.length ? 'Piezas que acompañan a esta obra' : tituloPrincipales}
		</h2>
		<FichaFuente
			titulo={variasFuentes ? 'Ver fuentes' : 'Ver fuente'}
			label={variasFuentes ? 'Mostrar las fuentes de las relaciones' : 'Mostrar la fuente de la relación'}
		>
			{#snippet contenido()}
				<span class="block divide-y divide-[color:var(--border)]">
					{#each relaciones as relacion (relacion.slug)}
						<span class="block space-y-1 px-1 py-3 first:pt-1 last:pb-1">
							{#if variasFuentes}
								<span class="block text-base font-semibold leading-5 text-[color:var(--foreground)]">{relacion.titulo}</span>
							{/if}
							<span class="block space-y-2 text-sm leading-6 text-[color:var(--gray-700)]">
								{@html renderMarkdown(relacion.fuente)}
							</span>
						</span>
					{/each}
				</span>
			{/snippet}
		</FichaFuente>
	</div>

	{#if piezas.length}
		{@render lista(piezas)}
	{/if}
	{#if principales.length}
		{#if piezas.length}<h2 class="mt-5 text-base font-semibold">{tituloPrincipales}</h2>{/if}
		{@render lista(principales)}
	{/if}
</section>
