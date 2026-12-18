<script lang="ts">
	import { goto, invalidateAll } from '$app/navigation';
	import { page } from '$app/state';
	import { X, ChevronLeft, ChevronRight } from 'lucide-svelte';
	import RelacionesTab from '$lib/components/editor/RelacionesTab.svelte';
	import MetricDisclosureIcon from '$lib/components/metrica/editor-v2/MetricDisclosureIcon.svelte';
	import Badge from '$lib/components/ui/badge.svelte';
	import Button from '$lib/components/ui/button.svelte';
	import Table from '$lib/components/ui/table.svelte';
	import TableSearch from '$lib/components/ui/table-search.svelte';
	import Tabs from '$lib/components/ui/tabs.svelte';
	import {
		etiquetaPosicion, RELACIONES_OBRAS_PATH,
		type FilaRelacionGestion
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
	const vistaConjuntos = $derived(data.vista === 'conjuntos');
	const filas = $derived((data.listado?.filas ?? []) as FilaRelacionGestion[]);
	const aviso = $derived(page.url.searchParams.get('aviso'));
	let dialogo = $state<HTMLDialogElement>();

	function abrir(id: string, vincular = false) {
		void goto(url({ aviso: id, vincular: vincular ? '1' : null }), {
			replaceState: true, noScroll: true, keepFocus: true
		});
	}

	function cerrar(actualizarListado = false) {
		dialogo?.close();
		void goto(url({ aviso: null, vincular: null }), {
			replaceState: true, noScroll: true, keepFocus: true, invalidateAll: actualizarListado
		});
	}

	function mostrar(nodo: HTMLDialogElement) {
		nodo.showModal();
		return { destroy: () => nodo.close() };
	}

	function actualizar(finalizado: boolean) {
		if (finalizado) cerrar(true);
		else void invalidateAll();
	}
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
	function cambiarVista(vista: string) {
		if (vista === data.vista) return;
		void goto(url({ vista, q: busqueda.trim(), estado: null, obra: null, pieza: null, pagina: null, paginaPiezas: null }), { keepFocus: true });
	}

	function urlBusqueda(texto: string, filtro: string) {
		return url({ q: texto, estado: filtro, pagina: null, obra: null, pieza: null, paginaPiezas: null });
	}

	function urlPagina(numero: number) {
		return url({ pagina: numero, obra: null });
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

{#snippet piezas(filasGrupo: FilaRelacionGestion[])}
	<ul class="divide-y divide-[color:var(--border)]">
		{#each filasGrupo as pieza (pieza.relacion_id)}
			<li class="grid items-baseline gap-1 px-4 py-3 text-sm sm:grid-cols-[10rem_1fr_auto] sm:gap-4">
				<span class="text-[color:var(--muted-foreground)]">{etiquetaPosicion(pieza.posicion, pieza.jornada)}{pieza.orden ? ' · Orden ' + pieza.orden : ''}</span>
				<span>{@render enlaceObra(pieza.pieza_id, pieza.pieza)}</span>
				<button class="inline-flex items-center gap-1 justify-self-start {link}" aria-haspopup="dialog"
					aria-label={'Ver relación con ' + pieza.pieza} onclick={() => abrir(pieza.relacion_id)}>
					Ver relación <ChevronRight size={14} aria-hidden="true" />
				</button>
			</li>
		{/each}
	</ul>
{/snippet}

<section class="space-y-4">
	<h1 class="font-display text-3xl text-[color:var(--gray-900)]">Relaciones entre obras</h1>
	<Tabs {tabs} active={data.vista} onChange={cambiarVista} />

		<form onsubmit={buscar} class="flex max-w-3xl flex-wrap items-center gap-2">
			<div class="w-full min-w-52 flex-1">
				<TableSearch bind:value={busqueda} label="Buscar por título de obra o pieza" />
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
			{#if vistaConjuntos}
				<div class="space-y-3">
					{#each data.conjuntos as grupo (grupo.principal_id)}
						<section class="border border-[color:var(--border)] bg-white">
							<h2 class="bg-[color:var(--muted)] px-4 py-2.5 text-sm font-semibold">
								{@render enlaceObra(grupo.principal_id, grupo.principal)}
							</h2>
							{#if grupo.filas.length === 1}
								{@render piezas(grupo.filas)}
							{:else}
								<details class="group/conjunto" open={Boolean(data.q) || grupo.principal_id === data.obra}>
									<summary class="flex cursor-pointer list-none items-center gap-2 px-4 py-2.5 text-sm [&::-webkit-details-marker]:hidden">
										<MetricDisclosureIcon class="group-open/conjunto:rotate-90" />
										Piezas relacionadas ({grupo.filas.length})
										{#if grupo.encontradas < grupo.piezas}
											<span class="text-xs">· {grupo.encontradas} {grupo.encontradas === 1 ? 'coincide' : 'coinciden'}</span>
										{/if}
									</summary>
									{@render piezas(grupo.filas)}
								</details>
							{/if}
						</section>
					{/each}
				</div>
			{:else}
			<div class="border border-[color:var(--border)] bg-white">
				<Table>
					<thead class="bg-[color:var(--muted)]">
						<tr>
							<th scope="col" class="px-3 py-2.5 sm:px-4">Pieza que acompaña</th>
							<th scope="col" class="hidden px-4 py-2.5 sm:table-cell">Obra principal</th>
							<th scope="col" class="hidden px-4 py-2.5 sm:table-cell">Posición</th>
							<th scope="col" class="hidden px-4 py-2.5 lg:table-cell">Estado</th>
							<th scope="col"><span class="sr-only">Acciones</span></th>
						</tr>
					</thead>
					<tbody class="divide-y divide-[color:var(--border)]">
							{#each filas as fila (fila.relacion_id)}
								{@const vincular = !fila.identificada}
								{@const accion = vincular ? 'Vincular ficha' : 'Revisar'}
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
										<button class="inline-flex items-center gap-1 whitespace-nowrap {link}" aria-label={accion + ': ' + fila.pieza}
											aria-haspopup="dialog" onclick={() => abrir(fila.relacion_id, vincular)}>{accion} <ChevronRight size={14} aria-hidden="true" /></button>
									</td>
								</tr>
							{/each}
					</tbody>
				</Table>
			</div>
			{/if}
			<div class="flex flex-wrap items-center justify-between gap-2 text-sm text-[color:var(--muted-foreground)]">
				<p>
					{#if ultima > 1}
						{(data.listado.pagina - 1) * data.listado.tamano + 1}–{Math.min(data.listado.pagina * data.listado.tamano, data.listado.total)} de
					{/if}
					{data.listado.total}
					{#if data.listado.total === 1}
						{vistaConjuntos ? 'obra' : 'aviso'}
					{:else}
						{vistaConjuntos ? 'obras' : 'avisos'}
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
					? 'No hay avisos pendientes.' : 'Todavía no hay relaciones aprobadas.'}
			</p>
		{/if}
</section>

{#if aviso}
	<dialog bind:this={dialogo} use:mostrar aria-label="Detalle de la relación"
		class="card fixed inset-0 !m-auto h-fit max-h-[90dvh] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto p-5 backdrop:bg-black/50"
		oncancel={(event) => { event.preventDefault(); cerrar(); }}>
		<button class="absolute top-4 right-4 rounded p-2 hover:bg-black/5" aria-label="Cerrar detalle" onclick={() => cerrar()}><X size={18} /></button>
		{#key aviso}
			<RelacionesTab relacionId={aviso} vincularInicial={page.url.searchParams.get('vincular') === '1'} alActualizar={actualizar} alCerrar={() => cerrar()} />
		{/key}
	</dialog>
{/if}
