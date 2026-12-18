<script lang="ts">
	import TablaAnotacionPrevia from "./TablaAnotacionPrevia.svelte";
	import RelacionesTab from '$lib/components/editor/RelacionesTab.svelte';
	import EncargarEdicionModal from './EncargarEdicionModal.svelte';
	import FichaNormal from './FichaNormal.svelte';
	import SecuenciasBasicas from './SecuenciasBasicas.svelte';
	import MetadatosObra from './metadatos/MetadatosObra.svelte';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();
</script>

{#key data.obra.obra_id}
	{#if data.pantalla === 'normal'}
		<FichaNormal {data} />
	{:else if data.pantalla === 'relaciones'}
		<h1 class="mb-5 text-xl font-semibold">{data.obra.titulo}</h1>
		<RelacionesTab obra={data.obra} />
	{:else if data.pantalla === 'basica' && data.basica.puedeEditarMetadatos}
		<MetadatosObra {data} inicial={data.pestaña === 'basica' ? 'secuencias' : data.pestaña}>
			{#snippet acciones()}
				{#if data.pantalla === 'basica'}
					<EncargarEdicionModal tituloObra={data.obra.titulo} editores={data.editores} mensaje={form?.mensaje} />
				{/if}
			{/snippet}
			{#snippet secuencias()}
				{#if data.pantalla === 'basica'}<SecuenciasBasicas data={data.basica} />{/if}
			{/snippet}
		</MetadatosObra>
	{:else if data.pantalla === 'basica' || data.pantalla === 'referencia'}
		<section class="space-y-5">
			{#if data.pantalla === 'referencia'}
				<a href={'/dashboard/obras/' + data.obra.obra_id} class="text-sm underline">Volver a la obra</a>
			{/if}
			<h1 class="text-xl font-semibold">{data.obra.titulo}</h1>
			<div class="flex flex-wrap items-center justify-between gap-3">
				<h2 class="font-semibold">{data.pantalla === 'referencia' ? 'Anotación previa' : 'Ficha básica'}</h2>
				{#if data.pantalla === 'referencia' && data.puedePrepararEncargo}
					<EncargarEdicionModal tituloObra={data.obra.titulo} mensaje={form?.mensaje} />
				{/if}
			</div>
			{#if data.pantalla === 'basica'}
				{#if data.pestaña === 'relaciones'}
					<a href="?tab=basica" class="text-sm underline">Secuencias</a>
					<RelacionesTab obra={data.obra} />
				{:else}
					<a href="?tab=relaciones" class="text-sm underline">Relaciones</a>
					<SecuenciasBasicas data={data.basica} />
				{/if}
			{:else}
				<TablaAnotacionPrevia referencia={data.referencia} />
			{/if}
		</section>
	{/if}
{/key}
