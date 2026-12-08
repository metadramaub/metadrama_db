<script lang="ts">
	import type { ObraEditorial } from '$lib/types/obra-editorial.types';
	import { portal } from '$lib/actions/portal';
	import { onDestroy, tick, untrack } from 'svelte';
	import { Plus, Trash2 } from 'lucide-svelte';
	import type { Tables } from '$lib/types/database.types';
	import Button from '$lib/components/ui/button.svelte';
	import CheckDropdown from '$lib/components/ui/check-dropdown.svelte';
	import InternalCommentsPanel from '$lib/components/editor/InternalCommentsPanel.svelte';
	import FieldHelpTooltip from '$lib/components/ui/field-help-tooltip.svelte';
	import MarkdownEditorLite from '$lib/components/ui/markdown-editor-lite.svelte';
	import DatacionEditor from './DatacionEditor.svelte';
	import { datacionDeObra, type Datacion } from '$lib/dataciones';
	import {
		OBRA_EDICION_BASE_HELP,
		OBRA_EDICION_BASE_EJEMPLO_HTML,
		OBRA_FUENTE_FECHA_EJEMPLO_HTML,
		OBRA_REFERENCIAS_MULTIPLES_HELP
	} from '$lib/config/citation-examples';
	import { pushToast } from '$lib/stores/toast';
	import { markSaved, patchCurrentObra, setDirty, setSaving } from '$lib/stores/currentObra';
	import { displayTerm } from '$lib/utils/vocabulario';
	import type { ObraDatosPatchInput } from '$lib/utils/validators';

	type DatosObra = Pick<ObraEditorial, 'obra_id' | 'titulo' | 'variantes_titulo' | 'genero_id' | 'genero_literal' |
		'fecha_inicio_trad' | 'fecha_fin_trad' | 'fuente_fecha' | 'fecha_inicio_metadrama' |
		'fecha_fin_metadrama' | 'dataciones' | 'edicion'>;
	type OpcionGenero = Pick<Tables<'vocabularios'>, 'termino_id' | 'termino' | 'etiqueta'>;

	const props = $props<{
		obra: DatosObra;
		generoOptions: OpcionGenero[];
		saveRequestToken?: number;
		readOnly?: boolean;
		soloDatos?: boolean;
		canComment?: boolean;
		focusComentarioId?: string | null;
		commentsReloadKey?: string | number | null;
		alCambiarBorrador?: (datos: ObraDatosPatchInput) => void;
	}>();
	const idRotulo = $props.id();
	// La presencia del contrato nuevo distingue la copia migrada del despliegue anterior.
	const nuevoModelo = $derived(Array.isArray(props.obra.dataciones));

	type FormState = {
		titulo: string;
		variantes_titulo: string[];
		genero_id: string;
		genero_literal: string;
		fecha_inicio_trad: number | null;
		fecha_fin_trad: number | null;
		fuente_fecha: string | null;
		fecha_inicio_metadrama: number | null;
		fecha_fin_metadrama: number | null;
		dataciones: [referencia: Datacion, metrica: Datacion];
		edicion: string;
	};


	function toFormState(obra: DatosObra): FormState {
		return {
			titulo: obra.titulo ?? '',
			variantes_titulo: obra.variantes_titulo ?? [],
			genero_id: obra.genero_id ?? '',
			genero_literal: obra.genero_literal ?? '',
			fecha_inicio_trad: obra.fecha_inicio_trad,
			fecha_fin_trad: obra.fecha_fin_trad,
			fuente_fecha: obra.fuente_fecha,
			fecha_inicio_metadrama: obra.fecha_inicio_metadrama,
			fecha_fin_metadrama: obra.fecha_fin_metadrama,
			dataciones: [datacionDeObra(obra), datacionDeObra(obra, 'metrica')],
			edicion: obra.edicion ?? ''
		};
	}

	let form = $state<FormState>(untrack(() => toFormState(props.obra)));
	let hydratedObraId = $state(untrack(() => props.obra.obra_id));
	let datoParaEliminar = $state<number | 'rotulo' | null>(null);
	let mostrarRotulo = $state(false);
	let campoRotulo: HTMLInputElement | undefined = $state();
	let botonAbrirRotulo: HTMLButtonElement | undefined = $state();
	const esPiezaBreveInicial = $derived(
		props.generoOptions.some((genero: OpcionGenero) =>
			genero.termino_id === form.genero_id && genero.termino === 'pieza_breve_inicial'
		)
	);

	let timer: ReturnType<typeof setTimeout> | null = null;
	let savingNow = $state(false);
	let lastHandledSaveRequestToken = $state(untrack(() => props.saveRequestToken ?? 0));
	const generoDropdownItems = $derived(
		props.generoOptions.map((genero: OpcionGenero) => ({
			id: genero.termino_id,
			label: displayTerm(genero)
		}))
	);

	async function abrirRotulo() {
		mostrarRotulo = true;
		await tick();
		campoRotulo?.focus();
	}

	async function quitarRotulo() {
		mostrarRotulo = false;
		if (form.genero_literal) mutateField('genero_literal', '');
		await tick();
		(esPiezaBreveInicial ? campoRotulo : botonAbrirRotulo)?.focus();
	}

	function clearQueuedSave() {
		if (!timer) return;
		clearTimeout(timer);
		timer = null;
	}

	$effect(() => {
		const nextObraId = props.obra.obra_id;
		if (nextObraId === hydratedObraId) return;
		hydratedObraId = nextObraId;
		clearQueuedSave();
		savingNow = false;
		datoParaEliminar = null;
		mostrarRotulo = false;
		form = toFormState(props.obra);
		setSaving(false, 'datos');
		setDirty(false, 'datos');
	});

	$effect(() => {
		const nextToken = props.saveRequestToken ?? 0;
		if (nextToken <= lastHandledSaveRequestToken) return;
		lastHandledSaveRequestToken = nextToken;
		void save();
	});

	function mutateField<T extends keyof FormState>(key: T, value: FormState[T]) {
		if (props.readOnly) return;
		form = { ...form, [key]: value };
		queueSave();
	}

	function queueSave() {
		if (props.readOnly) return;
		if (props.alCambiarBorrador) {
			props.alCambiarBorrador({
				titulo: form.titulo,
				variantes_titulo: form.variantes_titulo,
				genero_id: form.genero_id || null,
				genero_literal: form.genero_literal,
				dataciones: form.dataciones
			});
			return;
		}
		setDirty(true, 'datos');
		clearQueuedSave();
		timer = setTimeout(() => save(), 10_000);
	}

	function addVariante() {
		if (props.readOnly) return;
		form = { ...form, variantes_titulo: [...form.variantes_titulo, ''] };
		queueSave();
	}

	function removeVariante(index: number) {
		if (props.readOnly) return;
		form = {
			...form,
			variantes_titulo: form.variantes_titulo.filter((_, idx) => idx !== index)
		};
		queueSave();
	}

	function confirmarEliminacion() {
		const dato = datoParaEliminar;
		datoParaEliminar = null;
		if (dato === 'rotulo') void quitarRotulo();
		else if (dato !== null) removeVariante(dato);
	}

	async function save() {
		if (props.readOnly || savingNow) return;
		savingNow = true;
		setSaving(true, 'datos');
		const requestPayload = {
			...form,
			edicion: props.soloDatos ? undefined : form.edicion,
			...(nuevoModelo ? {
				fecha_inicio_trad: undefined, fecha_fin_trad: undefined, fuente_fecha: undefined,
				fecha_inicio_metadrama: undefined, fecha_fin_metadrama: undefined
			} : { dataciones: undefined }),
			variantes_titulo: form.variantes_titulo.map((item) => item.trim()).filter(Boolean)
		};

		const response = await fetch(`/api/obras/${props.obra.obra_id}/datos`, {
			method: 'PATCH',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(requestPayload)
		});
		savingNow = false;

		if (!response.ok) {
			setSaving(false, 'datos');
			const body = await response.json().catch(() => ({}));
			const detail = Array.isArray(body?.details) ? body.details[0]?.message : null;
			pushToast('error', detail ?? body.message ?? 'No se pudieron guardar los datos de la obra');
			return;
		}

		const responsePayload = await response.json();
		patchCurrentObra(responsePayload.obra);
		pushToast('success', 'Guardado');
		markSaved('datos');
	}

	onDestroy(() => {
		clearQueuedSave();
	});
