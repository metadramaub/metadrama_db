<script lang="ts">
	import type { AnotacionPrevia } from '$lib/server/anotacion-previa';
	import TablaAnotacionPrevia from './TablaAnotacionPrevia.svelte';

	let { obraId }: { obraId: string } = $props();
	let dialogo: HTMLDialogElement;
	let consulta = $state.raw<Promise<AnotacionPrevia> | null>(null);

	async function cargar(): Promise<AnotacionPrevia> {
		const respuesta = await fetch('/api/obras/' + obraId + '/anotacion-previa');
		if (!respuesta.ok) throw new Error();
		return respuesta.json();
	}

	function abrir() {
		consulta = cargar();
		dialogo.showModal();
	}
</script>

<button type="button" class="underline" aria-haspopup="dialog" onclick={abrir}>Consultar la anotación previa</button>
<dialog bind:this={dialogo} aria-labelledby="titulo-anotacion-previa"
	class="m-auto w-[min(70rem,95vw)] max-w-none overflow-hidden rounded-lg bg-[color:var(--background)] p-0 text-[color:var(--foreground)] shadow-xl backdrop:bg-black/40">
	<div class="flex max-h-[88dvh] flex-col">
		<header class="flex items-center justify-between border-b border-[color:var(--border)] px-5 py-3">
			<h2 id="titulo-anotacion-previa" class="text-lg font-semibold">Anotación previa</h2>
			<button type="button" class="px-3 py-1 text-xl" aria-label="Cerrar anotación previa" onclick={() => dialogo.close()}>×</button>
		</header>
		<div class="overflow-y-auto overscroll-contain p-5">
			{#if consulta}
				{#await consulta}
					<p role="status">Cargando anotación previa…</p>
				{:then referencia}
					<TablaAnotacionPrevia {referencia} />
				{:catch}
					<p role="alert">No se pudo cargar la anotación previa.</p>
					<button type="button" class="underline" onclick={() => (consulta = cargar())}>Reintentar</button>
				{/await}
			{/if}
		</div>
	</div>
</dialog>
