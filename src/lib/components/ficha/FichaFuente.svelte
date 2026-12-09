<script lang="ts">
	import type { Snippet } from 'svelte';
	import InlineNotePopover from '$lib/components/ui/inline-note-popover.svelte';

	const { titulo, label, text, contenido }: {
		titulo: string;
		label: string;
		text?: string;
		contenido?: Snippet;
	} = $props();
</script>

<InlineNotePopover
	{text}
	{label}
	{contenido}
	multilinea
	claseBoton="text-left text-xs leading-5 text-[color:var(--muted-foreground)] underline decoration-dotted underline-offset-4 hover:text-[color:var(--foreground)] focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2"
>
	{#snippet disparador()}{titulo}{/snippet}
</InlineNotePopover>
