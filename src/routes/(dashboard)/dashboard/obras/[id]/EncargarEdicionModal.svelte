<script lang="ts">
	import { enhance } from '$app/forms';
	import Button from '$lib/components/ui/button.svelte';
	import CheckDropdown from '$lib/components/ui/check-dropdown.svelte';

	let { tituloObra, editores, mensaje }: {
		tituloObra: string;
		editores?: { user_id: string; nombre_completo: string | null }[];
		mensaje?: string;
	} = $props();

	const tituloId = $props.id();
	const titulo = $derived(editores ? 'Encargar edición' : 'Elegir punto de partida');
	const opcionesEditor = $derived(
		(editores ?? []).map(({ user_id, nombre_completo }) => ({
			id: user_id,
			label: nombre_completo || 'Sin nombre'
		}))
	);
	let dialogo = $state<HTMLDialogElement>();
	let editorId = $state('');
	let modo = $state('');
	let guardando = $state(false);

	function duranteEnvio() {
		guardando = true;
		return async ({ update }: { update: () => Promise<void> }) => {
			try {
				await update();
			} finally {
				guardando = false;
			}
		};
	}
</script>

<Button variant="dark" onclick={() => dialogo?.showModal()}>{titulo}</Button>

<dialog
	bind:this={dialogo}
	aria-labelledby={tituloId}
	class="card m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg overflow-y-auto p-5 backdrop:bg-black/50"
	oncancel={(event) => { if (guardando) event.preventDefault(); }}
>
	<header class="mb-4">
		<h2 id={tituloId} class="text-lg font-semibold">{titulo}</h2>
		<p class="text-sm text-[color:var(--muted-foreground)]">{tituloObra}</p>
	</header>

	<form
		method="POST"
		action={editores ? '?/encargarEdicion' : '?/encargarEdicion&tab=anotacion-previa'}
		use:enhance={duranteEnvio}
		class="space-y-4"
	>
		{#if editores}
			<div class="form-field">
				<span class="form-label">Editor responsable</span>
				<CheckDropdown
					label="Editor responsable"
					items={opcionesEditor}
					multiple={false}
					compact
					search
					portal
					portalScrollBoundary="dialog"
					portalViewportPaddingPx={20}
					placeholder="Selecciona un editor"
					selectedIds={editorId ? [editorId] : []}
					disabled={guardando}
					onChange={(ids) => (editorId = ids[0] ?? '')}
				/>
				<input type="hidden" name="editor" value={editorId} />
			</div>
		{/if}

		<fieldset class="space-y-3" disabled={guardando}>
			<legend class="mb-2 text-sm font-medium">Punto de partida</legend>
			<label class="flex items-start gap-2 text-sm">
				<input class="mt-1 accent-[color:var(--primary)]" type="radio" name="modo" value="reutilizar" bind:group={modo} required />
				<span>
					Partir de la anotación previa
					<span class="block text-[color:var(--muted-foreground)]">Conserva las jornadas y secuencias. Las formas métricas quedan como propuestas para revisar.</span>
				</span>
			</label>
			<label class="flex items-start gap-2 text-sm">
				<input class="mt-1 accent-[color:var(--primary)]" type="radio" name="modo" value="desde_cero" bind:group={modo} />
				<span>
					Empezar desde cero
					<span class="block text-[color:var(--muted-foreground)]">La estructura estará vacía. El editor podrá consultar la anotación previa.</span>
				</span>
			</label>
		</fieldset>

		{#if mensaje}<p class="text-sm text-[color:var(--danger)]" role="alert">{mensaje}</p>{/if}

		<div class="flex flex-wrap justify-end gap-2">
			<Button variant="ghost" disabled={guardando} onclick={() => dialogo?.close()}>Cancelar</Button>
			<Button type="submit" loading={guardando} disabled={!modo || Boolean(editores && !editorId)}>
				{editores ? 'Encargar edición' : 'Guardar punto de partida'}
			</Button>
		</div>
	</form>
</dialog>
