<script lang="ts">
	import FichaFuente from '$lib/components/ficha/FichaFuente.svelte';
	import type { RelacionPublica } from '$lib/types/relaciones.types';
	import { renderMarkdown } from '$lib/utils/markdown';

	const { relaciones }: { relaciones: RelacionPublica[] } = $props();
	const variasFuentes = $derived(relaciones.length > 1);
	const principales = $derived(relaciones.filter((relacion) => relacion.es_obra_principal));
	const tituloPrincipales = $derived(
		principales.length === 1 ? 'Obra a la que acompaña' : 'Obras a las que acompaña'
	);
	const grupos = $derived.by(() => {
		const porMomento = new Map<string, { titulo: string; piezas: RelacionPublica[] }>();
		// El servidor ya ordena las piezas por posición, jornada y orden documentado.
		for (const relacion of relaciones) {
			if (relacion.es_obra_principal) continue;
			const clave = `${relacion.posicion}:${relacion.jornada ?? ''}`;
			let grupo = porMomento.get(clave);
			if (!grupo) {
				const momento = etiquetaMomento(relacion);
				grupo = {
					titulo: relacion.posicion === 'entre_jornadas' ? momento : `${momento} de la obra`,
					piezas: []
				};
				porMomento.set(clave, grupo);
			}
			grupo.piezas.push(relacion);
		}
		return [...porMomento.values()];
	});

	const ordinales = ['primera', 'segunda', 'tercera', 'cuarta', 'quinta', 'sexta', 'séptima', 'octava', 'novena', 'décima'];
	function etiquetaMomento({ posicion, jornada }: RelacionPublica) {
		if (posicion === 'antes') return 'Antes';
		if (posicion === 'al_final') return 'Al final';
		const ordinal = jornada === null ? undefined : ordinales[jornada - 1];
		return ordinal ? `Después de la ${ordinal} jornada` : `Después de la jornada ${jornada}`;
	}
</script>

{#snippet enlace(relacion: RelacionPublica)}
	<a href={'/obras/' + encodeURIComponent(relacion.slug)} class="font-medium underline underline-offset-2">{relacion.titulo}</a>
{/snippet}

<section class="mt-7 border-t border-[color:var(--border)] pt-5" aria-labelledby="relaciones-de-la-obra">
	<div class="flex flex-wrap items-baseline gap-x-5 gap-y-1">
		<h2 id="relaciones-de-la-obra" class="text-base font-semibold">
			{grupos.length ? 'Piezas que acompañan a esta obra' : tituloPrincipales}
		</h2>
		<FichaFuente
			titulo={variasFuentes ? 'Fuentes de las relaciones' : 'Fuente de la relación'}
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

	{#if grupos.length}
		<div class="mt-3 space-y-3">
			{#each grupos as grupo (grupo.titulo)}
				<div>
					<h3 class="text-sm font-medium text-[color:var(--muted-foreground)]">{grupo.titulo}</h3>
					<ul class="mt-0.5 space-y-1 text-sm">
						{#each grupo.piezas as pieza (pieza.slug)}
							<li>{@render enlace(pieza)}</li>
						{/each}
					</ul>
				</div>
			{/each}
		</div>
	{/if}

	{#if principales.length}
		{#if grupos.length}
			<h2 class="mt-5 text-base font-semibold">{tituloPrincipales}</h2>
		{/if}
		<ul class="mt-2 space-y-1 text-sm">
			{#each principales as principal (principal.slug)}
				<li>Figura {etiquetaMomento(principal).toLowerCase()} de {@render enlace(principal)}.</li>
			{/each}
		</ul>
	{/if}
</section>
