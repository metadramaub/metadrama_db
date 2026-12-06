<script lang="ts">
	import { tick } from 'svelte';

	type OpcionDeRima = { notacion: string; etiqueta: string };

	const props = $props<{
		id: string;
		opciones: OpcionDeRima[];
		valor?: string | null;
		rimaComun?: string;
		alCambiar: (valor: string | null) => void;
		alConfirmar: () => void;
	}>();

	const ESCRITO = 'escrito';
	let escribiendo = $state(false);
	let campoEscrito = $state<HTMLInputElement | null>(null);
	const tieneOpciones = $derived(props.opciones.length > 0);
	const seleccion = $derived(
		escribiendo || (props.valor && !props.opciones.some(({ notacion }: OpcionDeRima) => notacion === props.valor))
			? ESCRITO
			: (props.valor ?? '')
	);

	async function elegir(valor: string) {
		escribiendo = valor === ESCRITO;
		if (escribiendo) {
			await tick();
			campoEscrito?.focus();
			return;
		}
		props.alCambiar(valor || null);
		props.alConfirmar();
	}
</script>

<div class="space-y-2 sm:col-span-2 xl:col-span-6">
	{#if tieneOpciones}
		<label class="form-field">
			<span class="form-label">Esquema de rima del tramo</span>
			<select
				id={props.id}
				class="h-10 w-full max-w-sm border border-[color:var(--border)] bg-white px-3 text-sm"
				value={seleccion}
				onchange={(event) => elegir(event.currentTarget.value)}
			>
				<option value="">{props.rimaComun ? `Rima común (${props.rimaComun})` : 'Sin precisar'}</option>
				{#each props.opciones as { notacion, etiqueta } (notacion)}
					<option value={notacion} title={etiqueta}>{notacion}</option>
				{/each}
				<option value={ESCRITO}>Rima de otra manera…</option>
			</select>
		</label>
	{/if}
	{#if !tieneOpciones || seleccion === ESCRITO}
		<label class="form-field">
			<span class="form-label">{tieneOpciones ? 'Escribe el esquema de rima' : 'Esquema de rima del tramo'}</span>
			<input
				bind:this={campoEscrito}
				id={tieneOpciones ? `${props.id}-escrito` : props.id}
				type="text"
				class="h-10 w-full max-w-sm border border-[color:var(--border)] bg-white px-3 font-mono text-sm"
				value={props.valor ?? ''}
				placeholder={props.rimaComun}
				aria-describedby={`${props.id}-ayuda`}
				oninput={(event) => props.alCambiar(event.currentTarget.value)}
				onblur={props.alConfirmar}
			/>
			<span id={`${props.id}-ayuda`} class="form-help block">
				Una letra por verso que rima y un guion por verso suelto.
				{#if props.rimaComun}Si dejas el campo vacío, se aplica la rima común.{/if}
			</span>
		</label>
	{/if}
</div>
