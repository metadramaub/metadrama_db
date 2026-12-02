<script lang="ts">
	// Pie de distribución de formas REUTILIZABLE. Consume MetricDistributionSlice.
	// Leyenda desplegable: forma → arquitectura → respuestas observadas.
	import { ChevronDown, ChevronRight } from 'lucide-svelte';
	import MetricDonut from './MetricDonut.svelte';
	import MusicNote from './MusicNote.svelte';
	import type { MetricCantoSummary, MetricDistributionSlice } from './metric-display.types';
	import {
		buildDistributionGroups,
		formatMetricCount,
		mostrarNombreDeArquitectura,
		pluralizeMetricUnit,
		type MetricDistributionArchitecture,
		type MetricDistributionCombination,
		type MetricDistributionGroup,
		type MetricDistributionSequence,
		type MetricDistributionValue
	} from './metric-distribution';
	import { normalizeFormaKey } from '$lib/utils/metric-colors';
	import { SIN_FORMA } from '$lib/metrica/analisis-ficha';

	const props = $props<{
		items: MetricDistributionSlice[];
		colorByForma: Record<string, string>;
		valueMode: 'percent' | 'absolute';
		title?: string;
		canto?: MetricCantoSummary;
		/** Forma (slug/colorKey) a resaltar desde fuera (p.ej. hover en el barcode). */
		highlightedForma?: string | null;
		/** Notifica la forma sobrevolada en la leyenda (null al salir). */
		onHoverForma?: (forma: string | null) => void;
		/** Secuencias para construir el desglose del dominio (opcional). */
		sequences?: MetricDistributionSequence[];
		/** Cuántas arquitecturas tiene cada forma en el catálogo, por slug (la clave de color). */
		arquitecturasPorForma?: Record<string, number>;
	}>();

	let expanded = $state<Record<string, boolean>>({});
	let cantoBajoPuntero = $state(false);
	let cantoConFoco = $state(false);
	const resaltarCanto = $derived(cantoBajoPuntero || cantoConFoco);
	const formasConCanto = $derived(new Set(props.canto?.formas.map(normalizeFormaKey) ?? []));

	const groups = $derived.by((): MetricDistributionGroup[] => {
		const slices = props.items.filter((i: MetricDistributionSlice) => i.versos > 0);
		const built = buildDistributionGroups(slices, props.sequences ?? []);
		// Lo que no tiene forma anotada va al final aunque pese más: es un hueco de la anotación, no
		// una forma de la obra, y en cursiva y gris se lee como tal.
		return built.sort(
			(a, b) =>
				Number(a.forma === SIN_FORMA) - Number(b.forma === SIN_FORMA) ||
				b.versos - a.versos ||
				a.forma.localeCompare(b.forma, 'es')
		);
	});

	function groupKey(item: MetricDistributionSlice) {
		return normalizeFormaKey(item.colorKey ?? item.forma);
	}

	// **Rosquilla, lista y código de barras van juntos.** Pasar por una forma en la rosquilla o en
	// la lista la ilumina en los tres sitios y apaga el resto. El resalte llega de fuera
	// (`highlightedForma`); el propio sirve cuando quien usa el componente no lo devuelve.
	let sobrevolada = $state<string | null>(null);
	const highlightedFormaKey = $derived(
		props.highlightedForma ? normalizeFormaKey(props.highlightedForma) : sobrevolada
	);
	const DIMMED_OPACITY = 0.35;
	const isDimmed = (item: MetricDistributionSlice) =>
		resaltarCanto ? !formasConCanto.has(groupKey(item)) :
			highlightedFormaKey !== null && groupKey(item) !== highlightedFormaKey;

	function hoverForma(item: MetricDistributionSlice | null) {
		sobrevolada = item ? groupKey(item) : null;
		props.onHoverForma?.(item ? (item.colorKey ?? item.forma) : null);
	}

	// El aviso de un sector: forma, versos y porcentaje, lo mismo que daba el de ECharts. En HTML y
	// no con `<title>`, que tarda un segundo en salir y no deja poner la forma en negrita.
	let rosquilla = $state<HTMLDivElement | null>(null);
	let aviso = $state<{ item: MetricDistributionGroup; x: number; y: number } | null>(null);

	/** El sector se reconoce por su clave normalizada; hacia fuera se avisa con la del color. */
	function hoverSector(clave: string | null, evento?: PointerEvent) {
		const item = clave ? (groups.find((group) => groupKey(group) === clave) ?? null) : null;
		if (item?.forma !== aviso?.item.forma) hoverForma(item);
		const caja = rosquilla?.getBoundingClientRect();
		aviso =
			item && evento && caja
				? { item, x: evento.clientX - caja.left, y: evento.clientY - caja.top }
				: null;
	}

	function valueLabel(versos: number, porcentaje: number): string {
		return props.valueMode === 'absolute' ? `${versos} vv.` : `${porcentaje.toFixed(2)}%`;
	}

	const porcentajeDe = (parte: number, total: number) =>
		`${(total > 0 ? (parte / total) * 100 : 0).toFixed(2)}%`;

	/**
	 * Un valor de un rasgo de verso —la asonancia—: sigue el modo del perfil, porcentaje de los
	 * versos de la arquitectura o versos, con las secuencias al lado.
	 */
	function featureLabel(item: MetricDistributionValue, arquitectura: MetricDistributionArchitecture): string {
		const medida =
			props.valueMode === 'absolute'
				? `${item.versos} vv.`
				: porcentajeDe(item.versos, arquitectura.versos);
		return `${medida} en ${formatMetricCount(item)}`;
	}

	/**
	 * **Las combinaciones van en tabla**: una columna por rasgo y una fila por tipo de secuencia.
	 * Escritas en línea —«Densidad de rima: ninguna · Pareados: ocasionales»— no se distinguía qué
	 * era rasgo y qué valor, y el punto volado no separaba nada. En la tabla el rasgo va arriba una
	 * vez, y en cada fila solo su valor.
	 */
	const columnasDe = (combinaciones: MetricDistributionCombination[]) =>
		[...new Set(combinaciones.flatMap((c) => c.rasgos.map((r) => r.rasgo)))].sort((a, b) =>
			a.localeCompare(b, 'es')
		);

	/** El valor de un rasgo en una combinación: el suyo, «sí» si es de presencia, o nada. */
	function celda(combinacion: MetricDistributionCombination, rasgo: string): string {
		const encontrado = combinacion.rasgos.find((r) => r.rasgo === rasgo);
		if (!encontrado) return '—';
		return encontrado.valor ? encontrado.valor.toLocaleLowerCase('es') : 'sí';
	}

	const secuenciasDe = (n: number) => `${n} ${pluralizeMetricUnit('secuencia', n)}`;

	/**
	 * **Cuánto ocupan las secuencias de un tipo**, en el modo del perfil: porcentaje de los versos
	 * de la forma, o versos. No son los versos que tienen el rasgo —«rima esporádica» no dice cuáles
	 * riman—, sino la extensión de las secuencias; por eso la columna se llama así y no «Versos».
	 */
	const extension = (versos: number, arquitectura: MetricDistributionArchitecture) =>
		props.valueMode === 'absolute' ? `${versos} vv.` : porcentajeDe(versos, arquitectura.versos);

	/** Un valor de una capa, sobre las secuencias de la arquitectura. */
	const capaLabel = (value: MetricDistributionValue, arquitectura: MetricDistributionArchitecture) =>
		value.cantidad === arquitectura.secuencias
			? secuenciasDe(value.cantidad)
			: `${value.cantidad} de ${secuenciasDe(arquitectura.secuencias)}`;

	/** Los metros cubren versos: siguen el modo del perfil, como la asonancia. */
	const metroLabel = (metro: MetricDistributionValue, arquitectura: MetricDistributionArchitecture) =>
		props.valueMode === 'absolute'
			? `${metro.versos} vv.`
			: porcentajeDe(metro.versos, arquitectura.versos);

	/**
	 * Un esquema de rima, **en el modo del perfil**, como la asonancia y los metros: porcentaje de
	 * las unidades que se cuentan, o cuántas de ellas. Los dos a la vez, unidos por un punto volado,
	 * hacían la línea más larga que el dato.
	 */
	function schemeLabel(item: MetricDistributionValue, items: MetricDistributionValue[]): string {
		const total = items
			.filter((candidate) => candidate.unidad === item.unidad)
			.reduce((sum, candidate) => sum + candidate.cantidad, 0);
		if (props.valueMode === 'percent') return porcentajeDe(item.cantidad, total);
		if (item.cantidad === total) return formatMetricCount(item);
		return `${item.cantidad} de ${total} ${pluralizeMetricUnit(item.unidad, total)}`;
	}

	/**
	 * **La arquitectura se nombra solo cuando distingue algo.** Si la forma no tiene más que una en
	 * el catálogo —la lira, el soneto, el romance—, «Heptasílaba y endecasílaba» dentro de la lira
	 * repite lo que ya dice «lira», y lo que haya debajo cuelga directamente de la forma. Tampoco se
	 * nombra la de una secuencia sin forma, que se llama igual que ella. Si la forma tiene varias y
	 * la obra usa una, se nombra —dice cuál de ellas es—, pero sin el 100 % que no informa.
	 */
	function nombraArquitecturas(item: MetricDistributionGroup): boolean {
		if (item.arquitecturas.length !== 1) return true;
		const [unica] = item.arquitecturas;
		return mostrarNombreDeArquitectura(
			item.forma, unica.label, props.arquitecturasPorForma?.[item.colorKey ?? item.forma]
		);
	}

	const tieneRespuestas = (arquitectura: MetricDistributionArchitecture) =>
		arquitectura.esquemas.length > 0 ||
		arquitectura.rasgos.length > 0 ||
		arquitectura.combinaciones.length > 0 ||
		arquitectura.capas.length > 0 ||
		arquitectura.metros.length > 0 ||
		arquitectura.variedades.length > 0;

	function toggle(forma: string) {
		expanded = { ...expanded, [forma]: !expanded[forma] };
	}

	const sectores = $derived(
		groups.map((item) => ({
			clave: groupKey(item),
			valor: item.versos,
			color: props.colorByForma[item.colorKey ?? item.forma] ?? '#9ca3af'
		}))
	);
