<script lang="ts">
	import { ChevronDown, Plus } from 'lucide-svelte';
	import { tick } from 'svelte';
	import Badge from '$lib/components/ui/badge.svelte';
	import Button from '$lib/components/ui/button.svelte';
	import MarkdownEditorLite from '$lib/components/ui/markdown-editor-lite.svelte';
	import { renderMarkdown } from '$lib/utils/markdown';
	import {
		compararPosiciones, etiquetaPosicion, RELACIONES_OBRAS_PATH, type ObraCandidataRelacion,
		type PosicionRelacion, type RelacionEditorial, type RelacionesEditoriales
	} from '$lib/types/relaciones.types';

	const { obra, avisoInicial, relacionId, vincularInicial = false, alEliminar }: {
		obra?: { obra_id: string; titulo: string };
		avisoInicial?: string | null;
		relacionId?: string;
		vincularInicial?: boolean;
		alEliminar?: () => void;
	} = $props();
	type Borrador = {
		relacion_id?: string;
		actualizado_en?: string;
		obra_origen_id: string;
		obra_origen_titulo: string;
		otra_obra_id: string | null;
		otra_obra_titulo: string | null;
		referencia_obra: string;
		origen_acompana: boolean | undefined;
		posicion: PosicionRelacion | '';
		jornada: number | undefined;
		orden: number | undefined;
		fuente: string;
	};

	let panel = $state<RelacionesEditoriales | null>(null);
	let borrador = $state<Borrador | null>(null);
	let textoBusqueda = $state('');
	let candidatos = $state<ObraCandidataRelacion[]>([]);
	let buscando = $state(false);
	let mostrarReferencia = $state(false);
	let soloVinculo = $state(false);
	let ocupado = $state(false);
	let abierto = $state<string | null>(null);
	let mensaje = $state('');
	let tituloFormulario = $state<HTMLElement | null>(null);
	let error = $state('');
	let errorBusqueda = $state('');
	let duplicada = $state<string | null>(null);

	const pendientes = $derived(panel?.relaciones.filter((r) => !r.aprobado_en) ?? []);
	const aprobadas = $derived(panel?.relaciones.filter((r) => r.aprobado_en).sort(compararPosiciones) ?? []);
	const campo = 'h-9 min-w-0 border border-[color:var(--border)] bg-white px-2.5 text-sm focus-visible:outline focus-visible:outline-1 focus-visible:outline-[color:var(--primary)]';
	async function cargar(signal?: AbortSignal) {
		const params = new URLSearchParams();
		if (relacionId) params.set('aviso', relacionId);
		else if (obraId) params.set('obra', obraId);
		const response = await fetch('/api/relaciones?' + params, { signal });
		const data = await response.json();
		if (!response.ok) throw new Error(data.message ?? 'No se pudieron cargar las relaciones.');
		return data as RelacionesEditoriales;
	}

	let obraId = $derived(obra?.obra_id);
	$effect(() => {
		const inicial = avisoInicial;
		const vincular = vincularInicial;
		const controller = new AbortController();
		panel = null;
		error = '';
		void cargar(controller.signal).then((datos) => {
			if (controller.signal.aborted) return;
			panel = datos;
			abierto = inicial ?? null;
			const relacion = datos.relaciones[0];
			if (vincular && datos.gestor && relacion?.puede_editar && !relacion.otra_obra_id) {
				void abrir(relacion, true);
			}
		}).catch((fallo: Error) => {
			if (!controller.signal.aborted) error = fallo.message;
		});
		return () => controller.abort();
	});

	$effect(() => {
		const texto = textoBusqueda.trim();
		const origen = borrador?.obra_origen_id;
		const otra = borrador?.otra_obra_id;
		candidatos = [];
		errorBusqueda = '';
		buscando = false;
		if (!origen || otra || mostrarReferencia || texto.length < 2) return;
		const controller = new AbortController();
		buscando = true;
		const timer = setTimeout(async () => {
			try {
				const params = new URLSearchParams({ obra: origen, buscar: texto });
				const response = await fetch('/api/relaciones?' + params, { signal: controller.signal });
				const data = await response.json();
				if (!response.ok) throw new Error(data.message);
				if (!controller.signal.aborted) candidatos = data;
			} catch (fallo) {
				if (!controller.signal.aborted) errorBusqueda = fallo instanceof Error ? fallo.message : 'No se pudo buscar.';
			} finally {
				if (!controller.signal.aborted) buscando = false;
			}
		}, 250);
		return () => {
			clearTimeout(timer);
			controller.abort();
		};
	});

	async function abrir(relacion?: RelacionEditorial, vincular = false) {
		const id = relacion?.obra_origen_id ?? obra?.obra_id;
		const titulo = relacion?.obra_origen_titulo ?? obra?.titulo;
		if (!id || !titulo) return;
		textoBusqueda = vincular ? (relacion?.referencia_obra ?? '').slice(0, 200) : '';
		error = '';
		mensaje = '';
		duplicada = null;
		soloVinculo = vincular;
		mostrarReferencia = !vincular && Boolean(relacion?.referencia_obra && !relacion?.otra_obra_id);
		borrador = {
			relacion_id: relacion?.relacion_id,
			actualizado_en: relacion?.actualizado_en,
			obra_origen_id: id,
			obra_origen_titulo: titulo,
			otra_obra_id: relacion?.otra_obra_id ?? null,
			otra_obra_titulo: relacion?.otra_obra_titulo ?? null,
			referencia_obra: relacion?.referencia_obra ?? '',
			origen_acompana: relacion?.origen_acompana,
			posicion: relacion?.posicion ?? '',
			jornada: relacion?.jornada ?? undefined,
			orden: relacion?.orden ?? undefined,
			fuente: relacion?.fuente ?? ''
		};
		await tick();
		tituloFormulario?.focus();
	}

	function escribirReferencia() {
		if (!borrador) return;
		borrador.referencia_obra ||= textoBusqueda.trim();
		mostrarReferencia = true;
	}

	function elegir(candidata: ObraCandidataRelacion) {
		if (!borrador) return;
		borrador.otra_obra_id = candidata.obra_id;
		borrador.otra_obra_titulo = candidata.titulo;
		textoBusqueda = '';
	}

	async function ejecutar(datos: Record<string, unknown>) {
		if (ocupado) return;
		error = '';
		mensaje = '';
		duplicada = null;
		ocupado = true;
		try {
			const response = await fetch('/api/relaciones', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(datos)
			});
			const data = await response.json();
			if (!response.ok) {
				if (response.status === 409) panel = await cargar().catch(() => panel);
				throw new Error(data.details?.[0]?.message ?? data.message ?? 'No se pudo guardar.');
			}
			if (data.duplicada_id) {
				duplicada = data.duplicada_id;
				return;
			}
			const fueVinculo = soloVinculo;
			borrador = null;
			soloVinculo = false;
			if (datos.accion === 'eliminar' && relacionId && alEliminar) {
				alEliminar();
				return;
			}
			panel = await cargar();
			abierto = datos.accion === 'eliminar' ? null : data.relacion_id;
			switch (datos.accion) {
				case 'aprobar': mensaje = 'Relación aprobada.'; break;
				case 'retirar': mensaje = 'La relación vuelve a Avisos pendientes.'; break;
				case 'eliminar': mensaje = 'Aviso eliminado.'; break;
				case 'guardar': mensaje = fueVinculo ? 'Ficha vinculada. El aviso ya se puede aprobar.' : 'Aviso guardado, pendiente de revisión.'; break;
			}
		} catch (fallo) {
			error = fallo instanceof Error ? fallo.message : 'No se pudo guardar.';
		} finally {
			ocupado = false;
		}
	}

	function guardar(event: SubmitEvent) {
		event.preventDefault();
		if (soloVinculo && !borrador?.otra_obra_id) {
			error = 'Selecciona la ficha que quieres vincular.';
			return;
		}
		if (!borrador || borrador.origen_acompana === undefined) {
			error = 'Indica qué obra acompaña a cuál.';
			return;
		}
		const { obra_origen_titulo, otra_obra_titulo, ...datos } = borrador;
		void ejecutar({
			...datos,
			accion: 'guardar',
			jornada: datos.posicion === 'entre_jornadas' ? datos.jornada ?? null : null,
			orden: datos.orden ?? null
		});
	}

	function cambiar(accion: 'aprobar' | 'retirar' | 'eliminar', r: RelacionEditorial) {
		if (accion === 'eliminar' && !window.confirm('¿Eliminar este aviso de relación?')) return;
		void ejecutar({ accion, relacion_id: r.relacion_id, actualizado_en: r.actualizado_en });
	}

	function tituloOtra(r: RelacionEditorial) {
		return r.otra_obra_titulo ?? r.referencia_obra ?? 'Obra con acceso restringido';
	}

	function esPieza(r: RelacionEditorial) {
		return (r.obra_origen_id === obraId) === r.origen_acompana;
	}
