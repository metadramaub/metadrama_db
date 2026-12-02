<script lang="ts">
	// Esquema métrico de un vistazo, REUTILIZABLE (ficha, y mañana el perfil de autor).
	// Consume MetricSchemeEntry genérico, no PublicFichaSecuencia.
	//
	// Es la lista que las ediciones críticas ponen al principio —«vv. 1-184, redondillas»— y que
	// aquí sale del dato anotado en vez de escribirse a mano. Se lee de arriba abajo y se copia:
	// por eso es una tabla y no un gráfico, y por eso los rangos van alineados a la derecha, que es
	// como se comparan dos números.
	import ChevronRight from 'lucide-svelte/icons/chevron-right';
	import type { MetricSchemeEntry, RimaDelEsquema } from './metric-display.types';
	import FormaSecuencia from './FormaSecuencia.svelte';
	import IndicadoresDeSecuencia from './IndicadoresDeSecuencia.svelte';
	import { formatMetricCount } from './metric-distribution';
	import { normalizeFormaKey } from '$lib/utils/metric-colors';
	import { bandaDeCuadros, type CuadroRango } from '$lib/metrica/banda-de-cuadros';

	const props = $props<{
		entries: MetricSchemeEntry[];
		colorByForma: Record<string, string>;
		/** Los cuadros con su rango, para dibujar la banda de la izquierda. */
		cuadros?: CuadroRango[];
		/** Agrupar por jornada, que es como se lee una comedia. */
		agrupar?: boolean;
		mostrarIndicadores?: boolean;
		onOpen?: (id: string) => void;
	}>();

	const agrupar = $derived(props.agrupar !== false);

	const colorDe = (entrada: MetricSchemeEntry) =>
		props.colorByForma[normalizeFormaKey(entrada.colorKey ?? entrada.forma)] ??
		'var(--muted-foreground)';

	const ordenadas = $derived([...props.entries].sort((a, b) => a.v_ini - b.v_ini));

	/** Las entradas repartidas en jornadas, o todas juntas si no se agrupa o no hay jornadas. */
	const grupos = $derived.by(() => {
		if (!agrupar || ordenadas.every((e) => e.jornada == null)) {
			return [{ jornada: null as number | null, entradas: ordenadas }];
		}
		const porJornada = new Map<number | null, MetricSchemeEntry[]>();
		for (const entrada of ordenadas) {
			const clave = entrada.jornada ?? null;
			porJornada.set(clave, [...(porJornada.get(clave) ?? []), entrada]);
		}
		return [...porJornada.entries()]
			.sort((a, b) => (a[0] ?? Infinity) - (b[0] ?? Infinity))
			.map(([jornada, entradas]) => ({ jornada, entradas }));
	});

	const cuadros = $derived(props.cuadros ?? []);
	const hayBanda = $derived(cuadros.length > 0);

	const rango = (entrada: MetricSchemeEntry) => `${entrada.v_ini}–${entrada.v_fin}`;

	function abrirDesdeFila(evento: MouseEvent) {
		const fila = evento.currentTarget;
		if (!(fila instanceof HTMLElement)) return;
		if (evento.target instanceof Element && evento.target.closest('button, a')) return;
		const seleccion = window.getSelection();
		if (seleccion && !seleccion.isCollapsed && seleccion.containsNode(fila, true)) return;

		fila.querySelector<HTMLButtonElement>('.metric-scheme__abrir')?.click();
	}
</script>

