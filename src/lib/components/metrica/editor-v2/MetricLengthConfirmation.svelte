<script lang="ts">
	import Button from '$lib/components/ui/button.svelte';

	let dialog: HTMLDialogElement;
	let message = $state('');
	const id = $props.id();

	export function confirmar(aviso: string): Promise<boolean> {
		message = aviso;
		dialog.returnValue = '';
		dialog.showModal();
		return new Promise((resolve) => {
			dialog.addEventListener('close', () => resolve(dialog.returnValue === 'guardar'), { once: true });
		});
	}
</script>

<dialog
	bind:this={dialog}
	class="m-auto w-[calc(100%_-_2rem)] max-w-md border border-[color:var(--border)] bg-white p-5 backdrop:bg-black/50"
	aria-labelledby={id + '-title'}
	aria-describedby={id + '-message'}
>
	<h3 id={id + '-title'} class="text-lg font-semibold">¿Guardar la secuencia con esta extensión?</h3>
	<p id={id + '-message'} class="mt-2 text-sm text-[color:var(--muted-foreground)]">{message}</p>
	<div class="mt-5 flex flex-wrap justify-end gap-2">
		<Button variant="secondary" onclick={() => dialog.close()}>Seguir editando</Button>
		<Button variant="success" onclick={() => dialog.close('guardar')}>Guardar igualmente</Button>
	</div>
</dialog>
