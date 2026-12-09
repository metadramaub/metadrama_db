<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-svelte';
	import RelacionesTab from '$lib/components/editor/RelacionesTab.svelte';
	import Badge from '$lib/components/ui/badge.svelte';
	import Button from '$lib/components/ui/button.svelte';
	import Table from '$lib/components/ui/table.svelte';
	import TableSearch from '$lib/components/ui/table-search.svelte';
	import Tabs from '$lib/components/ui/tabs.svelte';
	import {
		etiquetaPosicion, RELACIONES_OBRAS_PATH,
		type ConjuntoRelacionGestion, type FilaRelacionGestion
	} from '$lib/types/relaciones.types';
	import type { PageData } from './$types';

	const { data }: { data: PageData } = $props();
	let busqueda = $state('');
	let estado = $state('');
	$effect(() => {
		busqueda = data.q;
		estado = data.estado;
	});

	const tabs = [
		{ id: 'avisos', label: 'Avisos pendientes' },
		{ id: 'conjuntos', label: 'Obras relacionadas' }
	];
	const vistaConjuntos = $derived(data.vista === 'conjuntos' && !data.obra);
	const filas = $derived((data.listado?.filas ?? []) as FilaRelacionGestion[]);
	const conjuntos = $derived((data.listado?.filas ?? []) as ConjuntoRelacionGestion[]);
	const ultima = $derived(Math.ceil((data.listado?.total ?? 0) / (data.listado?.tamano ?? 1)));
	const link = 'underline decoration-[color:var(--gray-400)] underline-offset-4 hover:decoration-current';
	const botonPagina = 'inline-flex min-h-8 items-center gap-1 border border-[color:var(--border)] bg-white px-2.5 hover:bg-[color:var(--muted)]';

	function url(cambios: Record<string, string | number | null>) {
		const params = new URLSearchParams(page.url.searchParams);
		for (const [clave, valor] of Object.entries(cambios)) {
			if (valor) params.set(clave, String(valor));
			else params.delete(clave);
		}
		const query = params.toString();
		return RELACIONES_OBRAS_PATH + (query ? '?' + query : '');
	}
	const volver = $derived(url({ aviso: null, vincular: null }));
	const volverAConjuntos = $derived(url({ obra: null, pieza: null, paginaPiezas: null }));

	function cambiarVista(vista: string) {
		if (vista === data.vista && !data.obra) return;
		const destino = vista === data.vista ? volverAConjuntos : url({
			vista, estado: null, obra: null, pieza: null, pagina: null, paginaPiezas: null, aviso: null
		});
		void goto(destino, { keepFocus: true });
	}

	function urlBusqueda(texto: string, filtro: string) {
		return data.obra
			? url({ pieza: texto, paginaPiezas: null })
			: url({ q: texto, estado: filtro, pagina: null });
	}

	function urlPagina(numero: number) {
		return url({ [data.obra ? 'paginaPiezas' : 'pagina']: numero });
	}

	function buscar(event: SubmitEvent) {
		event.preventDefault();
		void goto(urlBusqueda(busqueda.trim(), estado), { keepFocus: true });
	}
</script>

