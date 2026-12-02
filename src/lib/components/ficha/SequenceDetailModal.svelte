<script lang="ts">
	import { etiquetaFinal, finalPredominante } from '$lib/metrica/final-acentual';
	import { continuaElPatron, leerMedidaYRima, type VersoAdicional } from '$lib/metrica/structural-additions';
	import { notacionConVersosAdicionales } from '$lib/metrica/medida-observada';
	import { formatGenerosIntervinientes } from '$lib/utils/generos-intervinientes';
	// Lectura editorial de una secuencia: identidad, construcción, observación y contexto.
	import { ArrowLeft, ArrowRight, ChevronDown, X } from 'lucide-svelte';
	import { portal } from '$lib/actions/portal';
	import ObservedRhymeGrid from '$lib/components/metrica/ObservedRhymeGrid.svelte';
	import ResumenFragmento from '$lib/components/metrica/ResumenFragmento.svelte';
	import { esExtensionExcepcional, rimaDelPatron } from '$lib/metrica/fragmentos';
	import { componerEsquemaEscrito, separarRegimen } from '$lib/metrica/esquema-rima-escrito';
	import { resolverRimaObservada, rimaAplicadaAlTramo } from '$lib/metrica/rima-observada';
	import { patronDeRimaDeFicha, unidadesDeRimaDeFicha } from './ficha-metric-adapter';
	import { construirSecuenciaPublica } from './construccion-metrica';
	import SequenceMetricConstruction from './SequenceMetricConstruction.svelte';
	import type { PublicPatronesConstruccion } from '$lib/types/public-construccion-metrica.types';
	import type {
		PublicFichaCaracterizacionRango,
		PublicFichaComentarioPublico,
		PublicFichaDesviacion,
		PublicFichaEsquemaRima,
		PublicFichaVariedad,
		SequenceModalPayload
	} from '$lib/types/public-ficha.types';
	import { renderMarkdown } from '$lib/utils/markdown';
	import { enunciationPassageLabel, enunciationType } from '$lib/metrica/enunciation';
	import type {
		ResolvedSequenceStructure,
		SequenceStructureTramo
	} from '$lib/utils/sequence-structure';
	import {
		buildSequenceMetreCoverage,
		buildSequenceRhymeSchemeOccurrences,
		formatMetricCount
	} from '$lib/components/metrica/metric-distribution';

	type SequenceModalStructure = ResolvedSequenceStructure<SequenceModalPayload>;

	interface MetricPart {
		key: string;
		label: string;
		vIni: number | null;
		vFin: number | null;
		schemes: string[];
		order: number;
	}

	interface FeatureGroup {
		label: string;
		values: string[];
	}

	const props = $props<{
		open: boolean;
		secuencia: SequenceModalPayload | null;
		patrones?: PublicPatronesConstruccion;
		structure: SequenceModalStructure | null;
		comentariosPublicos?: PublicFichaComentarioPublico[];
		index: number;
		total: number;
		canPrev: boolean;
		canNext: boolean;
		previousLabel?: string | null;
		nextLabel?: string | null;
		onClose: () => void;
		onPrev: () => void;
		onNext: () => void;
	}>();

	let dialogElement: HTMLDivElement | undefined = $state();

	$effect(() => {
		if (!props.open) return;
		const previouslyFocused = document.activeElement instanceof HTMLElement
			? document.activeElement
			: null;
		const previousOverflow = document.body.style.overflow;
		document.body.style.overflow = 'hidden';
		requestAnimationFrame(() => dialogElement?.focus());

		const handleKeydown = (event: KeyboardEvent) => {
			if (event.key === 'Escape') {
				event.preventDefault();
				props.onClose();
			} else if (event.key === 'ArrowLeft' && props.canPrev) {
				event.preventDefault();
				props.onPrev();
			} else if (event.key === 'ArrowRight' && props.canNext) {
				event.preventDefault();
				props.onNext();
			}
		};
		document.addEventListener('keydown', handleKeydown);

		return () => {
			document.removeEventListener('keydown', handleKeydown);
			document.body.style.overflow = previousOverflow;
			previouslyFocused?.focus();
		};
	});

	function formatJornadaLabel() {
		if (props.structure) return props.structure.jornada.label;
		if (props.secuencia?.jornada_num !== null && props.secuencia?.jornada_num !== undefined) {
			return `Jornada ${props.secuencia.jornada_num}`;
		}
		return 'Sin dato';
	}

	function formatCuadroLabel(cuadroNum: number | null) {
		return cuadroNum === null ? 'Sin cuadro' : `Cuadro ${cuadroNum}`;
	}

	function formatCuadroSummary() {
		if (props.structure) {
			if (!props.structure.spansMultipleCuadros) return props.structure.startingCuadro.label;
			return `${props.structure.startingCuadro.label} → ${props.structure.endingCuadro.label}`;
		}
		if (props.secuencia?.cuadro_num !== null && props.secuencia?.cuadro_num !== undefined) {
			return formatCuadroLabel(props.secuencia.cuadro_num);
		}
		return 'Sin dato';
	}

	function formatTramoLabel(tramo: SequenceStructureTramo) {
		return `${formatCuadroLabel(tramo.cuadroNum)} (vv. ${tramo.vIni}–${tramo.vFin})`;
	}

	function humanize(value: string) {
		const text = value.replaceAll('_', ' ').trim();
		return text.length > 0 ? `${text.charAt(0).toLocaleUpperCase('es')}${text.slice(1)}` : 'Sin dato';
	}

	function formatIntervencionValue(value: string | null) {
		if (value === null) return 'Sin dato';
		if (value === 'sin_intervencion') return 'No';
		if (value === 'exclusiva') return 'Exclusiva';
		if (value === 'compartida') return 'Compartida';
		return humanize(value);
	}

	function formatNullableBoolean(value: boolean | null) {
		if (value === null) return 'Sin dato';
		return value ? 'Sí' : 'No';
	}

	function partKey(row: PublicFichaEsquemaRima, label: string) {
		if (row.realizacion_seccion_id) return `realizacion:${row.realizacion_id ?? row.eleccion_id}`;
		return `tratada:${row.realizacion_id ?? row.eleccion_id}:${row.seccion_id ?? label}`;
	}

	function buildMetricParts(sequence: SequenceModalPayload): MetricPart[] {
		const grouped = new Map<string, MetricPart>();
		for (const row of sequence.esquemas_rima ?? []) {
			const label = (row.realizacion_seccion_nombre ?? row.seccion_nombre ?? '').trim();
			if (!label) continue;
			const key = partKey(row, label);
			const isMaterialPart = Boolean(row.realizacion_seccion_id);
			const current = grouped.get(key) ?? {
				key,
				label,
				vIni: isMaterialPart ? row.realizacion_v_ini : null,
				vFin: isMaterialPart ? row.realizacion_v_fin : null,
				schemes: [],
				order:
					row.realizacion_seccion_orden ??
					row.seccion_orden ??
					row.realizacion_orden ??
					Number.MAX_SAFE_INTEGER
			};
			const notation = (row.notacion ?? row.nombre ?? '').trim();
			if (notation && !current.schemes.includes(notation)) current.schemes.push(notation);
			grouped.set(key, current);
		}

		const parts = [...grouped.values()].sort(
			(a, b) =>
				(a.vIni ?? Number.MAX_SAFE_INTEGER) - (b.vIni ?? Number.MAX_SAFE_INTEGER) ||
				a.order - b.order ||
				a.label.localeCompare(b.label, 'es')
		);
		const totals = new Map<string, number>();
		for (const part of parts) totals.set(part.label, (totals.get(part.label) ?? 0) + 1);
		const seen = new Map<string, number>();
		return parts.map((part) => {
			if ((totals.get(part.label) ?? 0) < 2) return part;
			const position = (seen.get(part.label) ?? 0) + 1;
			seen.set(part.label, position);
			return { ...part, label: `${part.label} ${position}` };
		});
	}

	function buildFeatureGroups(sequence: SequenceModalPayload, rasgosMostrados?: ReadonlySet<string>): FeatureGroup[] {
		const grouped = new Map<string, Set<string>>();
		for (const row of sequence.rasgos ?? []) {
			if (rasgosMostrados?.has(row.eleccion_id)) continue;
			const values = grouped.get(row.rasgo_nombre) ?? new Set<string>();
			values.add(row.valor_nombre);
			grouped.set(row.rasgo_nombre, values);
		}
		const final = finalPredominante(sequence.final_acentual_predominante);
		const hayEsdrujulosSistematicos = final === 'esdrujulo' &&
			['endecasilabo_suelto', 'endecasilabo_encadenado'].includes(sequence.forma_slug ?? '') &&
			(sequence.rasgos ?? []).some((row) => row.rasgo_slug === 'final_acentual' && row.valor_slug === 'esdrujulo');
		if (hayEsdrujulosSistematicos) {
			const especifico = (sequence.rasgos ?? []).find((row) =>
				row.rasgo_slug === 'final_acentual' && row.valor_slug === 'esdrujulo'
			);
			if (especifico) grouped.set(especifico.rasgo_nombre, new Set(['Esdrújulos sistemáticos']));
		}
		if (final && !hayEsdrujulosSistematicos) {
			grouped.set('Final acentual predominante', new Set([etiquetaFinal[final]]));
		}
		return [...grouped.entries()].map(([label, values]) => ({ label, values: [...values] }));
	}

	const metricForm = $derived(props.secuencia?.forma_nombre.trim() || 'Secuencia métrica');
	const construccion = $derived(props.open && props.secuencia
		? construirSecuenciaPublica(props.secuencia, props.patrones) : null);
	const hayConstruccion = $derived(construccion &&
		(construccion.filas.length || construccion.datos.length || construccion.notacionTirada ||
			construccion.cicloTirada || construccion.marcas.length || construccion.cadena || construccion.enlaceInterior));
	const metricArchitecture = $derived.by(() => {
		const architecture = props.secuencia?.arquitectura_nombre.trim() ?? '';
		if (!architecture || architecture.toLocaleLowerCase('es') === metricForm.toLocaleLowerCase('es')) {
			return null;
		}
		return architecture;
	});
	const schemes = $derived(
		props.secuencia ? buildSequenceRhymeSchemeOccurrences(props.secuencia) : []
	);
	const metres = $derived(props.secuencia ? buildSequenceMetreCoverage(props.secuencia) : []);
	const varieties = $derived.by(() => {
		const names = new Set(
			(props.secuencia?.variedades ?? []).map((row: PublicFichaVariedad) => row.variedad_nombre)
		);
		return [...names];
	});
	const metricParts = $derived(props.secuencia ? buildMetricParts(props.secuencia) : []);
	const features = $derived(props.secuencia ? buildFeatureGroups(props.secuencia, construccion?.rasgosMostrados) : []);
	const deviations = $derived(props.secuencia?.desviaciones ?? []);
	const rimaDeLaSecuencia = $derived(props.secuencia
		? resolverRimaObservada(props.secuencia.v_ini, props.secuencia.v_fin, patronDeRimaDeFicha(props.secuencia), deviations,
			unidadesDeRimaDeFicha(props.secuencia))
		: null);
	const medidasObservadas = $derived(deviations.flatMap((tramo: PublicFichaDesviacion) => {
		const silabas = tramo.metro_observado?.silabas;
		return tramo.dimension === 'metro' && typeof silabas === 'number' && silabas > 0
			? [{ v_ini: tramo.v_ini, v_fin: tramo.v_fin, silabas }]
			: [];
	}));
	const lecturaConAdicionales = $derived(props.secuencia && rimaDeLaSecuencia
		? notacionConVersosAdicionales(props.secuencia.v_ini, props.secuencia.v_fin, props.secuencia.patron_metro_base,
			deviations, medidasObservadas, (verso) => rimaDeLaSecuencia?.posicion(verso).signo ?? null)
		: null);
	const enunciationRanges = $derived(
		(props.secuencia?.caracterizaciones_rango ?? []).filter(
			(item: PublicFichaCaracterizacionRango) =>
				enunciationType(item.tipo_caracterizacion_rango_term) !== null
		)
	);
	const otherRanges = $derived(
		(props.secuencia?.caracterizaciones_rango ?? []).filter(
			(item: PublicFichaCaracterizacionRango) =>
				enunciationType(item.tipo_caracterizacion_rango_term) === null
		)
	);
	const hasObservedData = $derived(features.length > 0 || deviations.length > 0);
	const hasMetricDetail = $derived(
		schemes.length > 0 || metres.length > 0 || varieties.length > 0 || metricParts.length > 0
	);
	const synopsis = $derived((props.secuencia?.sinopsis ?? '').trim());
	const publicComments = $derived(props.comentariosPublicos ?? []);
	const hasEditorialContent = $derived(synopsis.length > 0 || publicComments.length > 0);
	const editorialHeading = $derived(
		synopsis.length > 0 && publicComments.length > 0
			? 'Sinopsis y notas'
			: synopsis.length > 0
				? 'Sinopsis'
				: 'Notas'
	);