</script>

<section class="space-y-3">
	<div class="flex items-center justify-between gap-2">
		<h3 class="text-base font-semibold">{props.title ?? 'Perfil métrico'}</h3>
		<p class="text-xs text-[color:var(--muted-foreground)]">
			{props.valueMode === 'percent' ? 'Valores en porcentaje' : 'Valores absolutos'}
		</p>
	</div>

	{#if groups.length === 0}
		<p class="text-sm text-[color:var(--muted-foreground)]">Sin distribución métrica disponible.</p>
	{:else}
		<div class="grid gap-6 md:grid-cols-[14rem_1fr] md:items-start">
			<div class="relative mx-auto h-56 w-56" bind:this={rosquilla}>
				<MetricDonut
					sectores={sectores}
					class="block h-56 w-56"
					resaltada={highlightedFormaKey}
					onHover={hoverSector}
				/>
				{#if aviso}
					<div
						class="pointer-events-none absolute z-10 w-max max-w-[14rem] border border-[color:var(--border)] bg-white px-2 py-1.5 text-[11px] leading-4 text-[color:var(--gray-800)] shadow-sm"
						style={`left:${aviso.x + 12}px;top:${aviso.y + 12}px;`}
						role="tooltip"
					>
						<strong class="block text-[color:var(--gray-900)]">{aviso.item.forma}</strong>
						Versos: {aviso.item.versos}<br />
						Porcentaje: {aviso.item.porcentaje.toFixed(2)}%
					</div>
				{/if}
			</div>

			<ul>
				{#each groups as item (item.forma)}
					{@const nombrar = nombraArquitecturas(item)}
					<!-- Con una sola arquitectura usada, su nombre va junto al de la forma y no abre nada:
					     «Décima espinela» no pide desplegar para leer «Espinela» sola. Dentro solo se nombran
					     cuando son varias, para repartirlas. -->
					{@const enLinea = nombrar && item.arquitecturas.length === 1}
					{@const nombrarDentro = nombrar && item.arquitecturas.length > 1}
					{@const hasDetails = nombrarDentro || item.arquitecturas.some(tieneRespuestas)}
					{@const sinForma = item.forma === SIN_FORMA}
					<li
						class="transition-opacity duration-100"
						style:opacity={isDimmed(item) ? DIMMED_OPACITY : 1}
						onpointerenter={() => hoverForma(item)}
						onpointerleave={() => hoverForma(null)}
					>
						<button
							type="button"
							class="flex w-full items-center justify-between gap-3 py-2 text-left text-sm"
							class:cursor-default={!hasDetails}
							onclick={() => hasDetails && toggle(item.forma)}
							onfocus={() => hoverForma(item)}
							onblur={() => hoverForma(null)}
							aria-expanded={hasDetails ? Boolean(expanded[item.forma]) : undefined}
						>
							<span class="flex items-center gap-2">
								<span
									class="inline-block h-3 w-3 rounded-sm"
									style={`background:${props.colorByForma[item.colorKey ?? item.forma] ?? '#9ca3af'};`}
								></span>

								<span class={sinForma ? 'italic text-[color:var(--muted-foreground)]' : 'font-medium'}>{item.forma}</span>
								{#if enLinea}
									<span class="text-[color:var(--muted-foreground)]">{item.arquitecturas[0].label.toLocaleLowerCase('es')}</span>
								{/if}
								{#if hasDetails}
									{#if expanded[item.forma]}
										<ChevronDown class="h-3.5 w-3.5 text-[color:var(--muted-foreground)]" aria-hidden="true" />
									{:else}
										<ChevronRight class="h-3.5 w-3.5 text-[color:var(--muted-foreground)]" aria-hidden="true" />
									{/if}
								{/if}
							</span>
							<span class="text-[color:var(--muted-foreground)]">
								{valueLabel(item.versos, item.porcentaje)}
							</span>
						</button>

						{#if hasDetails && expanded[item.forma]}
							<div class="mb-3 ml-5 space-y-4 border-l border-[color:var(--border)] pl-3">
								{#each item.arquitecturas as arquitectura (arquitectura.slug ?? arquitectura.label)}
									<section class="space-y-2 py-1">
										{#if nombrarDentro}
											<div class="flex items-baseline justify-between gap-3 text-xs">
												<h4 class="font-semibold text-[color:var(--foreground)]">{arquitectura.label}</h4>
												<span class="text-[color:var(--muted-foreground)]">{valueLabel(arquitectura.versos, arquitectura.porcentaje)}</span>
											</div>
										{/if}

										{#if arquitectura.esquemas.length > 0}
											<div>
												<p class="text-[0.68rem] font-semibold uppercase tracking-[0.06em] text-[color:var(--muted-foreground)]">Esquemas de rima</p>
												<ul>
											{#each arquitectura.esquemas as esquema (`${esquema.unidad}:${esquema.label}`)}
														<li class="flex items-center justify-between gap-3 py-0.5 text-xs text-[color:var(--muted-foreground)]">
															<span class="font-mono text-[color:var(--foreground)]">{esquema.label}</span>
															<span>{schemeLabel(esquema, arquitectura.esquemas)}</span>
														</li>
													{/each}
												</ul>
											</div>
										{/if}

										{#each arquitectura.rasgos as rasgo (rasgo.label)}
											<div>
												<p class="text-[0.68rem] font-semibold uppercase tracking-[0.06em] text-[color:var(--muted-foreground)]">{rasgo.label}</p>
												<ul>
													{#each rasgo.values as value (value.label)}
														<li class="flex items-center justify-between gap-3 py-0.5 text-xs text-[color:var(--muted-foreground)]">
															<span class="text-[color:var(--foreground)]">{value.label}</span>
															<span>{featureLabel(value, arquitectura)}</span>
														</li>
													{/each}
												</ul>
											</div>
										{/each}

										{#if arquitectura.combinaciones.length === 1 && columnasDe(arquitectura.combinaciones).length <= 1}
											<!-- Un solo rasgo y una sola combinación: una tabla de una celda no compara nada. -->
											{@const unica = arquitectura.combinaciones[0]}
											<ul>
												<li class="flex items-center justify-between gap-3 py-0.5 text-xs">
													<span>
														{#if unica.rasgos[0]?.valor}
															<span class="text-[color:var(--muted-foreground)]">{unica.rasgos[0].rasgo}:</span>
															<span class="text-[color:var(--foreground)]">{unica.rasgos[0].valor.toLocaleLowerCase('es')}</span>
														{:else}
															<span class="text-[color:var(--foreground)]">{unica.rasgos[0]?.rasgo}</span>
														{/if}
													</span>
													<span class="flex gap-4 text-[color:var(--muted-foreground)]"><span>{secuenciasDe(unica.secuencias)}</span><span class="w-14 text-right tabular-nums">{extension(unica.versos, arquitectura)}</span></span>
												</li>
											</ul>
										{:else if arquitectura.combinaciones.length > 0}
											{@const columnas = columnasDe(arquitectura.combinaciones)}
											<div>
												<p class="text-[0.68rem] font-semibold uppercase tracking-[0.06em] text-[color:var(--muted-foreground)]">Rasgos</p>
												<table class="mt-1 w-full text-xs">
													<thead>
														<tr class="text-left text-[color:var(--muted-foreground)]">
															{#each columnas as columna (columna)}
																<th scope="col" class="py-0.5 pr-3 font-normal">{columna}</th>
															{/each}
															<th scope="col" class="py-0.5 pr-3 text-right font-normal">Secuencias</th>
															<th scope="col" class="py-0.5 text-right font-normal">Extensión</th>
														</tr>
													</thead>
													<tbody>
														{#each arquitectura.combinaciones as combinacion, indice (indice)}
															<tr class="border-t border-[color:var(--border)]">
																{#if combinacion.rasgos.length === 0}
																	<td colspan={columnas.length} class="py-1 pr-3 italic text-[color:var(--muted-foreground)]">
																		Sin rasgos marcados
																	</td>
																{:else}
																	{#each columnas as columna (columna)}
																		<td class="py-1 pr-3 text-[color:var(--foreground)]">{celda(combinacion, columna)}</td>
																	{/each}
																{/if}
																<td class="py-1 pr-3 text-right tabular-nums text-[color:var(--muted-foreground)]">{combinacion.secuencias}</td>
																<td class="py-1 text-right tabular-nums text-[color:var(--muted-foreground)]">{extension(combinacion.versos, arquitectura)}</td>
															</tr>
														{/each}
													</tbody>
												</table>
											</div>
										{/if}

										{#each arquitectura.capas as capa (capa.label)}
											<ul>
												{#each capa.values as value (value.label)}
													<li class="flex items-center justify-between gap-3 py-0.5 text-xs">
														<span>
															<span class="text-[color:var(--muted-foreground)]">{capa.label}:</span>
															<span class="text-[color:var(--foreground)]">{value.label.toLocaleLowerCase('es')}</span>
														</span>
														<span class="flex gap-4 text-[color:var(--muted-foreground)]"><span>{capaLabel(value, arquitectura)}</span><span class="w-14 text-right tabular-nums">{extension(value.versos, arquitectura)}</span></span>
													</li>
												{/each}
											</ul>
										{/each}

										{#if arquitectura.metros.length > 0}
											<p class="text-xs text-[color:var(--muted-foreground)]">
												<span class="font-semibold uppercase tracking-[0.06em]">Metros:</span>
												{arquitectura.metros.map((metro) => `${metro.label} (${metroLabel(metro, arquitectura)})`).join(' — ')}
											</p>
										{/if}

										{#if arquitectura.variedades.length > 0}
											<p class="text-xs text-[color:var(--muted-foreground)]">
												<span class="font-semibold uppercase tracking-[0.06em]">Variedades:</span>
												{arquitectura.variedades.map((variedad) => `${variedad.label} (${formatMetricCount(variedad)})`).join(' — ')}
											</p>
										{/if}
									</section>
								{/each}
							</div>
						{/if}
					</li>
				{/each}
				{#if props.canto}
					<li class="relative mt-3 border-t border-[color:var(--border)] pt-3">
						<button
							type="button"
							class="flex w-full items-center justify-between gap-3 text-left text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
							onpointerenter={() => (cantoBajoPuntero = true)}
							onpointerleave={() => (cantoBajoPuntero = false)}
							onfocus={() => (cantoConFoco = true)}
							onblur={() => (cantoConFoco = false)}
						>
							<span class="inline-flex items-center gap-2"><MusicNote size={14} /> Versos cantados<span class="sr-only">. Resaltar las formas que contienen algún verso cantado.</span></span>
							<span class="tabular-nums text-[color:var(--muted-foreground)]">{valueLabel(props.canto.versos, props.canto.porcentaje)}</span>
						</button>
						{#if resaltarCanto}
							<span role="tooltip" class="pointer-events-none absolute left-0 top-full z-20 mt-1 border border-[color:var(--border)] bg-white px-2 py-1 text-xs shadow-sm">Formas que contienen algún verso cantado</span>
						{/if}
					</li>
				{/if}
			</ul>
		</div>
	{/if}
</section>