{#snippet enlaceObra(id: string | null, titulo: string)}
	{#if id}
		<a class={link} href={'/dashboard/obras/' + id + '?tab=relaciones'}>{titulo}</a>
	{:else}
		{titulo}
	{/if}
{/snippet}

<section class="space-y-4">
	<h1 class="font-display text-3xl text-[color:var(--gray-900)]">Relaciones entre obras</h1>
	{#if data.aviso}
		<a class="inline-flex items-center gap-1.5 text-sm {link}" href={volver}>
			<ArrowLeft size={15} aria-hidden="true" />
			{data.obra ? 'Volver a las piezas' : data.vista === 'avisos' ? 'Volver a los avisos pendientes' : 'Volver a las obras relacionadas'}
		</a>
		{#key data.aviso}
			<div class="max-w-3xl">
				<RelacionesTab relacionId={data.aviso} vincularInicial={data.vincular} alEliminar={() => void goto(volver)} />
			</div>
		{/key}
	{:else if data.listado}
		<Tabs {tabs} active={data.vista} onChange={cambiarVista} />
		{#if data.obra && data.listado.titulo}
			<div class="space-y-2">
				<a class="inline-flex items-center gap-1.5 text-sm {link}" href={volverAConjuntos}>
					<ArrowLeft size={15} aria-hidden="true" /> Volver a las obras relacionadas
				</a>
				<div class="flex flex-wrap items-baseline gap-x-4 gap-y-1">
					<h2 class="text-xl font-semibold">{data.listado.titulo}</h2>
					<a class="text-sm {link}" href={'/dashboard/obras/' + data.obra + '?tab=relaciones'}>Abrir ficha de la obra</a>
				</div>
			</div>
		{/if}

		<form onsubmit={buscar} class="flex max-w-3xl flex-wrap items-center gap-2">
			<div class="w-full min-w-52 flex-1">
				<TableSearch bind:value={busqueda} label={data.obra ? 'Buscar una pieza por título' : 'Buscar una obra por título'} />
			</div>
			{#if data.vista === 'avisos'}
				<select class="h-8 border border-[color:var(--border)] bg-white px-2.5 text-sm" aria-label="Estado del aviso" bind:value={estado}>
					<option value="">Todos los avisos</option>
					<option value="identificada">Listos para revisar</option>
					<option value="sin_ficha">Falta vincular ficha</option>
				</select>
			{/if}
			<Button type="submit" variant="secondary" class="!py-1.5">Buscar</Button>
			{#if data.q || data.estado}
				<a class="text-sm {link}" href={urlBusqueda('', '')}>Quitar filtros</a>
			{/if}
		</form>

		{#if data.listado.total}
			<div class="border border-[color:var(--border)] bg-white">
				<Table>
					<thead class="bg-[color:var(--muted)]">
						<tr>
							<th scope="col" class="px-3 py-2.5 sm:px-4">{vistaConjuntos ? 'Obra principal' : 'Pieza que acompaña'}</th>
							{#if data.vista === 'avisos'}<th scope="col" class="hidden px-4 py-2.5 sm:table-cell">Obra principal</th>{/if}
							<th scope="col" class="hidden px-4 py-2.5 sm:table-cell">{vistaConjuntos ? 'Piezas aprobadas' : 'Posición'}</th>
							{#if data.vista === 'avisos'}<th scope="col" class="hidden px-4 py-2.5 lg:table-cell">Estado</th>{/if}
							<th scope="col"><span class="sr-only">Acciones</span></th>
						</tr>
					</thead>
					<tbody class="divide-y divide-[color:var(--border)]">
						{#if vistaConjuntos}
							{#each conjuntos as conjunto (conjunto.principal_id)}
								<tr class="align-top hover:bg-[color:var(--muted)]">
									<th scope="row" class="px-3 py-3 font-medium sm:px-4">
										{@render enlaceObra(conjunto.principal_id, conjunto.principal)}
										<span class="mt-1 block text-xs font-normal text-[color:var(--muted-foreground)] sm:hidden">
											{conjunto.piezas} {conjunto.piezas === 1 ? 'pieza' : 'piezas'}
										</span>
									</th>
									<td class="hidden px-4 py-3 tabular-nums sm:table-cell">
										{conjunto.piezas}
										{#if conjunto.encontradas < conjunto.piezas}
											<span class="text-xs text-[color:var(--muted-foreground)]">· {conjunto.encontradas} {conjunto.encontradas === 1 ? 'coincide' : 'coinciden'}</span>
										{/if}
									</td>
									<td class="px-3 py-3 text-right sm:px-4">
										<a class="inline-flex items-center gap-1 whitespace-nowrap {link}" aria-label={'Ver piezas de ' + conjunto.principal}
											href={url({ obra: conjunto.principal_id, pieza: null, paginaPiezas: null })}>Ver piezas <ChevronRight size={14} aria-hidden="true" /></a>
									</td>
								</tr>
							{/each}
						{:else}
							{#each filas as fila (fila.relacion_id)}
								{@const vincular = data.vista === 'avisos' && !fila.identificada}
								{@const accion = data.vista === 'avisos' ? (vincular ? 'Vincular ficha' : 'Revisar') : 'Ver relación'}
								<tr class="align-top hover:bg-[color:var(--muted)]">
									<th scope="row" class="px-3 py-3 font-medium sm:px-4">
										{@render enlaceObra(fila.pieza_id, fila.pieza)}
										{#if data.vista === 'avisos'}
											<span class="mt-0.5 block text-xs font-normal text-[color:var(--muted-foreground)] sm:hidden">
												Acompaña a {@render enlaceObra(fila.principal_id, fila.principal)}
											</span>
											<span class="mt-1 block lg:hidden">
												<Badge tone={fila.identificada ? 'neutral' : 'warning'}>{fila.identificada ? 'Por revisar' : 'Falta ficha'}</Badge>
											</span>
										{/if}
										<span class="mt-1 block text-xs font-normal text-[color:var(--muted-foreground)] sm:hidden">
											{etiquetaPosicion(fila.posicion, fila.jornada)}{fila.orden ? ' · Orden ' + fila.orden : ''}
										</span>
									</th>
									{#if data.vista === 'avisos'}
										<td class="hidden px-4 py-3 sm:table-cell">{@render enlaceObra(fila.principal_id, fila.principal)}</td>
									{/if}
									<td class="hidden px-4 py-3 text-[color:var(--muted-foreground)] sm:table-cell">
										{etiquetaPosicion(fila.posicion, fila.jornada)}{fila.orden ? ' · Orden ' + fila.orden : ''}
									</td>
									{#if data.vista === 'avisos'}
										<td class="hidden px-4 py-3 lg:table-cell">
											<Badge tone={fila.identificada ? 'neutral' : 'warning'}>{fila.identificada ? 'Por revisar' : 'Falta ficha'}</Badge>
										</td>
									{/if}
									<td class="px-3 py-3 text-right sm:px-4">
										<a class="inline-flex items-center gap-1 whitespace-nowrap {link}" aria-label={accion + ': ' + fila.pieza}
											href={url({ aviso: fila.relacion_id, vincular: vincular ? '1' : null })}>{accion} <ChevronRight size={14} aria-hidden="true" /></a>
									</td>
								</tr>
							{/each}
						{/if}
					</tbody>
				</Table>
			</div>
			<div class="flex flex-wrap items-center justify-between gap-2 text-sm text-[color:var(--muted-foreground)]">
				<p>
					{#if ultima > 1}
						{(data.listado.pagina - 1) * data.listado.tamano + 1}–{Math.min(data.listado.pagina * data.listado.tamano, data.listado.total)} de
					{/if}
					{data.listado.total}
					{#if data.listado.total === 1}
						{vistaConjuntos ? 'obra' : data.obra ? 'pieza' : 'aviso'}
					{:else}
						{vistaConjuntos ? 'obras' : data.obra ? 'piezas' : 'avisos'}
					{/if}
				</p>
				{#if ultima > 1}
					<nav aria-label="Páginas de resultados" class="flex flex-wrap items-center gap-2">
						{#if data.listado.pagina > 1}
							<a class={botonPagina} href={urlPagina(data.listado.pagina - 1)}><ChevronLeft size={14} aria-hidden="true" /> Anterior</a>
						{/if}
						<span class="tabular-nums">Página {data.listado.pagina} de {ultima}</span>
						{#if data.listado.pagina < ultima}
							<a class={botonPagina} href={urlPagina(data.listado.pagina + 1)}>Siguiente <ChevronRight size={14} aria-hidden="true" /></a>
						{/if}
					</nav>
				{/if}
			</div>
		{:else}
			<p class="border border-[color:var(--border)] bg-white px-4 py-5 text-sm text-[color:var(--muted-foreground)]">
				{data.q || data.estado ? 'No hay resultados con estos filtros.' : data.vista === 'avisos'
					? 'No hay avisos pendientes.' : data.obra ? 'Esta obra todavía no tiene piezas aprobadas.' : 'Todavía no hay relaciones aprobadas.'}
			</p>
		{/if}
	{/if}
</section>