{#snippet abrirSecuencia(entrada: MetricSchemeEntry)}
	<button
		type="button"
		class="metric-scheme__abrir"
		aria-haspopup="dialog"
		aria-label={`Abrir secuencia, ${entrada.v_ini === entrada.v_fin ? `verso ${entrada.v_ini}` : `versos ${rango(entrada)}`}`}
		onclick={(evento) => {
			evento.currentTarget.focus({ preventScroll: true });
			props.onOpen?.(entrada.id);
		}}
	>
		<ChevronRight size={16} aria-hidden="true" />
	</button>
{/snippet}

{#snippet rima(observada: RimaDelEsquema)}
	{#if observada.tipo === 'asonancia'}
		<span>Asonancia <span class="font-mono">{observada.vocales}</span></span>
	{:else}
		<div class="flex flex-wrap items-baseline gap-x-3 gap-y-1">
			{#each observada.patrones as patron (`${patron.unidad}:${patron.label}`)}
				<span class="inline-flex max-w-full items-baseline gap-1">
					<span class="break-all font-mono">{patron.label}</span>
					{#if observada.mostrarCantidades}
						<span class="shrink-0 whitespace-nowrap text-xs tabular-nums text-[color:var(--muted-foreground)]" aria-hidden="true">× {patron.cantidad}</span>
						<span class="sr-only">({formatMetricCount(patron)})</span>
					{/if}
				</span>
			{/each}
		</div>
	{/if}
{/snippet}

{#snippet desviaciones(cantidad = 0)}
	{#if cantidad > 0}
		<p class="text-xs text-[color:var(--muted-foreground)]">
			{cantidad} {cantidad === 1 ? 'desviación' : 'desviaciones'}
		</p>
	{/if}
{/snippet}

<div class="metric-scheme">
	{#each grupos as grupo (grupo.jornada ?? 'sin-jornada')}
		{@const filas = grupo.entradas.map((entrada) => {
			const banda = bandaDeCuadros(entrada.v_ini, entrada.v_fin, cuadros);
			return { entrada, banda, aperturas: banda.filter((tramo) => tramo.abre && tramo.numero !== null) };
		})}
		{#if grupo.jornada !== null}
			<h3 class="metric-scheme__jornada">
				Jornada {grupo.jornada}
				<span class="metric-scheme__jornada-rango">
					vv. {grupo.entradas[0]?.v_ini}–{grupo.entradas[grupo.entradas.length - 1]?.v_fin}
				</span>
			</h3>
		{/if}

		<table class="metric-scheme__tabla hidden md:table">
			<thead class="sr-only">
				<tr>
					{#if hayBanda}<th scope="col">Cuadro</th>{/if}
					<th scope="col">Color de la forma</th>
					<th scope="col">Versos</th>
					<th scope="col">Extensión</th>
					<th scope="col">Forma</th>
					<th scope="col">Rima observada</th>
					{#if props.mostrarIndicadores}<th scope="col">Indicadores</th>{/if}
					{#if props.onOpen}<th scope="col">Detalle de la secuencia</th>{/if}
				</tr>
			</thead>
			<tbody>
				{#each filas as { entrada, banda, aperturas } (entrada.id)}
					<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions (El botón de la fila aporta la activación por teclado.) -->
					<tr
						class="metric-scheme__fila"
						class:metric-scheme__fila--clicable={Boolean(props.onOpen)}
						onclick={props.onOpen ? abrirDesdeFila : undefined}
					>
						{#if hayBanda}
							<!-- **El cuadro se dice con palabras y se sitúa con una raya.** Un número de diez
							     píxeles pegado a la banda de color no se lee: se lee «Cuadro 3». La raya de la
							     derecha marca dónde cae el corte cuando cae en mitad de la secuencia, que es lo
							     único que el texto no puede decir por sí solo. -->
							<td class="metric-scheme__cuadro-celda">
								{#each aperturas as tramo (tramo.numero)}
									<!-- **La etiqueta va a la altura del corte.** Puesta arriba de la fila caía
									     dentro del cuadro anterior, que es lo contrario de lo que dice. -->
									<span class="metric-scheme__cuadro-texto" style={`top:${tramo.desde * 100}%`}>
										<span class="metric-scheme__cuadro-nombre">Cuadro {tramo.numero}</span>
										{#if tramo.verso !== null && tramo.verso !== entrada.v_ini}
											<span class="metric-scheme__cuadro-verso">desde el v. {tramo.verso}</span>
										{/if}
									</span>
								{/each}
								<span class="metric-scheme__regla">
									{#each banda as tramo, i (i)}
										<span
											class="metric-scheme__regla-tramo"
											class:abre={tramo.abre}
											class:suelto={tramo.numero === null}
											style={`top:${tramo.desde * 100}%;height:${tramo.alto * 100}%`}
										></span>
									{/each}
								</span>
							</td>
						{/if}
						<td class="metric-scheme__color-celda">
							<span class="metric-scheme__color" style={`background:${colorDe(entrada)}`}></span>
						</td>
						<td class="metric-scheme__versos">vv. {rango(entrada)}</td>
						<td class="metric-scheme__cuantos">({entrada.n_versos})</td>
						<td class="metric-scheme__forma">
							<FormaSecuencia forma={entrada.forma} arquitectura={entrada.arquitectura} />
						</td>
						<td class="metric-scheme__rima">
							{#if entrada.rima}{@render rima(entrada.rima)}{/if}
							{@render desviaciones(entrada.desviaciones)}
						</td>
						{#if props.mostrarIndicadores}
							<td class="metric-scheme__indicadores">
								{#if entrada.caracterizaciones}
									<IndicadoresDeSecuencia datos={entrada.caracterizaciones} />
								{/if}
							</td>
						{/if}
						{#if props.onOpen}
							<td class="metric-scheme__accion">{@render abrirSecuencia(entrada)}</td>
						{/if}
					</tr>
				{/each}
			</tbody>
		</table>

		<ul class="divide-y divide-[color:var(--border)] border-y border-[color:var(--border)] md:hidden">
			{#each filas as { entrada, aperturas } (entrada.id)}
				<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions (El botón de la fila aporta la activación por teclado.) -->
				<li
					class="space-y-2 py-3"
					class:metric-scheme__fila--clicable={Boolean(props.onOpen)}
					onclick={props.onOpen ? abrirDesdeFila : undefined}
				>
					{#each aperturas as tramo (tramo.numero)}
						{#if tramo.verso === entrada.v_ini}
							<p class="metric-scheme__cuadro-nombre">Cuadro {tramo.numero}</p>
						{/if}
					{/each}
					<div class="flex items-start gap-2">
						<span class="mt-1 h-3 w-1.5 shrink-0" style:background={colorDe(entrada)}></span>
						<div class="min-w-0 flex-1">
							<div class="flex flex-wrap justify-between gap-x-3 text-xs tabular-nums text-[color:var(--muted-foreground)]">
								<span>vv. {rango(entrada)}</span>
								<span>{entrada.n_versos} vv.</span>
							</div>
							<div class="mt-0.5 break-words text-sm">
								<FormaSecuencia forma={entrada.forma} arquitectura={entrada.arquitectura} />
							</div>
						</div>
						{#if props.onOpen}{@render abrirSecuencia(entrada)}{/if}
					</div>
					{#if entrada.rima}
						<dl class="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-sm">
							<dt class="text-xs text-[color:var(--muted-foreground)]">Rima</dt>
							<dd class="min-w-0">{@render rima(entrada.rima)}</dd>
						</dl>
					{/if}
					{@render desviaciones(entrada.desviaciones)}
					{#each aperturas as tramo (tramo.numero)}
						{#if tramo.verso !== entrada.v_ini}
							<p class="text-xs">
								<span class="metric-scheme__cuadro-nombre">Cuadro {tramo.numero}</span>
								<span class="metric-scheme__cuadro-verso">desde el v. {tramo.verso}</span>
							</p>
						{/if}
					{/each}
					{#if props.mostrarIndicadores && entrada.caracterizaciones}
						<IndicadoresDeSecuencia datos={entrada.caracterizaciones} />
					{/if}
				</li>
			{/each}
		</ul>
	{/each}
</div>

<style>
	.metric-scheme {
		display: flex;
		flex-direction: column;
		gap: 1.25rem;
	}

	.metric-scheme__jornada {
		display: flex;
		align-items: baseline;
		gap: 0.5rem;
		font-size: 0.8125rem;
		font-weight: 600;
		letter-spacing: 0.06em;
		text-transform: uppercase;
	}

	.metric-scheme__jornada-rango {
		font-weight: 400;
		letter-spacing: 0;
		text-transform: none;
		color: var(--muted-foreground);
	}

	.metric-scheme__tabla {
		width: 100%;
		border-collapse: collapse;
		font-size: 0.875rem;
	}

	.metric-scheme__fila > td {
		padding: 0.3rem 0.5rem 0.3rem 0;
		vertical-align: baseline;
		border-bottom: 1px solid var(--border);
	}

	.metric-scheme__color-celda {
		width: 1rem;
		padding-right: 0.6rem;
	}

	.metric-scheme__color {
		display: block;
		width: 0.75rem;
		height: 1rem;
	}

	/* Los rangos, en cifras tabulares y a la derecha: es como se comparan dos números. */
	.metric-scheme__versos {
		width: 1%;
		white-space: nowrap;
		text-align: right;
		font-variant-numeric: tabular-nums;
		color: var(--muted-foreground);
	}

	.metric-scheme__cuantos {
		width: 1%;
		white-space: nowrap;
		text-align: right;
		font-size: 0.75rem;
		font-variant-numeric: tabular-nums;
		color: var(--muted-foreground);
	}

	.metric-scheme__forma {
		width: 27%;
	}

	.metric-scheme__fila--clicable {
		cursor: pointer;
	}

	.metric-scheme__fila--clicable:hover,
	.metric-scheme__fila--clicable:focus-within {
		background: var(--muted);
	}

	.metric-scheme__accion {
		width: 1%;
	}

	.metric-scheme__abrir {
		display: inline-grid;
		inline-size: 1.5rem;
		block-size: 1.5rem;
		flex-shrink: 0;
		place-items: center;
		color: var(--muted-foreground);
	}

	.metric-scheme__abrir:focus-visible {
		outline: 2px solid var(--foreground);
		outline-offset: 1px;
	}

	.metric-scheme__indicadores {
		width: 10.25rem;
		min-width: 10.25rem;
	}

	/* La columna del cuadro no lleva borde inferior: es lo que hace continua la raya. */
	.metric-scheme__cuadro-celda {
		position: relative;
		/* `width: 1%` con `nowrap` es lo que hace que una columna ocupe **lo que mide su texto**:
		   con un ancho fijo, la columna del detalle —que va al 100 %— la estrujaba y «Cuadro»
		   partía en dos líneas. */
		width: 1%;
		/* La etiqueta va posicionada en absoluto, así que **ya no da ancho a la columna**: hay que
		   reservarlo aquí o el texto se sale por la izquierda. */
		min-width: 8.5rem;
		white-space: nowrap;
		padding: 0.3rem 1.6rem 0.3rem 0;
		vertical-align: top;
		border-bottom: 0 !important;
	}

	.metric-scheme__cuadro-texto {
		position: absolute;
		right: 1.6rem;
		display: flex;
		flex-direction: column;
		gap: 0.05rem;
		text-align: right;
		white-space: nowrap;
	}

	.metric-scheme__cuadro-nombre {
		font-size: 0.6875rem;
		font-weight: 600;
		letter-spacing: 0.06em;
		text-transform: uppercase;
	}

	.metric-scheme__cuadro-verso {
		font-size: 0.6875rem;
		color: var(--muted-foreground);
		font-variant-numeric: tabular-nums;
	}

	/* La raya vive en el borde derecho de la columna y va de fila en fila sin cortarse. */
	/* La raya va **separada de la banda de color**: pegadas parecían dos bandas de lo mismo. */
	.metric-scheme__regla {
		position: absolute;
		top: 0;
		right: 0.8rem;
		bottom: 0;
		width: 1px;
	}

	/* **La línea es la misma en todo el recorrido del cuadro.** Antes solo se oscurecía el trozo
	   donde abría, así que se leía como una raya suelta en vez de como algo que cubre todas esas
	   secuencias. Lo que marca el corte es el travesaño, no el tono. */
	.metric-scheme__regla-tramo {
		position: absolute;
		left: 0;
		width: 100%;
		background: var(--gray-800, currentColor);
	}

	/* Un pasaje fuera de todo cuadro no lleva línea. */
	.metric-scheme__regla-tramo.suelto {
		background: transparent;
	}

	.metric-scheme__regla-tramo.abre::before {
		content: '';
		position: absolute;
		top: 0;
		left: -3px;
		width: 7px;
		height: 1px;
		background: var(--gray-800, currentColor);
	}
</style>
