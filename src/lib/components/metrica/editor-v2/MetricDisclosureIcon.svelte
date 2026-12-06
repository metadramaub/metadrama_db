<script lang="ts">
	const props = $props<{ abierto?: boolean; class?: string }>();
</script>

<svg
	class={`h-3.5 w-3.5 shrink-0 transition-transform ${props.abierto ? 'rotate-90' : ''} ${props.class ?? ''}`}
	viewBox="0 0 12 12"
	fill="none"
	aria-hidden="true"
>
	<path d="M4 2.5 8 6l-4 3.5" stroke="currentColor" stroke-width="1.5" />
</svg>