</script>

{#snippet tituloObra(id: string | null, titulo: string)}
	{#if id && id !== obraId}
		<a href={'/dashboard/obras/' + id + '?tab=relaciones'} class="underline decoration-[color:var(--border)] underline-offset-2">{titulo}</a>
	{:else}
		<span>{titulo}</span>
	{/if}
{/snippet}

{#snippet detalle(r: RelacionEditorial)}
	<div class="space-y-3">
		<p class="text-sm font-semibold">
			{@render tituloObra(r.origen_acompana ? r.obra_origen_id : r.otra_obra_id,
				r.origen_acompana ? r.obra_origen_titulo ?? 'Obra con acceso restringido' : tituloOtra(r))}
			<span class="font-normal text-[color:var(--muted-foreground)]">acompaña a</span>
			{@render tituloObra(r.origen_acompana ? r.otra_obra_id : r.obra_origen_id,
				r.origen_acompana ? tituloOtra(r) : r.obra_origen_titulo ?? 'Obra con acceso restringido')}
		</p>
		<dl class="flex flex-wrap gap-x-6 gap-y-2 text-sm">
			<div><dt class="text-xs text-[color:var(--muted-foreground)]">Posición</dt><dd>{etiquetaPosicion(r.posicion, r.jornada)}</dd></div>
			{#if r.orden !== null}
				<div><dt class="text-xs text-[color:var(--muted-foreground)]">Orden documentado</dt><dd>{r.orden}</dd></div>
			{/if}
		</dl>
		<div class="break-words border-t border-[color:var(--border)] pt-3 text-sm leading-6">
			<p class="font-medium">Fuente</p>
			{@html renderMarkdown(r.fuente)}
		</div>
		{#if r.puede_editar || panel?.gestor}
			<div class="flex flex-wrap items-center gap-2 pt-1">
				{#if panel?.gestor}
					{#if r.aprobado_en}
						<Button variant="secondary" disabled={ocupado} onclick={() => cambiar('retirar', r)}>Retirar relación</Button>
					{:else if r.otra_obra_id}
						<Button variant="success" disabled={ocupado} onclick={() => cambiar('aprobar', r)}>Aprobar relación</Button>
					{:else}
						<Button variant="primary" disabled={ocupado} onclick={() => void abrir(r, true)}>Vincular ficha</Button>
					{/if}
				{/if}
				{#if r.puede_editar}
					<Button variant="secondary" disabled={ocupado} onclick={() => void abrir(r)}>Editar aviso</Button>
					<button type="button" class="ml-auto px-2 py-2 text-sm text-[color:var(--muted-foreground)] underline underline-offset-2 hover:text-[color:var(--danger)] disabled:opacity-50"
						disabled={ocupado} onclick={() => cambiar('eliminar', r)}>Eliminar aviso</button>
				{/if}
			</div>
		{/if}
	</div>
{/snippet}

{#snippet fila(r: RelacionEditorial)}
	{@const expandida = abierto === r.relacion_id}
	{@const alOtroLado = r.obra_origen_id === obraId ? tituloOtra(r) : r.obra_origen_titulo ?? 'Obra con acceso restringido'}
	<li id={'relacion-' + r.relacion_id}>
		<div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
			<div class="min-w-0">
				<p class="break-words text-sm font-medium">{alOtroLado}</p>
				<div class="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[color:var(--muted-foreground)]">
					<span>{esPieza(r) ? 'Obra a la que acompaña' : 'Acompaña a esta obra'}</span>
					<span>{etiquetaPosicion(r.posicion, r.jornada)}</span>
					{#if !r.aprobado_en && !r.otra_obra_id}<Badge tone="warning">Falta vincular ficha</Badge>{/if}
				</div>
			</div>
			<button type="button" class="inline-flex items-center gap-1 py-1 text-sm underline underline-offset-4"
				aria-expanded={expandida} aria-controls={'detalle-' + r.relacion_id}
				aria-label={(r.aprobado_en ? 'Ver relación con ' : 'Ver aviso de ') + alOtroLado}
				onclick={() => (abierto = expandida ? null : r.relacion_id)}>
				{r.aprobado_en ? 'Ver relación' : 'Ver aviso'}
				<ChevronDown size={14} class={expandida ? 'rotate-180' : ''} aria-hidden="true" />
			</button>
		</div>
		<div id={'detalle-' + r.relacion_id} hidden={!expandida} class="border-t border-[color:var(--border)] bg-[color:var(--muted)] p-4">
			{#if expandida}{@render detalle(r)}{/if}
		</div>
	</li>
{/snippet}

<section class="space-y-5">
	{#if obra}
		<div class="flex flex-wrap items-center justify-between gap-3">
			<h2 class="text-lg font-semibold">Relaciones</h2>
			{#if panel?.puede_proponer && !borrador}
				<Button variant="secondary" onclick={() => void abrir()}><Plus size={16} aria-hidden="true" />Añadir aviso de relación</Button>
			{/if}
		</div>
	{/if}
	{#if error}<p role="alert" class="text-sm text-[color:var(--danger)]">{error}</p>{/if}
	{#if mensaje}<p role="status" class="text-sm font-medium">{mensaje}</p>{/if}
	{#if duplicada}
		<div class="flex flex-wrap items-center gap-2 text-sm" role="status">
			<p>Estas obras ya tienen una relación aprobada.</p>
			{#if panel?.relaciones.some((r) => r.relacion_id === duplicada)}
				<button type="button" class="underline" onclick={() => { abierto = duplicada; }}>Ver relación aprobada</button>
			{:else}
				<a class="underline" href={RELACIONES_OBRAS_PATH + '?vista=conjuntos&aviso=' + duplicada}>Ver relación aprobada</a>
			{/if}
		</div>
	{/if}
	{#if borrador}
		{@const otra = borrador.otra_obra_titulo || borrador.referencia_obra || 'La otra obra'}
		<form onsubmit={guardar} class="card max-w-3xl space-y-5 p-4 sm:p-5">
			<h3 class="text-base font-semibold" tabindex="-1" bind:this={tituloFormulario}>
				{soloVinculo ? 'Vincular la ficha que falta' : borrador.relacion_id ? 'Editar aviso de relación' : 'Añadir aviso de relación'}
			</h3>
			{#if soloVinculo}
				<div class="space-y-2 border-l-2 border-[color:var(--border)] pl-3 text-sm">
					<div>
						<p class="text-xs text-[color:var(--muted-foreground)]">Título anotado en el aviso</p>
						<p class="font-semibold">{borrador.referencia_obra}</p>
					</div>
					<div class="break-words">
						<p class="text-xs text-[color:var(--muted-foreground)]">Fuente</p>
						{@html renderMarkdown(borrador.fuente)}
					</div>
				</div>
			{/if}
			<div class="space-y-2">
				{#if borrador.otra_obra_id}
					<div class="rounded-sm border border-[color:var(--border)] bg-[color:var(--muted)] p-3">
						<p class="mb-1 text-xs text-[color:var(--muted-foreground)]">Ficha seleccionada</p>
						<div class="flex flex-wrap items-baseline justify-between gap-2">
							<p class="text-sm font-semibold">{borrador.otra_obra_titulo}</p>
							<button type="button" class="text-sm underline underline-offset-2" onclick={() => {
								if (borrador) { borrador.otra_obra_id = null; borrador.otra_obra_titulo = null; }
							}}>Cambiar ficha</button>
						</div>
					</div>
				{:else if mostrarReferencia}
					<label class="form-field">
						<span class="form-label">Título o referencia de la obra sin ficha</span>
						<input class={campo + ' w-full'} bind:value={borrador.referencia_obra} maxlength={2000} required />
					</label>
					<button type="button" class="text-sm underline underline-offset-2" onclick={() => (mostrarReferencia = false)}>Buscar una ficha existente</button>
				{:else}
					<label class="form-field">
						<span class="form-label">Buscar la otra obra por título</span>
						<input class={campo + ' w-full'} bind:value={textoBusqueda} maxlength={200} autocomplete="off"
							onkeydown={(event) => { if (event.key === 'Enter') event.preventDefault(); }} />
					</label>
					{#if buscando}
						<p role="status" class="text-sm">Buscando…</p>
					{:else if errorBusqueda}
						<p role="alert" class="text-sm text-[color:var(--danger)]">{errorBusqueda}</p>
					{:else if candidatos.length}
						<ul class="max-h-60 divide-y overflow-y-auto border border-[color:var(--border)]">
							{#each candidatos as candidata (candidata.obra_id)}
								<li>
									<button type="button" class="block w-full px-3 py-2 text-left text-sm hover:bg-[color:var(--muted)]" onclick={() => elegir(candidata)}>
										<span class="block font-medium">{candidata.titulo}</span>
										{#if candidata.autores.length || candidata.genero}
											<span class="block text-xs text-[color:var(--muted-foreground)]">{[candidata.autores.join(', '), candidata.genero].filter(Boolean).join(' · ')}</span>
										{/if}
									</button>
								</li>
							{/each}
						</ul>
					{:else if textoBusqueda.trim().length >= 2}
						<p class="text-sm text-[color:var(--muted-foreground)]">No se encontraron obras.</p>
					{/if}
					{#if soloVinculo}
						{#if !buscando && !errorBusqueda && !candidatos.length}
							<a href="/dashboard/obras" target="_blank" rel="noopener" class="block text-sm underline underline-offset-2">Abrir Obras para crear la ficha</a>
						{/if}
					{:else}
						<button type="button" class="text-sm underline underline-offset-2" onclick={escribirReferencia}>Anotar una obra sin ficha</button>
					{/if}
				{/if}
			</div>
			{#if !soloVinculo && (mostrarReferencia || borrador.otra_obra_id)}
				<fieldset class="space-y-2">
					<legend class="form-label">¿Qué pieza acompaña a cuál?</legend>
					<label class="flex items-start gap-2 text-sm">
						<input type="radio" name="direccion" value={true} bind:group={borrador.origen_acompana} required />
						<span><strong class="font-medium">{borrador.obra_origen_titulo}</strong> acompaña a {otra}</span>
					</label>
					<label class="flex items-start gap-2 text-sm">
						<input type="radio" name="direccion" value={false} bind:group={borrador.origen_acompana} />
						<span><strong class="font-medium">{otra}</strong> acompaña a {borrador.obra_origen_titulo}</span>
					</label>
				</fieldset>
				<div class="flex flex-wrap gap-4">
					<label class="form-field">
						<span class="form-label">Posición de la pieza que acompaña</span>
						<select class={campo + ' w-full'} bind:value={borrador.posicion} required>
							<option value="">Selecciona la posición</option>
							<option value="antes">Antes</option>
							<option value="entre_jornadas">Entre jornadas</option>
							<option value="al_final">Al final</option>
						</select>
					</label>
					{#if borrador.posicion === 'entre_jornadas'}
						<label class="form-field">
							<span class="form-label">Después de la jornada</span>
							<input class={campo + ' w-32'} type="number" min="1" step="1" bind:value={borrador.jornada} required />
						</label>
					{/if}
				</div>
				<details open={borrador.orden !== undefined} class="group space-y-2">
					<summary class="flex w-fit cursor-pointer list-none items-center gap-1.5 text-sm [&::-webkit-details-marker]:hidden">
						Orden si hay varias piezas en esa posición
						<ChevronDown size={14} class="transition-transform group-open:rotate-180" aria-hidden="true" />
					</summary>
					<label class="form-field">
						<span class="form-label">Orden documentado (opcional)</span>
						<input class={campo + ' w-32'} type="number" min="1" step="1" bind:value={borrador.orden} />
					</label>
				</details>
				<div class="form-field">
					<span class="form-label">Indicar fuente o referencia</span>
					<p class="mb-2 text-sm text-[color:var(--muted-foreground)]">Cita el testimonio con página, folio o versos si los conoces. Este texto se mostrará en la ficha pública.</p>
					<MarkdownEditorLite rows={3} ariaLabel="Indicar fuente o referencia" value={borrador.fuente}
						onChange={(fuente) => { if (borrador) borrador.fuente = fuente; }} />
				</div>
			{/if}
			<div class="flex flex-wrap gap-2">
				{#if soloVinculo ? borrador.otra_obra_id : mostrarReferencia || borrador.otra_obra_id}
					<Button type="submit" loading={ocupado}>{soloVinculo ? 'Guardar vínculo' : 'Guardar aviso'}</Button>
				{/if}
				<Button variant="secondary" disabled={ocupado} onclick={() => { borrador = null; soloVinculo = false; error = ''; }}>Cancelar</Button>
			</div>
		</form>
	{:else if panel}
		{#if relacionId}
			{#each panel.relaciones as r (r.relacion_id)}
				<div class="card space-y-4 p-4 sm:p-5">
					<h2 class="text-lg font-semibold">{r.aprobado_en ? 'Relación aprobada' : 'Aviso de relación pendiente'}</h2>
					{@render detalle(r)}
				</div>
			{/each}
		{:else}
			<h3 class="text-sm font-semibold">Avisos pendientes</h3>
			{#if pendientes.length}
				<ul class="divide-y divide-[color:var(--border)] border border-[color:var(--border)] bg-white">{#each pendientes as r (r.relacion_id)}{@render fila(r)}{/each}</ul>
			{:else}
				<p class="text-sm text-[color:var(--muted-foreground)]">No hay avisos pendientes.</p>
			{/if}
			<h3 class="text-sm font-semibold">Relaciones aprobadas</h3>
			{#if !aprobadas.length}
				<p class="text-sm text-[color:var(--muted-foreground)]">No hay relaciones aprobadas.</p>
			{:else}
				<ul class="divide-y divide-[color:var(--border)] border border-[color:var(--border)] bg-white">{#each aprobadas as r (r.relacion_id)}{@render fila(r)}{/each}</ul>
			{/if}
		{/if}
	{:else if !error}
		<p role="status" class="text-sm">Cargando relaciones…</p>
	{/if}
</section>