</script>

{#if props.open && props.secuencia}
	<div
		use:portal
		class="fixed inset-0 z-[120] flex items-end justify-center sm:items-center sm:p-6 lg:p-10"
	>
		<button
			type="button"
			class="absolute inset-0"
			style="background: rgba(15, 15, 15, 0.78); backdrop-filter: blur(2px);"
			aria-label="Cerrar detalle de secuencia"
			onclick={props.onClose}
		></button>

		<div
			bind:this={dialogElement}
			class="relative z-[1] grid h-dvh w-full grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden bg-[color:var(--background)] shadow-2xl outline-none sm:h-auto sm:max-h-[calc(100dvh-3rem)] sm:rounded-xl sm:border sm:border-[color:var(--border)]"
			style="max-width: 56rem;"
			role="dialog"
			aria-modal="true"
			aria-labelledby="sequence-modal-title"
			tabindex="-1"
		>
			<header class="flex items-start justify-between gap-4 border-b border-t-4 border-[color:var(--border)] border-t-[color:var(--primary)] bg-white px-5 py-4 sm:px-8 sm:py-6">
				<div class="min-w-0">
					<p class="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.7rem] font-semibold uppercase tracking-[0.07em] text-[color:var(--muted-foreground)]">
						<span class="text-[color:var(--primary)]">Secuencia {props.index + 1} de {props.total}</span>
						<span>{formatJornadaLabel()}</span>
						<span>{formatCuadroSummary()}</span>
					</p>
					<h2 id="sequence-modal-title" class="leading-tight tracking-[-0.01em]">
						<span class="block text-xl font-semibold text-[color:var(--foreground)] sm:text-2xl">{metricForm}</span>
						{#if metricArchitecture}
							<span class="mt-1 block text-sm font-medium tracking-normal text-[color:var(--muted-foreground)] sm:text-base">{metricArchitecture}</span>
						{/if}
					</h2>
					<p class="mt-1.5 text-sm text-[color:var(--muted-foreground)]">
						{#if props.secuencia.v_ini === props.secuencia.v_fin}
							Verso {props.secuencia.v_ini}
						{:else}
							Versos {props.secuencia.v_ini}–{props.secuencia.v_fin} ({props.secuencia.n_versos} versos)
						{/if}
					</p>
				</div>
				<button
					type="button"
					class="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-transparent text-[color:var(--muted-foreground)] transition-[color,background-color,border-color,box-shadow] hover:border-[color:var(--border)] hover:bg-[color:var(--gray-100)] hover:text-[color:var(--foreground)] hover:shadow-sm active:bg-[color:var(--gray-200)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--primary)]"
					style="display: flex; align-items: center; justify-content: center; padding: 0;"
					aria-label="Cerrar"
					onclick={props.onClose}
				>
					<X class="h-5 w-5" aria-hidden="true" />
				</button>
			</header>

			<div class="overflow-y-auto overscroll-contain px-5 sm:px-8">
				<section class="border-b border-[color:var(--border)] py-6 sm:py-7">
					<h3 class="mb-4 text-base font-semibold">Construcción métrica</h3>

					{#if construccion && hayConstruccion}
						{#key props.secuencia?.secuencia_id}
							<SequenceMetricConstruction {construccion} />
						{/key}
					{:else if !construccion && hasMetricDetail}
						<dl class="divide-y divide-[color:var(--border)] rounded-lg border border-[color:var(--border)] bg-white text-sm">
							{#if metres.length > 0}
								<div class="grid gap-2 px-4 py-3.5 sm:grid-cols-[9rem_1fr] sm:gap-5">
									<dt class="font-medium text-[color:var(--muted-foreground)]">{metres.length === 1 ? 'Metro' : 'Metros'}</dt>
									<dd class="space-y-1">
										{#each metres as metre (metre.label)}
											<div class="flex flex-wrap items-baseline justify-between gap-3 leading-6">
												<span>{metre.label}</span>
												<span class="rounded-full bg-[color:var(--muted)] px-2 py-0.5 text-xs text-[color:var(--muted-foreground)]">{metre.versos} vv.</span>
											</div>
										{/each}
									</dd>
								</div>
							{/if}

							{#if schemes.length > 0}
								<div class="grid gap-2 px-4 py-3.5 sm:grid-cols-[9rem_1fr] sm:gap-5">
									<dt class="font-medium text-[color:var(--muted-foreground)]">{schemes.length === 1 ? 'Esquema de rima' : 'Esquemas de rima'}</dt>
									<dd class="space-y-2">
										{#each schemes as scheme (`${scheme.unidad}:${scheme.label}`)}
											<div class="flex flex-wrap items-baseline justify-between gap-3 leading-6">
												<span class="font-mono font-medium tracking-wide">{scheme.label}</span>
												{#if scheme.cantidad > 1 || schemes.length > 1}
													<span class="rounded-full bg-[color:var(--muted)] px-2 py-0.5 text-xs text-[color:var(--muted-foreground)]">{formatMetricCount(scheme)}</span>
												{/if}
											</div>
										{/each}
									</dd>
								</div>
							{/if}

							{#if varieties.length > 0}
								<div class="grid gap-2 px-4 py-3.5 sm:grid-cols-[9rem_1fr] sm:gap-5">
									<dt class="font-medium text-[color:var(--muted-foreground)]">{varieties.length === 1 ? 'Variedad' : 'Variedades'}</dt>
									<dd>{varieties.join(', ')}</dd>
								</div>
							{/if}
						</dl>

						{#if metricParts.length > 0}
							<ol class="mt-4 grid gap-2 sm:grid-cols-2" aria-label="Partes de la construcción métrica">
								{#each metricParts as part (part.key)}
									<li class="rounded-r-md border-l-2 border-[color:var(--primary)] bg-[color:var(--muted)] px-3.5 py-3 text-sm">
										<div class="flex flex-wrap items-baseline justify-between gap-2">
											<strong class="font-semibold">{part.label}</strong>
											{#if part.vIni !== null && part.vFin !== null}
												<span class="text-xs text-[color:var(--muted-foreground)]">vv. {part.vIni}–{part.vFin}</span>
											{/if}
										</div>
										{#if part.schemes.length > 0}
											<p class="mt-1 font-mono text-xs tracking-wide">{part.schemes.join(', ')}</p>
										{/if}
									</li>
								{/each}
							</ol>
						{/if}
					{:else}
						<p class="text-sm text-[color:var(--muted-foreground)]">
							No hay otros datos de construcción para esta secuencia.
						</p>
					{/if}
				</section>

				{#if hasObservedData}
					<section class="border-b border-[color:var(--border)] py-6">
						<h3 class="mb-4 text-base font-semibold">Lo observado</h3>
						{#if features.length > 0}
							<dl class="space-y-3 text-sm">
								{#each features as feature (feature.label)}
									<div class="grid gap-1 sm:grid-cols-[11rem_1fr] sm:gap-4">
										<dt class="text-[color:var(--muted-foreground)]">{feature.label}</dt>
										<dd>{feature.values.join(', ')}</dd>
									</div>
								{/each}
							</dl>
						{/if}

						{#if deviations.length > 0}
							<ul class:mt-5={features.length > 0} class="space-y-3">
								{#each deviations as deviation, deviationIndex (`${deviation.v_ini}:${deviation.v_fin}:${deviation.dimension}:${deviationIndex}`)}
									{@const rimaAplicada = rimaDeLaSecuencia && esExtensionExcepcional(deviation) &&
										(deviation.forma_del_tramo || deviation.notacion_rima_del_tramo || deviation.posiciones_del_patron?.length)
										? rimaAplicadaAlTramo(rimaDeLaSecuencia, deviation) : null}
									{@const rimaDelTramo = deviation.forma_del_tramo?.esquema ?? deviation.notacion_rima_del_tramo}
									{@const esquema = rimaAplicada
										? componerEsquemaEscrito(rimaAplicada, separarRegimen(rimaDelTramo ?? '').regimen)
										: rimaDelTramo}
									<li class="border-l-2 border-[color:var(--orange)] pl-3 text-sm">
										<div class="flex flex-wrap items-start justify-between gap-2">
											<div>
												<p class="text-xs uppercase tracking-[0.05em] text-[color:var(--muted-foreground)]">
													Desviación de {humanize(deviation.dimension)}
												</p>
												<p class="font-semibold">
													{#if deviation.forma_del_tramo}Forma dentro de la tirada
													{:else if deviation.notacion_rima_observada || deviation.esquema_rima_observado}Esquema observado
													{:else if deviation.dimension === 'metro' && deviation.relacion_norma === 'menor_que_norma'}Menos sílabas de las esperadas
													{:else if deviation.dimension === 'metro' && deviation.relacion_norma === 'mayor_que_norma'}Más sílabas de las esperadas
													{:else if deviation.dimension === 'estructura' && deviation.relacion_norma === 'falta'}Laguna textual
													{:else if continuaElPatron(deviation)}Versos adicionales en la estrofa
													{:else if deviation.relacion_norma === 'extension_excepcional'}Número de versos distinto del esperado
													{:else}{humanize(deviation.relacion_norma)}{/if}
												</p>
											</div>
											<span class="text-xs text-[color:var(--muted-foreground)]">
												{#if deviation.v_ini === deviation.v_fin}
													v. {deviation.v_ini}
												{:else}
													vv. {deviation.v_ini}–{deviation.v_fin}
												{/if}
											</span>
										</div>
										{#if deviation.forma_del_tramo}
											<div class="mt-1.5">
												<p>{deviation.forma_del_tramo.forma}, {deviation.forma_del_tramo.arquitectura}</p>
												{#if esquema}<p class="font-mono">{separarRegimen(esquema).notacion}</p>{/if}
												{#if esquema && separarRegimen(esquema).regimen}
													<p>Rima {separarRegimen(esquema).regimen}</p>
												{/if}
											</div>
										{/if}
										{#if deviation.versos_adicionales?.length && !construccion}
											<p class="mt-1.5 font-mono">{deviation.versos_adicionales.map((dato: VersoAdicional) =>
												leerMedidaYRima(dato.silabas ?? null, rimaDeLaSecuencia?.posicion(dato.verso).signo ?? dato.rima)).join(' ')}</p>
											{#if lecturaConAdicionales}
												<p class="mt-1 text-xs">Esquema observado <span class="font-mono">{lecturaConAdicionales}</span></p>
											{/if}
										{/if}
										{#if deviation.metro_observado}
											<p class="mt-1.5">
												{deviation.metro_observado.nombre}
												{#if deviation.metro_observado.silabas != null}
													{deviation.metro_observado.nombre ? '(' : ''}{deviation.metro_observado.silabas}
													{deviation.metro_observado.silabas === 1 ? 'sílaba' : 'sílabas'}{deviation.metro_observado.nombre ? ')' : ''}
												{/if}
											</p>
										{:else if deviation.rasgo_observado}
											<p class="mt-1.5">{deviation.rasgo_observado.rasgo_nombre}: {deviation.rasgo_observado.nombre}</p>
										{:else if deviation.seccion_observada || deviation.repeticion_observada}
											<p class="mt-1.5">{deviation.seccion_observada?.nombre ?? deviation.repeticion_observada?.nombre}</p>
										{:else if deviation.esquema_rima_observado}
											<p class="mt-1.5">{deviation.esquema_rima_observado.nombre ?? deviation.esquema_rima_observado.notacion}</p>
										{/if}
										{#if props.secuencia && (deviation.notacion_rima_observada || deviation.esquema_rima_observado?.notacion)}
											<div class="mt-2">
												<ObservedRhymeGrid
													inicio={props.secuencia.v_ini}
													fin={props.secuencia.v_fin}
													patronBase={patronDeRimaDeFicha(props.secuencia)}
													desviaciones={deviations}
													tramo={deviation}
												/>
											</div>
										{/if}
										{#if props.secuencia && deviation.posiciones_del_patron?.length && !construccion}
											<div class="mt-2">
												<ResumenFragmento inicio={deviation.v_ini} fin={deviation.v_fin}
													posiciones={deviation.posiciones_del_patron}
													medidas={props.secuencia.patron_metro_base}
													{medidasObservadas}
													rimaDelTramo={rimaAplicada ?? rimaDelPatron(separarRegimen(rimaDelTramo ?? '').notacion)}
													rima={rimaDelPatron(patronDeRimaDeFicha(props.secuencia))} />
											</div>
										{/if}
										{#if deviation.notacion_rima_del_tramo}
											<p class="mt-1.5">Esquema de rima del tramo <span class="font-mono">{esquema}</span></p>
										{/if}
										{#if deviation.observaciones?.trim()}
											<p class="mt-1.5 text-[color:var(--muted-foreground)]">{deviation.observaciones}</p>
										{/if}
									</li>
								{/each}
							</ul>
						{/if}
					</section>
				{/if}

				<details class="group border-b border-[color:var(--border)]" open>
					<summary class="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 py-4 text-sm font-semibold [&::-webkit-details-marker]:hidden">
						<span>Contexto dramático</span>
						<ChevronDown class="h-4 w-4 text-[color:var(--muted-foreground)] transition-transform group-open:rotate-180" aria-hidden="true" />
					</summary>
					<div class="pb-6 text-sm">
						<div class="grid gap-7 sm:grid-cols-2 sm:gap-10">
							<section>
								<h4 class="mb-3 text-[0.68rem] font-semibold uppercase tracking-[0.07em] text-[color:var(--muted-foreground)]">Intervenciones</h4>
								<dl class="space-y-3">
									<div><dt class="text-xs text-[color:var(--muted-foreground)]">Género de quienes intervienen</dt><dd>{formatGenerosIntervinientes(props.secuencia.generos_intervinientes)}</dd></div>
									<div><dt class="text-xs text-[color:var(--muted-foreground)]">De figuras de donaire</dt><dd>{formatIntervencionValue(props.secuencia.intervencion_figuras_donaire)}</dd></div>
									<div><dt class="text-xs text-[color:var(--muted-foreground)]">De personajes sobrenaturales</dt><dd>{formatIntervencionValue(props.secuencia.intervencion_personajes_sobrenaturales)}</dd></div>
								</dl>
							</section>

							<section>
								<h4 class="mb-3 text-[0.68rem] font-semibold uppercase tracking-[0.07em] text-[color:var(--muted-foreground)]">Otras caracterizaciones</h4>
								<dl class="space-y-3">
									<div><dt class="text-xs text-[color:var(--muted-foreground)]">Versos partidos entre intervenciones</dt><dd>{formatNullableBoolean(props.secuencia.versos_partidos)}</dd></div>
									<div><dt class="text-xs text-[color:var(--muted-foreground)]">Cambio de espacio al inicio</dt><dd>{formatNullableBoolean(props.secuencia.inaugura_espacio)}</dd></div>
									<div><dt class="text-xs text-[color:var(--muted-foreground)]">Evento sobrenatural</dt><dd>{formatNullableBoolean(props.secuencia.evento_sobrenatural)}</dd></div>
								</dl>
							</section>
						</div>

						{#if props.structure?.tramos && props.structure.tramos.length > 1}
							<h4 class="mb-2 mt-6 text-[0.68rem] font-semibold uppercase tracking-[0.07em] text-[color:var(--muted-foreground)]">Tramos por cuadro</h4>
							<ol class="border-l border-[color:var(--border)] pl-4">
								{#each props.structure.tramos as tramo}
									<li class="py-1.5">{formatTramoLabel(tramo)}</li>
								{/each}
							</ol>
						{/if}

						{#if enunciationRanges.length > 0}
							<section class="mt-6">
								<h4 class="mb-3 text-[0.68rem] font-semibold uppercase tracking-[0.07em] text-[color:var(--muted-foreground)]">Enunciación</h4>
								<ol class="grid gap-2 sm:grid-cols-2">
									{#each enunciationRanges as caracterizacion (caracterizacion.caracterizacion_rango_id)}
										<li class="rounded-lg border border-[color:var(--border)] bg-white px-4 py-3.5">
											<div class="flex flex-wrap items-baseline justify-between gap-2">
								<strong class="font-semibold">{enunciationPassageLabel(caracterizacion.tipo_caracterizacion_rango_term)}</strong>
												<span class="rounded-full bg-[color:var(--muted)] px-2 py-0.5 text-xs text-[color:var(--muted-foreground)]">vv. {caracterizacion.v_ini}–{caracterizacion.v_fin}</span>
											</div>
											{#if caracterizacion.observaciones?.trim()}
												<p class="mt-2 leading-5 text-[color:var(--muted-foreground)]">{caracterizacion.observaciones}</p>
											{/if}
										</li>
									{/each}
								</ol>
							</section>
						{/if}

						{#if otherRanges.length > 0}
							<div class="mt-6">
								<h4 class="mb-2 text-sm font-semibold">Otras anotaciones por rango</h4>
								<ol class="border-l border-[color:var(--border)] pl-4">
									{#each otherRanges as caracterizacion (caracterizacion.caracterizacion_rango_id)}
										<li class="py-2">
											<div class="flex flex-wrap items-baseline justify-between gap-2">
												<span class="font-semibold">{caracterizacion.tipo_caracterizacion_rango_term}</span>
												<span class="text-xs text-[color:var(--muted-foreground)]">vv. {caracterizacion.v_ini}–{caracterizacion.v_fin}</span>
											</div>
											{#if caracterizacion.observaciones?.trim()}
												<p class="mt-1 text-[color:var(--muted-foreground)]">{caracterizacion.observaciones}</p>
											{/if}
										</li>
									{/each}
								</ol>
							</div>
						{/if}
					</div>
				</details>

				{#if hasEditorialContent}
					<details class="group" open>
						<summary class="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 py-4 text-sm font-semibold [&::-webkit-details-marker]:hidden">
							<span>{editorialHeading}</span>
							<ChevronDown class="h-4 w-4 text-[color:var(--muted-foreground)] transition-transform group-open:rotate-180" aria-hidden="true" />
						</summary>
						<div class="space-y-5 pb-6 text-sm leading-6">
							{#if synopsis}
								<section class="max-w-[46rem] text-[color:var(--gray-700)]">
									<div class="space-y-2">{@html renderMarkdown(synopsis)}</div>
								</section>
							{/if}

							{#if publicComments.length > 0}
								<section>
									<div class="space-y-3">
										{#each publicComments as comment (comment.comentario_id)}
											<div class="border-l-2 border-[color:var(--border)] pl-3">
												<div class="space-y-1">{@html renderMarkdown(comment.comentario)}</div>
											</div>
										{/each}
									</div>
								</section>
							{/if}
						</div>
					</details>
				{/if}
			</div>

			<footer class="grid grid-cols-2 border-t border-[color:var(--border)] bg-white">
				<button
					type="button"
					class="flex min-h-16 items-center gap-3 px-5 text-left text-sm transition-colors hover:bg-[color:var(--muted)] focus-visible:z-10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[color:var(--primary)] disabled:cursor-default disabled:opacity-40 sm:px-8"
					disabled={!props.canPrev}
					onclick={props.onPrev}
				>
					<ArrowLeft class="h-4 w-4 shrink-0" aria-hidden="true" />
					<span class="min-w-0">
						<span class="block text-[0.65rem] uppercase tracking-[0.05em] text-[color:var(--muted-foreground)]">Anterior</span>
						<span class="block truncate font-semibold">{props.previousLabel ?? 'Primera secuencia'}</span>
					</span>
				</button>
				<button
					type="button"
					class="flex min-h-16 items-center justify-end gap-3 border-l border-[color:var(--border)] px-5 text-right text-sm transition-colors hover:bg-[color:var(--muted)] focus-visible:z-10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[color:var(--primary)] disabled:cursor-default disabled:opacity-40 sm:px-8"
					disabled={!props.canNext}
					onclick={props.onNext}
				>
					<span class="min-w-0">
						<span class="block text-[0.65rem] uppercase tracking-[0.05em] text-[color:var(--muted-foreground)]">Siguiente</span>
						<span class="block truncate font-semibold">{props.nextLabel ?? 'Última secuencia'}</span>
					</span>
					<ArrowRight class="h-4 w-4 shrink-0" aria-hidden="true" />
				</button>
			</footer>
		</div>
	</div>
{/if}
