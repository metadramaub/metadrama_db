<script lang="ts">
	import { pushToast } from '$lib/stores/toast';
	import { ChevronDown, CircleCheck, Clock, Plus, Undo2 } from 'lucide-svelte';
	import { tick } from 'svelte';
	import Badge from '$lib/components/ui/badge.svelte';
	import Button from '$lib/components/ui/button.svelte';
	import FieldHelpTooltip from '$lib/components/ui/field-help-tooltip.svelte';
	import MarkdownEditorLite from '$lib/components/ui/markdown-editor-lite.svelte';
	import { renderMarkdown } from '$lib/utils/markdown';
	import {
		compararPosiciones, etiquetaPosicion, frasePosicionRelacion, RELACIONES_OBRAS_PATH, type ObraCandidataRelacion,
		type PosicionRelacion, type RelacionEditorial, type RelacionesEditoriales
	} from '$lib/types/relaciones.types';

	const { obra, avisoInicial, relacionId, vincularInicial = false, alActualizar, alCerrar }: {
		obra?: { obra_id: string; titulo: string };
		avisoInicial?: string | null;
		relacionId?: string;
		vincularInicial?: boolean;
		alCerrar?: () => void;
		alActualizar?: (finalizado: boolean) => void;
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
	let escribiendoTitulo = $state(false);
	let soloVinculo = $state(false);
	let ocupado = $state(false);
	let abierto = $state<string | null>(null);
	let mensaje = $state('');
	const tituloFormularioId = $props.id();
	let dialogo = $state<HTMLDialogElement>();
	let campoTitulo = $state<HTMLInputElement>();
	let campoBusqueda = $state<HTMLInputElement>();
	let error = $state('');
	let errorBusqueda = $state('');
	let duplicada = $state<string | null>(null);

	const pendientes = $derived(panel?.relaciones.filter((r) => !r.aprobado_en) ?? []);
	const aprobadas = $derived(panel?.relaciones.filter((r) => r.aprobado_en).sort(compararPosiciones) ?? []);
	const tituloOtraObra = $derived(borrador?.otra_obra_titulo ?? (escribiendoTitulo ? borrador?.referencia_obra.trim() : ''));
	const tituloReferencia = $derived(borrador?.origen_acompana === undefined ? undefined
		: borrador.origen_acompana ? tituloOtraObra : borrador.obra_origen_titulo);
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
		if (!origen || otra || escribiendoTitulo || texto.length < 2) return;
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
		escribiendoTitulo = !vincular && Boolean(relacion?.referencia_obra && !relacion?.otra_obra_id);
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
		dialogo?.showModal();
	}

	async function escribirTitulo() {
		if (!borrador) return;
		borrador.referencia_obra = textoBusqueda.trim();
		escribiendoTitulo = true;
		await tick();
		campoTitulo?.focus();
	}

	async function volverABuscar() {
		escribiendoTitulo = false;
		await tick();
		campoBusqueda?.focus();
	}

	function cerrarFormulario() {
		dialogo?.close();
		borrador = null;
		soloVinculo = false;
		error = '';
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
			cerrarFormulario();
			switch (datos.accion) {
				case 'aprobar': mensaje = 'Relación aprobada.'; break;
				case 'retirar': mensaje = 'La relación vuelve a Avisos pendientes.'; break;
				case 'eliminar': mensaje = 'Aviso eliminado.'; break;
				case 'guardar':
					if (fueVinculo) mensaje = 'Ficha vinculada. El aviso ya se puede aprobar.';
					else pushToast('success', 'Aviso guardado, pendiente de revisión.');
					break;
			}
			if (alActualizar && datos.accion !== 'guardar') {
				pushToast('success', mensaje);
				alActualizar(true);
				return;
			}
			alActualizar?.(false);
			panel = await cargar();
			abierto = datos.accion === 'eliminar' ? null : data.relacion_id;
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
			error = 'Selecciona con qué obra empieza la frase.';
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

{#snippet evento(etiqueta: string, nombre: string | null | undefined, fecha: string)}
	<div class="grid gap-x-4 sm:grid-cols-[7rem_1fr_auto]">
		<dt class="text-[color:var(--muted-foreground)]">{etiqueta}</dt>
		<dd class="break-words font-medium">{nombre || 'Sin identificar'}</dd>
		<dd class="text-[color:var(--muted-foreground)] tabular-nums">
			<time datetime={fecha}>{new Date(fecha).toLocaleString('es-ES', {
				dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Madrid'
			})}</time>
		</dd>
	</div>
{/snippet}

{#snippet detalle(r: RelacionEditorial)}
	<div class={relacionId ? 'space-y-5' : 'space-y-3'}>
		<p class={relacionId ? 'break-words text-base leading-7 font-semibold' : 'text-sm font-semibold'}>
			{@render tituloObra(r.origen_acompana ? r.obra_origen_id : r.otra_obra_id,
				r.origen_acompana ? r.obra_origen_titulo ?? 'Obra con acceso restringido' : tituloOtra(r))}
			<span class="font-normal text-[color:var(--muted-foreground)]">
				se sitúa {frasePosicionRelacion(r)}
			</span>
			{@render tituloObra(r.origen_acompana ? r.otra_obra_id : r.obra_origen_id,
				r.origen_acompana ? tituloOtra(r) : r.obra_origen_titulo ?? 'Obra con acceso restringido')}
		</p>
		{#if r.orden !== null}
			<dl class="text-sm">
				<dt class="text-xs text-[color:var(--muted-foreground)]">Orden documentado</dt>
				<dd>{r.orden}</dd>
			</dl>
		{/if}
		<div class={relacionId ? 'break-words border-l-2 border-[color:var(--border)] pl-4 text-sm leading-6' : 'break-words border-t border-[color:var(--border)] pt-3 text-sm leading-6'}>
			<p class="font-medium">Fuente</p>
			{@html renderMarkdown(r.fuente)}
		</div>
		{#if panel?.gestor}
			<dl class="space-y-2 border-t border-[color:var(--border)] pt-4 text-sm">
				{@render evento('Registro', r.registrado_por_nombre, r.creado_en)}
				{#if r.aprobado_en}
					{@render evento('Aprobación', r.aprobado_por_nombre, r.aprobado_en)}
				{/if}
			</dl>
		{/if}
		{#if r.puede_editar || panel?.gestor}
			<div class={relacionId ? 'flex flex-wrap items-center gap-2 border-t border-[color:var(--border)] pt-4' : 'flex flex-wrap items-center gap-2 pt-1'}>
				{#if panel?.gestor}
					{#if r.aprobado_en}
						<button type="button" class="inline-flex items-center gap-2 py-2 text-sm text-[color:var(--muted-foreground)] hover:text-[color:var(--danger)] disabled:opacity-50"
							disabled={ocupado} onclick={() => cambiar('retirar', r)}>
							<Undo2 size={16} aria-hidden="true" /> Retirar relación
						</button>
						{#if alCerrar}
							<div class="ml-auto"><Button variant="secondary" onclick={alCerrar}>Cerrar</Button></div>
						{/if}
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

<section class={obra ? "space-y-5" : "space-y-0"}>
	{#if obra}
		<div class="flex flex-wrap items-start justify-between gap-3">
			<div class="space-y-1">
				<h2 class="text-lg font-semibold">Relaciones</h2>
				<p class="text-sm text-[color:var(--muted-foreground)]">Aquí puedes indicar qué otras obras aparecen junto a esta en una fuente, por ejemplo una comedia y su loa.</p>
			</div>
			{#if panel?.puede_proponer}
				<Button variant="secondary" onclick={() => void abrir()}><Plus size={16} aria-hidden="true" />Añadir aviso de relación</Button>
			{/if}
		</div>
	{/if}
	{#if error && !borrador}<p role="alert" class="text-sm text-[color:var(--danger)]">{error}</p>{/if}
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
	<dialog bind:this={dialogo} aria-labelledby={tituloFormularioId}
		class="card fixed inset-0 !m-auto h-fit max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto p-5 backdrop:bg-black/50 sm:p-6"
		oncancel={(event) => {
			event.preventDefault();
			if (!ocupado) cerrarFormulario();
		}}>
		{#if borrador}
			<form onsubmit={guardar} class="space-y-5" aria-busy={ocupado}>
				<header>
					<h3 id={tituloFormularioId} class="text-lg font-semibold">{soloVinculo ? 'Vincular la ficha que falta' : borrador.relacion_id ? 'Editar aviso de relación' : 'Añadir aviso de relación'}</h3>
					<p class="text-sm text-[color:var(--muted-foreground)]">{borrador.obra_origen_titulo}</p>
				</header>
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
							<p class="mb-1 text-xs text-[color:var(--muted-foreground)]">Obra seleccionada</p>
							<div class="flex flex-wrap items-baseline justify-between gap-2">
								<p class="text-sm font-semibold">{borrador.otra_obra_titulo}</p>
								<button type="button" class="text-sm underline underline-offset-2" onclick={() => {
									if (borrador) { borrador.otra_obra_id = null; borrador.otra_obra_titulo = null; }
								}}>Cambiar obra</button>
							</div>
						</div>
					{:else if escribiendoTitulo}
						<label class="form-field">
							<span class="form-label">Título de la obra</span>
							<input class={campo + ' w-full'} bind:this={campoTitulo} bind:value={borrador.referencia_obra} maxlength={2000} required />
						</label>
						<button type="button" class="text-sm underline underline-offset-2" onclick={() => void volverABuscar()}>Volver a buscar</button>
					{:else}
						<label class="form-field">
							<span class="form-label">Buscar la otra obra por título</span>
							<input class={campo + ' w-full'} bind:this={campoBusqueda} bind:value={textoBusqueda} maxlength={200} autocomplete="off"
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
							<p class="text-sm text-[color:var(--muted-foreground)]">No se encontraron obras con ese título.</p>
							{#if !soloVinculo}
								<Button variant="secondary" onclick={() => void escribirTitulo()}>Continuar con este título</Button>
							{/if}
						{/if}
						{#if soloVinculo && !buscando && !errorBusqueda && !candidatos.length}
							<a href="/dashboard/obras" target="_blank" rel="noopener" class="block text-sm underline underline-offset-2">Abrir Obras para crear la ficha</a>
						{/if}
					{/if}
				</div>
				{#if !soloVinculo && tituloOtraObra}
					<fieldset class="space-y-2">
						<legend class="form-label">¿Cómo se sitúa una obra respecto de la otra?</legend>
						<div class="flex flex-wrap items-baseline gap-x-2 gap-y-2 text-sm">
							<select class={campo + ' max-w-full italic'} aria-label="Obra que se sitúa" bind:value={borrador.origen_acompana} required>
								<option value={undefined} disabled>Selecciona una obra</option>
								<option value={false}>{tituloOtraObra}</option>
								<option value={true}>{borrador.obra_origen_titulo}</option>
							</select>
							<select class={campo + ' max-w-full'} aria-label="Posición respecto de la otra obra"
								bind:value={borrador.posicion} disabled={!tituloReferencia} required>
								<option value="" disabled>Selecciona la posición</option>
								<option value="antes">antes de</option>
								<option value="entre_jornadas">entre</option>
								<option value="al_final">al final de</option>
							</select>
							{#if tituloReferencia && borrador.posicion === 'entre_jornadas'}
								<span class="inline-flex max-w-full flex-wrap items-baseline gap-x-2 gap-y-2">
									<span>la jornada</span>
									<input class={campo + ' w-[4.75rem]'} aria-label="Número de la primera jornada del intervalo"
										type="number" min="1" max="2147483647" step="1" bind:value={borrador.jornada} required />
									<span>y la {borrador.jornada && borrador.jornada > 0 ? borrador.jornada + 1 : 'siguiente'} de</span>
								</span>
							{/if}
							{#if tituloReferencia}<cite class="min-w-0 break-words font-medium italic">{tituloReferencia}</cite>{/if}
						</div>
					</fieldset>
					<div class="form-field">
						<span class="form-label form-label-with-help">
							Fuente de la relación
							<FieldHelpTooltip text="Cuando la relación se muestre en la ficha pública, se publicará esta fuente tal como la escribas."
								label="Ayuda sobre la fuente de la relación" />
						</span>
						<MarkdownEditorLite rows={3} ariaLabel="Fuente de la relación" value={borrador.fuente}
							onChange={(fuente) => { if (borrador) borrador.fuente = fuente; }} />
					</div>
				{/if}
				{#if error}<p role="alert" class="text-sm text-[color:var(--danger)]">{error}</p>{/if}
				<div class="flex flex-wrap justify-end gap-2">
					<Button variant="ghost" disabled={ocupado} onclick={cerrarFormulario}>Cancelar</Button>
					{#if soloVinculo ? borrador.otra_obra_id : tituloOtraObra}
						<Button type="submit" loading={ocupado}>{soloVinculo ? 'Guardar vínculo' : 'Guardar aviso'}</Button>
					{/if}
				</div>
			</form>
		{/if}
	</dialog>
	{#if panel}
		{#if relacionId}
			{#each panel.relaciones as r (r.relacion_id)}
				<div class="space-y-4">
					<h2 class="flex items-center gap-2 border-b border-[color:var(--border)] pr-9 pb-4 text-lg font-semibold">
						{#if r.aprobado_en}
							<CircleCheck size={20} class="shrink-0 text-emerald-600" aria-hidden="true" /> Relación aprobada
						{:else}
							<Clock size={20} class="shrink-0 text-amber-600" aria-hidden="true" /> Aviso pendiente
						{/if}
					</h2>
					{@render detalle(r)}
				</div>
			{/each}
		{:else}
			{#if panel.gestor || pendientes.length}
				<h3 class="text-sm font-semibold">{panel.gestor ? 'Avisos pendientes' : 'Avisos pendientes de revisión'}</h3>
			{/if}
			{#if pendientes.length}
				<ul class="divide-y divide-[color:var(--border)] border border-[color:var(--border)] bg-white">{#each pendientes as r (r.relacion_id)}{@render fila(r)}{/each}</ul>
			{:else if panel.gestor}
				<p class="text-sm text-[color:var(--muted-foreground)]">No hay avisos pendientes.</p>
			{/if}
			{#if panel.gestor || aprobadas.length}
				<h3 class="text-sm font-semibold">Relaciones aprobadas</h3>
			{/if}
			{#if aprobadas.length}
				<ul class="divide-y divide-[color:var(--border)] border border-[color:var(--border)] bg-white">{#each aprobadas as r (r.relacion_id)}{@render fila(r)}{/each}</ul>
			{:else if panel.gestor}
				<p class="text-sm text-[color:var(--muted-foreground)]">No hay relaciones aprobadas.</p>
			{/if}
		{/if}
	{:else if !error}
		<p role="status" class="text-sm">Cargando relaciones…</p>
	{/if}
</section>