</script>

{#snippet papeleraDato(etiqueta: string, eliminar: () => void)}
	<button
		type="button"
		class="p-1 text-[color:var(--muted-foreground)] hover:text-[color:var(--danger)] disabled:opacity-40"
		aria-label={etiqueta}
		onclick={eliminar}
		disabled={props.readOnly}
	>
		<Trash2 size={16} aria-hidden="true" />
	</button>
{/snippet}

<section class="space-y-5">
	<div class="space-y-4">
		<h2 class="text-lg font-semibold">Datos de la obra</h2>

		<div class="grid gap-4 md:grid-cols-2">
			<label class="form-field">
				<span class="form-label">Título principal</span>
				<input
					class="w-full rounded-md border border-[color:var(--border)] px-3 py-2"
					disabled={props.readOnly}
					value={form.titulo}
					oninput={(event) => mutateField('titulo', event.currentTarget.value)}
				/>
			</label>

			<label class="form-field">
				<span class="form-label">Género</span>
				<CheckDropdown
					multiple={false}
					allowSingleClear={true}
					search={generoDropdownItems.length > 8}
					placeholder="Selecciona género"
					items={generoDropdownItems}
					disabled={props.readOnly}
					selectedIds={form.genero_id ? [form.genero_id] : []}
					onChange={(ids) => mutateField('genero_id', ids[0] ?? '')}
				/>
			</label>

			{#if (!props.readOnly && (esPiezaBreveInicial || mostrarRotulo)) || form.genero_literal}
				<div class="space-y-2 md:col-start-2">
					<div class="form-field">
						<div class="flex flex-wrap items-baseline gap-x-2">
							<label for={idRotulo} class="form-label">Rótulo literal del género <span class="font-normal">(opcional)</span></label>
							<a
								href="/dashboard/guia/paso-datos#genero-y-rotulo-literal"
								target="_blank"
								rel="noopener"
								class="text-xs text-[color:var(--muted-foreground)] underline underline-offset-2"
								aria-label="Ver guía sobre el rótulo literal (abre en una pestaña nueva)"
							>Ver guía</a>
						</div>
						<div class="flex items-center gap-2">
							<input
								id={idRotulo}
								bind:this={campoRotulo}
								class="w-full rounded-md border border-[color:var(--border)] px-3 py-2"
								disabled={props.readOnly}
								maxlength={2000}
								placeholder={props.readOnly ? undefined : 'Tal como aparece en la fuente'}
								value={form.genero_literal}
								oninput={(event) => {
									mostrarRotulo = true;
									mutateField('genero_literal', event.currentTarget.value);
								}}
							/>
							{#if !props.readOnly && (form.genero_literal || !esPiezaBreveInicial)}
								{@render papeleraDato(form.genero_literal ? 'Eliminar rótulo literal' : 'Cerrar campo del rótulo', () => {
									if (form.genero_literal) datoParaEliminar = 'rotulo';
									else void quitarRotulo();
								})}
							{/if}
						</div>
					</div>
					{#if esPiezaBreveInicial && !props.readOnly}
						<div class="flex flex-wrap gap-2">
							{#each ['Loa', 'Introito', 'Otro'] as rotulo}
								<button type="button" class="rounded-md border px-3 py-1 text-sm hover:bg-[color:var(--muted)]"
									onclick={() => {
										mutateField('genero_literal', rotulo === 'Otro' ? '' : rotulo);
										campoRotulo?.focus();
									}}>{rotulo}</button>
							{/each}
						</div>
					{/if}
				</div>
			{:else if !props.readOnly}
				<div class="md:col-start-2">
					<button type="button" bind:this={botonAbrirRotulo} class="inline-flex items-center gap-1 text-sm underline underline-offset-2"
						onclick={abrirRotulo}><Plus size={14} aria-hidden="true" />Añadir rótulo literal</button>
				</div>
			{/if}

			{#if !nuevoModelo}
			<label class="form-field">
				<span class="form-label">Fecha inicio tradicional</span>
				<input
					type="number"
					class="w-full rounded-md border border-[color:var(--border)] px-3 py-2"
					disabled={props.readOnly}
					value={form.fecha_inicio_trad ?? ''}
					oninput={(event) =>
						mutateField(
							'fecha_inicio_trad',
							event.currentTarget.value ? Number(event.currentTarget.value) : null
						)}
				/>
			</label>
			<label class="form-field">
				<span class="form-label">Fecha fin tradicional</span>
				<input
					type="number"
					class="w-full rounded-md border border-[color:var(--border)] px-3 py-2"
					disabled={props.readOnly}
					value={form.fecha_fin_trad ?? ''}
					oninput={(event) =>
						mutateField('fecha_fin_trad', event.currentTarget.value ? Number(event.currentTarget.value) : null)}
				/>
			</label>
			{/if}
		</div>

		{#if !nuevoModelo}
		<label class="form-field">
			<span class="form-label">
				<span class="form-label-with-help">
					Fuente bibliográfica para la fecha
					<FieldHelpTooltip
						text={OBRA_REFERENCIAS_MULTIPLES_HELP}
						label="Ayuda para referencias múltiples en fuente bibliográfica"
					/>
				</span>
			</span>
			<p class="form-help">Ejemplo de cita: {@html OBRA_FUENTE_FECHA_EJEMPLO_HTML}</p>
			<MarkdownEditorLite
				rows={3}
				class="mt-1"
				minHeightClass="min-h-28"
				value={form.fuente_fecha ?? ''}
				disabled={props.readOnly}
				onChange={(nextValue) => mutateField('fuente_fecha', nextValue || null)}
			/>
		</label>

		{/if}
		{#if nuevoModelo}
			<DatacionEditor
				value={form.dataciones[0]}
				disabled={props.readOnly}
				onChange={(value) => mutateField('dataciones', [value, form.dataciones[1]])}
			/>
		{/if}

		{#if !props.soloDatos}
		<label class="form-field">
			<span class="form-label">
				<span class="form-label-with-help">
					Edición base utilizada
					<FieldHelpTooltip
						text={OBRA_EDICION_BASE_HELP}
						label="Ayuda para referencias múltiples en edición base"
					/>
				</span>
			</span>
			<p class="form-help">Ejemplo de cita: {@html OBRA_EDICION_BASE_EJEMPLO_HTML}</p>
			<MarkdownEditorLite
				rows={4}
				class="mt-1"
				minHeightClass="min-h-32"
				value={form.edicion}
				disabled={props.readOnly}
				onChange={(nextValue) => mutateField('edicion', nextValue)}
			/>
		</label>
		{/if}

		<div>
			<div class="mb-3 flex items-center justify-between gap-3">
				<h3 class="text-sm font-semibold">Variantes de título</h3>
				<Button variant="secondary" class="gap-2" onclick={addVariante} disabled={props.readOnly}>
					<Plus size={16} />
					Añadir variante
				</Button>
			</div>
			<div class="border border-[color:var(--border)] bg-white">
				{#if form.variantes_titulo.length === 0}
					<p class="px-3 py-2 text-sm text-[color:var(--muted-foreground)]">No hay variantes añadidas.</p>
				{:else}
					{#each form.variantes_titulo as variante, idx}
						<div
							class="flex items-center gap-2 border-t border-[color:var(--border)] px-3 py-2 first:border-t-0"
						>
							<input
								class="w-full bg-transparent px-0 py-1 text-sm"
								disabled={props.readOnly}
								value={variante}
								oninput={(event) => {
									const updated = [...form.variantes_titulo];
									updated[idx] = event.currentTarget.value;
									mutateField('variantes_titulo', updated);
								}}
							/>
							{@render papeleraDato('Eliminar variante de título', () => (datoParaEliminar = idx))}
						</div>
					{/each}
				{/if}
			</div>
		</div>
	</div>

	{#if !props.soloDatos}
	<InternalCommentsPanel
		obraId={props.obra.obra_id}
		canComment={Boolean(props.canComment)}
		section="datos"
		focusComentarioId={props.focusComentarioId}
		reloadKey={props.commentsReloadKey}
		title="Comentarios internos sobre datos de la obra"
		emptyText="No hay comentarios internos sobre esta sección."
	/>
	{/if}

	{#if datoParaEliminar !== null}
		<div use:portal class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
			<div class="card w-full max-w-md p-5">
				<h3 class="text-lg font-semibold">Eliminar {datoParaEliminar === 'rotulo' ? 'rótulo literal' : 'variante de título'}</h3>
				<p class="mt-2 text-sm text-[color:var(--muted-foreground)]">Esta acción no se puede deshacer.</p>
				<div class="mt-4 flex justify-end gap-2">
					<Button variant="secondary" onclick={() => (datoParaEliminar = null)}>Cancelar</Button>
					<Button variant="danger" disabled={props.readOnly} onclick={confirmarEliminacion}
						>Eliminar</Button
					>
				</div>
			</div>
		</div>
	{/if}
</section>

