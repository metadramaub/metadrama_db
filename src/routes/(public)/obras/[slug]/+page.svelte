<script lang="ts">
	import FinalAcentualRecuento from '$lib/components/metrica/FinalAcentualRecuento.svelte';
	import { contarFinales } from '$lib/metrica/final-acentual';
	import { datacionDeObra, formatoDatacion } from '$lib/dataciones';
	import { portal } from '$lib/actions/portal';
	import { ChevronRight, List, X } from 'lucide-svelte';
	import Tabs from '$lib/components/ui/tabs.svelte';
	import Breadcrumb from '$lib/components/ui/Breadcrumb.svelte';
	import CitaDeFicha from '$lib/components/ficha/CitaDeFicha.svelte';
	import MetricBarcode from '$lib/components/metrica/MetricBarcode.svelte';
	import MusicNote from '$lib/components/metrica/MusicNote.svelte';
	import { rangosCantados, resumenCanto } from '$lib/components/metrica/barcode-canto';
	import MetricScheme from '$lib/components/metrica/MetricScheme.svelte';
	import IndicadoresDeSecuencia from '$lib/components/metrica/IndicadoresDeSecuencia.svelte';
	import MetricFormStrips from '$lib/components/metrica/MetricFormStrips.svelte';
	import MetricSlopeChart from '$lib/components/metrica/MetricSlopeChart.svelte';
	import MetricTraditionSplit from '$lib/components/metrica/MetricTraditionSplit.svelte';
	import MetricWorkSummary from '$lib/components/metrica/MetricWorkSummary.svelte';
	import MetricJornadaSummary from '$lib/components/metrica/MetricJornadaSummary.svelte';
	import MetricRunTable from '$lib/components/metrica/MetricRunTable.svelte';
	import MetricEnunciationSummary from '$lib/components/metrica/MetricEnunciationSummary.svelte';
	import MetricDramaticArticulation from '$lib/components/metrica/MetricDramaticArticulation.svelte';
	import MetricTransitions from '$lib/components/metrica/MetricTransitions.svelte';
	import MetricPhenomenaIndex from '$lib/components/metrica/MetricPhenomenaIndex.svelte';
	import MetricEvolution from '$lib/components/metrica/MetricEvolution.svelte';
	import MetricAnalysisHeading from '$lib/components/metrica/MetricAnalysisHeading.svelte';
	import { formasDeFilas, tramasDeFormas } from '$lib/components/metrica/diagrama-exportacion';
	import MetricBarcodeFigura, { type FilaDeBarras } from '$lib/components/metrica/MetricBarcodeFigura.svelte';
	import MetricDistributionPieFigura from '$lib/components/metrica/MetricDistributionPieFigura.svelte';
	import { leyendaDeTradiciones } from '$lib/components/metrica/MetricTraditionSplit.svelte';
	import FiguraDescargable from '$lib/components/figuras/FiguraDescargable.svelte';
	import { anioDeFicha } from '$lib/figuras/cita';
	import { CORTE_CUADRO, TINTA } from '$lib/figuras/tema';
	import type { FiguraDescargable as Figura, ItemLeyenda, ProcedenciaFigura } from '$lib/figuras/tipos';
	import StructureOutline from '$lib/components/metrica/StructureOutline.svelte';
	import MetricDistributionPie from '$lib/components/metrica/MetricDistributionPie.svelte';
	import SequenceDetailModal from '$lib/components/ficha/SequenceDetailModal.svelte';
	import FichaAutoriaBlock from '$lib/components/ficha/FichaAutoriaBlock.svelte';
	import FichaObservaciones from '$lib/components/ficha/FichaObservaciones.svelte';
	import InlineNotePopover from '$lib/components/ui/inline-note-popover.svelte';
	import OrcidIcon from '$lib/components/icons/OrcidIcon.svelte';
	import SequenceSynopsisView from '$lib/components/editor/SequenceSynopsisView.svelte';
	import {
		secuenciasToAnalizables,
		secuenciasToBarSegments,
		secuenciasToSchemeEntries
	} from '$lib/components/ficha/ficha-metric-adapter';
	import {
		SIN_FORMA,
		caracterizacionesDeLaObra,
		cierreDeJornadas,
		cortesDeCuadro,
		evolucionPorJornada,
		fichaTecnica,
		perfilDeFormas,
		perfilDeTradiciones,
		perfilPorJornada,
		tradicionesPorJornada,
		secuenciasPorForma,
		transiciones
	} from '$lib/metrica/analisis-ficha';
	import { buildSequenceSynopsisGroups } from '$lib/components/editor/sequence-synopsis';
	import { isSectionVisible, FICHA_SECTION_IDS } from '$lib/secciones-publicas';
	import type {
		SequenceModalPayload,
		PublicFichaComentarioPublico,
		PublicFichaSinopsisMetricaSecuencia,
		PublicFichaDistribucionForma
	} from '$lib/types/public-ficha.types';
	import { renderMarkdown } from '$lib/utils/markdown';
	import { colorForForma } from '$lib/utils/metric-colors';
	import { buildPhenomenaIndex } from '$lib/metrica/phenomena-index';
	import type { MetricDistributionSlice } from '$lib/components/metrica/metric-display.types';
	import {
		resolveSequenceStructures,
		type ResolvedSequenceStructure
	} from '$lib/utils/sequence-structure';
	import type { PageData } from './$types';

	let { data } = $props<{ data: PageData }>();

	type TabId =
		| 'estructura'
		| 'esquema'
		| 'analisis'
		| 'sinopsis_metrica'
		| 'observaciones'
		| 'bibliografia';
	type MetricViewMode = 'obra_completa' | 'por_jornadas';
	const opcionesDeAmbito: { valor: MetricViewMode; etiqueta: string }[] = [
		{ valor: 'obra_completa', etiqueta: 'Obra completa' },
		{ valor: 'por_jornadas', etiqueta: 'Por jornadas' }
	];
	type PieValueMode = 'percent' | 'absolute';
	type ResolvedPublicSequence = ResolvedSequenceStructure<SequenceModalPayload>;

	let activeTab = $state<TabId>('estructura');
	let menuAnalisis = $state<HTMLElement>();

	function cerrarIndiceYEnfocar(id: string) {
		menuAnalisis?.hidePopover();
		requestAnimationFrame(() => document.getElementById(id)?.focus({ preventScroll: true }));
	}
	let estructuraAbierta = $state(false);

	// Se cierra con Escape, como el detalle de secuencia: dos ventanas que se cierran distinto
	// se sienten como dos aplicaciones.
	$effect(() => {
		if (!estructuraAbierta) return;
		const alPulsar = (evento: KeyboardEvent) => {
			if (evento.key === 'Escape') estructuraAbierta = false;
		};
		document.addEventListener('keydown', alPulsar);
		return () => document.removeEventListener('keydown', alPulsar);
	});
	let metricViewMode = $state<MetricViewMode>('obra_completa');
	let vistaTradiciones = $state<MetricViewMode>('obra_completa');
	let pieValueMode = $state<PieValueMode>('percent');
	let mostrarCanto = $state(false);
	let mostrarIndicadores = $state(false);
	// Forma resaltada al pasar el ratón por la leyenda del pie. Se aísla por grupo
	// ('obra' o el id de jornada) para que en modo por-jornadas solo ilumine el
	// barcode/pie de esa jornada, no los de las demás.
	let hoveredForma = $state<{ groupId: string; forma: string } | null>(null);

	function formaForGroup(groupId: string): string | null {
		return hoveredForma && hoveredForma.groupId === groupId ? hoveredForma.forma : null;
	}
	let selectedSequenceId = $state<string | null>(null);

	const ficha = $derived(data.ficha);
	const obra = $derived(ficha.obra);
	const estadoTerm = $derived((obra.estado_term ?? '').trim().toLowerCase());
	const isEditorialPreview = $derived(
		estadoTerm === 'vista_previa' || estadoTerm === 'listo_para_publicar'
	);
	const dashboardObraHref = $derived(`/dashboard/obras/${obra.obra_id}?tab=revision`);

	// --- Visibilidad de secciones (resuelve el pendiente B: ocultar, no vaciar) ---
	const show = (id: string) => isSectionVisible(data.sectionVisibility ?? {}, id);
	const showAutoria = $derived(show(FICHA_SECTION_IDS.autoria));
	const showFuentes = $derived(show(FICHA_SECTION_IDS.fuentes));
	const showMetrica = $derived(show(FICHA_SECTION_IDS.metrica));
	const showSinopsisMetrica = $derived(show(FICHA_SECTION_IDS.sinopsisMetrica));
	const showObservaciones = $derived(show(FICHA_SECTION_IDS.observaciones));
	const showBibliografia = $derived(show(FICHA_SECTION_IDS.bibliografia));
	const showComentarios = $derived(show(FICHA_SECTION_IDS.comentarios));

	// --- Estructura métrica ---
	const jornadas = $derived.by(() =>
		[...ficha.estructura.jornadas].sort((a, b) => a.jornada_num - b.jornada_num)
	);
	const cuadros = $derived.by(() =>
		[...ficha.estructura.cuadros].sort((a, b) => a.v_ini - b.v_ini || a.cuadro_num - b.cuadro_num)
	);
	/**
	 * Una secuencia sin forma anotada no se llama como el término interno que la base le pone por
	 * defecto («sin_estrofa»): se dice lo que es, con el mismo nombre que ya le da el análisis.
	 */
	const secuenciasOrdenadas = $derived.by(() =>
		[...ficha.metrica.secuencias]
			.map((secuencia) =>
				secuencia.forma_slug
					? secuencia
					: { ...secuencia, forma_nombre: SIN_FORMA, arquitectura_nombre: SIN_FORMA }
			)
			.sort((a, b) => a.v_ini - b.v_ini)
	);
	const resolvedPublicSequences = $derived.by(() =>
		resolveSequenceStructures({ secuencias: secuenciasOrdenadas, jornadas, cuadros })
	);
	const totalVersos = $derived.by(() => {
		const fromObra = obra.total_versos ?? 0;
		const fromJornadas = jornadas.reduce((max, j) => Math.max(max, j.v_fin), 0);
		const fromSecuencias = secuenciasOrdenadas.reduce((max, s) => Math.max(max, s.v_fin), 0);
		return Math.max(1, fromObra, fromJornadas, fromSecuencias);
	});
	const tabs = $derived.by(() => {
		const items: { id: TabId; label: string }[] = [];
		// **Las pestañas nombran preguntas del lector, no tipos de dato.** «De un vistazo» contesta
		// qué obra es esta; «Esquema métrico», qué hay en cada verso.
		if (showMetrica) items.push({ id: 'estructura', label: 'De un vistazo' });
		if (showMetrica) items.push({ id: 'esquema', label: 'Esquema métrico' });
		if (showMetrica) items.push({ id: 'analisis', label: 'Análisis' });
		if (showSinopsisMetrica) items.push({ id: 'sinopsis_metrica', label: 'Sinopsis' });
		if (showObservaciones) items.push({ id: 'observaciones', label: 'Observaciones' });
		if (showBibliografia) items.push({ id: 'bibliografia', label: 'Bibliografía métrica' });
		return items;
	});

	const datacionLabel = $derived(formatoDatacion(datacionDeObra(obra)));
	const fuenteDatacion = $derived((datacionDeObra(obra).fuente ?? '').trim());
	const variantesLabel = $derived((obra.variantes_titulo ?? []).join(' | '));
	const editorOrcid = $derived((obra.autor_ficha_orcid_publico ?? '').trim());
	const editorOrcidHref = $derived.by(() => {
		if (!editorOrcid) return '';
		if (/^https?:\/\//i.test(editorOrcid)) return editorOrcid;
		return `https://orcid.org/${editorOrcid}`;
	});
	/**
	 * Un día de la vida de la ficha, sin hora: se guarda, pero al lector no le dice nada. En la hora
	 * de Madrid, que es la del proyecto, y para que el servidor y el navegador escriban el mismo día.
	 */
	function diaDeLaFicha(iso: string | null | undefined): string | null {
		if (!iso) return null;
		const date = new Date(iso);
		if (Number.isNaN(date.valueOf())) return null;
		return new Intl.DateTimeFormat('es-ES', { dateStyle: 'long', timeZone: 'Europe/Madrid' }).format(date);
	}
	/**
	 * La versión que se cita: la del último cambio publicado; si no la hay, la publicación; y en una
	 * vista previa, la última escritura en la obra. De aquí sale el año de la cita.
	 */
	const fechaDeLaVersion = $derived(
		data.datosActualizados ?? obra.fecha_publicacion ?? obra.updated_at
	);
	/** Sin fecha —una vista previa, o un JSON anterior a la columna— no se enseña nada. */
	const publicadaLabel = $derived(diaDeLaFicha(obra.fecha_publicacion));
	/**
	 * La última vez que cambió lo publicado, del artefacto y no de `updated_at`, que no se mueve con
	 * la anotación. Solo se dice si cae en otro día que la publicación.
	 */
	const actualizadaLabel = $derived.by(() => {
		const dia = diaDeLaFicha(data.datosActualizados);
		return dia && dia !== publicadaLabel ? dia : null;
	});

	// Colores por forma (compartidos entre barcode y pie). Clave = slug estable de
	// la forma raíz; color resuelto por slug + gama (tipo_forma).
	const colorByForma = $derived.by(() => {
		const map: Record<string, string> = {};
		for (const item of ficha.metrica.distribucion_formas) {
			const key = item.forma_slug ?? SIN_FORMA;
			if (!map[key]) map[key] = colorForForma({ slug: key, tipoForma: item.forma_tipo_forma });
		}
		for (const secuencia of secuenciasOrdenadas) {
			const key = secuencia.forma_slug ?? secuencia.forma_nombre;
			if (!map[key]) map[key] = colorForForma({ slug: key, tipoForma: secuencia.tipo_forma });
		}
		return map;
	});

	// Slices de la distribución obra-completa con clave de color (slug) explícita.
	const distribucionFormasSlices = $derived.by(() =>
		ficha.metrica.distribucion_formas.map((item: PublicFichaDistribucionForma) => ({
			forma: item.forma_slug ? item.forma : SIN_FORMA,
			colorKey: item.forma_slug ?? SIN_FORMA,
			versos: item.versos,
			porcentaje: item.porcentaje
		}))
	);

	// Adaptación a segmentos genéricos del barcode (incluye subtipos como subsegments).
	const barSegments = $derived.by(() => secuenciasToBarSegments(secuenciasOrdenadas));

	const jornadaMarkers = $derived.by(() =>
		jornadas.map((j) => j.v_fin).filter((m) => m > 0 && m < totalVersos)
	);
	const cuadroMarkers = $derived.by(() =>
		cuadros.map((c) => c.v_fin).filter((m) => m > 0 && m < totalVersos)
	);

	const segmentsByJornada = $derived.by(() => {
		const map = new Map<string, ReturnType<typeof secuenciasToBarSegments>>();
		for (const item of resolvedPublicSequences) {
			if (!item.jornada.jornadaId) continue;
			const current = map.get(item.jornada.jornadaId) ?? [];
			current.push(secuenciasToBarSegments([item.sequence])[0]);
			map.set(item.jornada.jornadaId, current);
		}
		return map;
	});
	const cuadroMarkersByJornada = $derived.by(() => {
		const map = new Map<string, number[]>();
		for (const jornada of jornadas) {
			map.set(
				jornada.jornada_id,
				cuadros.filter((c) => c.jornada_id === jornada.jornada_id).map((c) => c.v_fin)
			);
		}
		return map;
	});
	function buildMetricDistribution(sequences: SequenceModalPayload[]): MetricDistributionSlice[] {
		const total = sequences.reduce((sum, sequence) => sum + (sequence.n_versos ?? 0), 0);
		// Agrupa por forma raíz usando el slug como clave estable; conserva la
		// etiqueta visible y el tipo_forma (gama) para el color.
		const byForma = new Map<string, { forma: string; colorKey: string; tipoForma: string | null; versos: number }>();
		for (const sequence of sequences) {
			const versos = sequence.n_versos ?? 0;
			if (versos <= 0) continue;
			const colorKey = sequence.forma_slug ?? sequence.forma_nombre;
			const current = byForma.get(colorKey);
			if (current) {
				current.versos += versos;
			} else {
				byForma.set(colorKey, {
					forma: sequence.forma_nombre,
					colorKey,
					tipoForma: sequence.tipo_forma,
					versos
				});
			}
		}
		return [...byForma.values()]
			.map((entry) => ({
				forma: entry.forma,
				colorKey: entry.colorKey,
				versos: entry.versos,
				porcentaje: total > 0 ? Math.round((entry.versos / total) * 10000) / 100 : 0
			}))
			.sort((a, b) => b.versos - a.versos || a.forma.localeCompare(b.forma, 'es'));
	}
	const metricProfilesByJornada = $derived.by(() =>
		jornadas.map((jornada) => {
			const sequences = resolvedPublicSequences
				.filter((item) => item.jornada.jornadaId === jornada.jornada_id)
				.map((item) => item.sequence);
			return {
				jornada,
				sequences,
				distribution: buildMetricDistribution(sequences),
				summary: fichaTecnica(secuenciasToAnalizables(sequences)),
				canto: resumenCanto(secuenciasToAnalizables(sequences))
			};
		})
	);
	const sinopsisMetricaSequences = $derived.by(
		(): PublicFichaSinopsisMetricaSecuencia[] => ficha.sinopsis_metrica?.secuencias ?? []
	);
	// Las secuencias de sinopsis ya traen forma_slug/tipo_forma
	// desde la RPC, así que el color del borde sale directo (igual que barcode/pie).
	const sinopsisMetricaGroups = $derived.by(() =>
		buildSequenceSynopsisGroups({
			secuencias: sinopsisMetricaSequences,
			jornadas,
			cuadros
		})
	);
	const sinopsisMetricaMissingCount = $derived.by(
		() => sinopsisMetricaSequences.filter((secuencia) => !(secuencia.sinopsis ?? '').trim()).length
	);

	// --- Modal de secuencia ---
	const selectedSequenceIndex = $derived.by(() => {
		if (!selectedSequenceId) return -1;
		return resolvedPublicSequences.findIndex((i) => i.sequence.secuencia_id === selectedSequenceId);
	});
	const selectedSequenceStructure = $derived.by((): ResolvedPublicSequence | null =>
		selectedSequenceIndex < 0 ? null : (resolvedPublicSequences[selectedSequenceIndex] ?? null)
	);
	const selectedSequence = $derived.by(() => selectedSequenceStructure?.sequence ?? null);
	const previousSequenceLabel = $derived.by(() =>
		selectedSequenceIndex > 0
			? (resolvedPublicSequences[selectedSequenceIndex - 1]?.sequence.forma_nombre ?? null)
			: null
	);
	const nextSequenceLabel = $derived.by(() =>
		selectedSequenceIndex >= 0 && selectedSequenceIndex < resolvedPublicSequences.length - 1
			? (resolvedPublicSequences[selectedSequenceIndex + 1]?.sequence.forma_nombre ?? null)
			: null
	);

	const comentariosPublicos = $derived<PublicFichaComentarioPublico[]>(
		ficha.comentarios_publicos ?? []
	);
	const comentariosPorSecuencia = $derived.by(() => {
		const map = new Map<string, PublicFichaComentarioPublico[]>();
		for (const c of comentariosPublicos) {
			if (!c.secuencia_id) continue;
			const cur = map.get(c.secuencia_id) ?? [];
			cur.push(c);
			map.set(c.secuencia_id, cur);
		}
		return map;
	});
	const selectedSequenceComments = $derived.by(() =>
		selectedSequenceId ? (comentariosPorSecuencia.get(selectedSequenceId) ?? []) : []
	);
	const secuenciasDeAclaraciones = $derived.by(() =>
		[...new Map([...sinopsisMetricaSequences, ...secuenciasOrdenadas].map((s) => [s.secuencia_id, s])).values()]
	);

	function openSequenceModal(id: string) {
		selectedSequenceId = id;
	}
	function closeSequenceModal() {
		selectedSequenceId = null;
	}
	function openPrevSequence() {
		if (selectedSequenceIndex <= 0) return;
		selectedSequenceId = resolvedPublicSequences[selectedSequenceIndex - 1]?.sequence.secuencia_id ?? null;
	}
	function openNextSequence() {
		if (selectedSequenceIndex < 0 || selectedSequenceIndex >= resolvedPublicSequences.length - 1) return;
		selectedSequenceId = resolvedPublicSequences[selectedSequenceIndex + 1]?.sequence.secuencia_id ?? null;
	}

	const schemeEntries = $derived(secuenciasToSchemeEntries(secuenciasOrdenadas, data.arquitecturasPorForma));

	/** Los cuadros con su rango, numerados de corrido: la banda no sabe de jornadas. */
	const cuadrosConRango = $derived(
		[...cuadros]
			.sort((a, b) => a.v_ini - b.v_ini)
			.map((cuadro, indice) => ({
				numero: indice + 1,
				v_ini: cuadro.v_ini,
				v_fin: cuadro.v_fin
			}))
	);
	/**
	 * Los cortes del código de barras de pantalla, **con lo que empieza en cada uno**: al pasar por
	 * la raya se lee «Jornada 2 · desde el v. 1011», que es como se cita. Los cuadros se numeran de
	 * corrido, como en el resto de la ficha. Un cuadro que acaba donde acaba la jornada no lleva raya
	 * propia: ahí ya está la de la jornada.
	 */
	const rayasDeJornada = $derived(
		jornadas
			.slice(0, -1)
			.map((jornada, indice) => ({
				verse: jornada.v_fin,
				title: `Jornada ${jornadas[indice + 1].jornada_num}`
			}))
			.filter((corte) => corte.verse > 0 && corte.verse < totalVersos)
	);
	const rayasDeCuadro = $derived(
		cuadrosConRango
			.slice(0, -1)
			.map((cuadro) => ({ verse: cuadro.v_fin, title: `Cuadro ${cuadro.numero + 1}` }))
			.filter(
				(corte) =>
					corte.verse > 0 &&
					corte.verse < totalVersos &&
					!rayasDeJornada.some((jornada) => jornada.verse === corte.verse)
			)
	);
	/** Qué cortes enseñan su verso encima de la barra: los de la leyenda por la que se pasa. */
	let cortesALaVista = $state<'jornada' | 'cuadro' | null>(null);

	const analizables = $derived(secuenciasToAnalizables(secuenciasOrdenadas));
	const cantosDeLaObra = $derived(rangosCantados(analizables));
	const cantoDelPerfil = $derived(resumenCanto(analizables));
	const cantosVisibles = $derived(mostrarCanto ? cantosDeLaObra : []);

	const tecnica = $derived(fichaTecnica(analizables));
	const secuenciasPorFormaDeLaObra = $derived(secuenciasPorForma(analizables));
	const caracterizacionesEnunciativas = $derived(caracterizacionesDeLaObra(analizables));
	const cortesCuadro = $derived(cortesDeCuadro(analizables, cuadros));
	const extremosDeJornadas = $derived(cierreDeJornadas(analizables));
	const transicionesDeLaObra = $derived(transiciones(analizables));
	const phenomenaIndex = $derived(
		buildPhenomenaIndex(secuenciasOrdenadas, {
			sin_figuras_donaire: obra.sin_figuras_donaire ?? false,
			sin_personajes_sobrenaturales: obra.sin_personajes_sobrenaturales ?? false,
			sin_eventos_sobrenaturales: obra.sin_eventos_sobrenaturales ?? false
		})
	);

	/** El orden de apilado es el del reparto de toda la obra, igual en todas las jornadas. */
	const ordenDeFormas = $derived(
		perfilDeFormas(analizables).map((peso) => ({ forma: peso.forma, colorKey: peso.colorKey }))
	);

	// --- Gráficos descargables ---
	// Cada gráfico dice qué es y qué admite; lo que se descarga lo pinta él mismo en modo figura.
	// La cita y la licencia las pone `FiguraDescargable` a partir de esta procedencia.
	const procedenciaFigura = $derived<ProcedenciaFigura>({
		obraTitulo: obra.titulo,
		obraSlug: obra.slug,
		autorFicha: obra.autor_ficha_publico ?? null,
		anio: anioDeFicha(fechaDeLaVersion),
		actualizada: data.datosActualizados
	});
	const leyendaDeFormas = $derived<ItemLeyenda[]>(
		ordenDeFormas.map(({ forma, colorKey }) => ({
			etiqueta: forma,
			color: colorByForma[colorKey] ?? colorForForma({ slug: colorKey, tipoForma: null })
		}))
	);
	const tramasDelDiagrama = $derived(tramasDeFormas(filasExportables('obra-completa')));
	const contenidosMetricos = $derived([
		{ valor: 'obra-completa', etiqueta: 'Obra completa' },
		{ valor: 'todas-las-jornadas', etiqueta: 'Todas las jornadas' },
		...jornadas.map((j) => ({ valor: `jornada-${j.jornada_num}`, etiqueta: `Jornada ${j.jornada_num}`, jornada: `Jornada ${j.jornada_num}` }))
	]);
	const contenidoMetricoInicial = $derived(metricViewMode === 'obra_completa' ? 'obra-completa' : 'todas-las-jornadas');
	const figuraCodigoDeBarras = $derived<Figura>({
		titulo: 'Diagrama métrico',
		archivo: 'diagrama-metrico',
		admiteGrises: true,
		contenidos: contenidosMetricos,
		contenidoInicial: contenidoMetricoInicial,
		cantoInicial: cantosDeLaObra.length ? mostrarCanto : undefined,
		rotulosBlancoNegro: true,
		leyenda: (opciones) => {
			const filas = filasExportables(opciones.contenido);
			return [
				...formasDeFilas(filas).map((f): ItemLeyenda => ({
					etiqueta: opciones.paleta === 'grises' && opciones.rotulos === 'numeros' ? `${f.numero}. ${f.forma}` : f.forma,
					color: colorByForma[f.clave] ?? TINTA.neutro,
					muestra: 'bloque',
					trama: opciones.paleta === 'grises' ? tramasDelDiagrama[f.clave] : undefined
				})),
				...(filas.some((f) => f.cortesJornada?.some((v) => v >= f.desde && v < f.hasta))
					? [{ etiqueta: 'Cambio de jornada', color: TINTA.texto, muestra: 'linea' as const }] : []),
				...(filas.some((f) => f.cortesCuadro?.some((v) => v >= f.desde && v < f.hasta))
					? [{ etiqueta: 'Cambio de cuadro', color: CORTE_CUADRO.color, muestra: 'linea-discontinua' as const, anchoLinea: CORTE_CUADRO.ancho, trazosLinea: CORTE_CUADRO.trazos }] : [])
			];
		}
	});
	function filasExportables(contenido = 'obra-completa'): FilaDeBarras[] {
		return contenido === 'obra-completa'
			? [
					{
						etiqueta: 'Obra completa',
						desde: 1,
						hasta: totalVersos,
						segmentos: barSegments,
						cortesJornada: jornadaMarkers,
						cortesCuadro: cuadroMarkers,
						jornadas:
							jornadas.length > 1
								? jornadas.map((jornada) => ({
										etiqueta: `Jornada ${jornada.jornada_num}`,
										desde: jornada.v_ini,
										hasta: jornada.v_fin
									}))
								: []
					}
				]
			: jornadas.filter((j) => contenido === 'todas-las-jornadas' || contenido === `jornada-${j.jornada_num}`).map((jornada) => ({
					etiqueta: `Jornada ${jornada.jornada_num}`,
					desde: jornada.v_ini,
					hasta: jornada.v_fin,
					segmentos: segmentsByJornada.get(jornada.jornada_id) ?? [],
					cortesCuadro: cuadroMarkersByJornada.get(jornada.jornada_id) ?? []
				}));
	}
	const figuraPerfil = $derived<Figura>({
		titulo: 'Perfil métrico',
		archivo: 'perfil-metrico',
		admiteGrises: true,
		contenidos: contenidosMetricos,
		contenidoInicial: contenidoMetricoInicial
	});
	function gruposPerfilExportables(contenido = 'obra-completa') {
		if (contenido === 'obra-completa') return [{ titulo: null, items: distribucionFormasSlices, canto: cantoDelPerfil }];
		return metricProfilesByJornada
			.filter((perfil) => contenido === 'todas-las-jornadas' || contenido === `jornada-${perfil.jornada.jornada_num}`)
			.map((perfil) => ({
				titulo: `Jornada ${perfil.jornada.jornada_num}`,
				items: perfil.distribution,
				canto: perfil.canto
			}));
	}
	const figuraFranjas = $derived<Figura>({
		titulo: 'Formas a lo largo de la obra',
		archivo: 'donde-cae-cada-forma',
		admiteGrises: true,
		leyenda: () =>
			jornadas.length > 1
				? [{ etiqueta: 'Cambio de jornada', color: TINTA.tenue, muestra: 'linea' }]
				: []
	});
	const figuraPendientes = $derived<Figura>({
		titulo: 'Peso de cada forma por jornada',
		archivo: 'peso-de-cada-forma-por-jornada',
		admiteGrises: true,
		// Las que van en gris no llevan nombre en el gráfico: los lleva la leyenda de la figura.
		leyenda: () =>
			pendientesMenores.map(({ forma }) => ({ etiqueta: forma, color: '#bdbdbd', muestra: 'linea' as const }))
	});
	const evolucion = $derived(
		perfilPorJornada(analizables).map((jornada) => ({
			etiqueta: `Jornada ${jornada.jornada}`,
			valores: jornada.formas.map((forma) => ({ colorKey: forma.colorKey, versos: forma.versos }))
		}))
	);

	/** Cada forma con sus secuencias, para ver dónde se concentra. */
	const franjas = $derived(
		perfilDeFormas(analizables).map((peso) => ({
			forma: peso.forma,
			colorKey: peso.colorKey,
			porcentaje: peso.porcentaje,
			secuencias: analizables
				.filter((s) => (s.forma_slug ?? SIN_FORMA) === peso.colorKey)
				.map((s) => ({ secuencia_id: s.secuencia_id, v_ini: s.v_ini, v_fin: s.v_fin }))
		}))
	);
	const tradicionGlobal = $derived(perfilDeTradiciones(analizables));
	const tradicionesDeLaObra = $derived({
		momento: 'Obra completa',
		espanola: tradicionGlobal.espanola.porcentaje,
		italiana: tradicionGlobal.italiana.porcentaje,
		sinTradicion: tradicionGlobal.sinTradicion.porcentaje
	});
	const tradiciones = $derived(tradicionesPorJornada(analizables));

	const momentos = $derived(evolucion.map((serie) => serie.etiqueta));

	/**
	 * Cada forma seguida jornada a jornada, en porcentaje de esa jornada.
	 *
	 * **Un cero es un dato**: quiere decir que la forma no está en esa jornada, y que aparezca en la
	 * siguiente es una de las tres cosas que el gráfico viene a contestar.
	 */
	const pendientes = $derived(
		// Sin «Sin forma anotada»: es un hueco de la anotación, no una forma cuyo peso cambie.
		ordenDeFormas
			.filter(({ colorKey }) => colorKey !== SIN_FORMA)
			.map(({ forma, colorKey }) => ({
			forma,
			colorKey,
			valores: perfilPorJornada(analizables).map(
				(jornada) => jornada.formas.find((f) => f.colorKey === colorKey)?.porcentaje ?? 0
			)
		}))
	);

	/**
	 * **Cinco formas en color y el resto en gris**, o todas. Con diez líneas entre el 0 y el 20 % no
	 * se lee ninguna; las cinco que más pesan en la obra se nombran con holgura, y las demás siguen
	 * ahí, en segundo plano, nombradas debajo. Solo se ofrece si hay más de cinco.
	 */
	const PENDIENTES_PRINCIPALES = 5;
	let pendientesTodas = $state(false);
	const pendientesDestacadas = $derived(
		pendientesTodas || pendientes.length <= PENDIENTES_PRINCIPALES ? null : PENDIENTES_PRINCIPALES
	);
	const pendientesMenores = $derived(
		pendientesDestacadas === null ? [] : pendientes.slice(pendientesDestacadas)
	);

	const evolucionDeLaObra = $derived(evolucionPorJornada(analizables));

	const indiceAnalisis = $derived.by(() =>
		[
			{
				grupo: 'Estructura y cambios métricos',
				items: [
					{ id: 'analisis-donde-cae', label: 'Formas a lo largo de la obra', hay: franjas.length > 0 },
					{ id: 'analisis-articulacion', label: 'Jornadas y cuadros', hay: true },
					{ id: 'analisis-transiciones', label: 'Transiciones entre formas', hay: transicionesDeLaObra.length > 0 }
				]
			},
			{
				grupo: 'Reparto de los versos',
				items: [
					{ id: 'analisis-como-cambia', label: 'Peso de cada forma por jornada', hay: momentos.length >= 2 },
					{ id: 'analisis-tradiciones', label: 'Españolas e italianas', hay: tradicionGlobal.total > 0 }
				]
			},
			{
				grupo: 'Secuencias y formas',
				items: [
					{ id: 'analisis-evolucion', label: 'Longitud y variedad por jornada', hay: evolucionDeLaObra.length > 1 },
					{ id: 'analisis-secuencias', label: 'Secuencias por forma', hay: secuenciasPorFormaDeLaObra.length > 0 }
				]
			},
			{
				grupo: 'Fenómenos anotados',
				items: [
					{ id: 'analisis-enunciacion', label: 'Canto, prosa y evocación', hay: caracterizacionesEnunciativas.length > 0 },
					{ id: 'analisis-localizar', label: 'Localizar anotaciones', hay: phenomenaIndex.length > 0 }
				]
			}
		]
			.map((grupo) => ({ ...grupo, items: grupo.items.filter((item) => item.hay) }))
			.filter((grupo) => grupo.items.length > 0)
	);

	const repartoPorJornadas = $derived(
		tradiciones.map((fila) => ({
			momento: `Jornada ${fila.jornada}`,
			espanola: fila.espanola.porcentaje,
			italiana: fila.italiana.porcentaje,
			sinTradicion: fila.sinTradicion.porcentaje
		}))
	);
	const muestraTradicionesPorJornadas = $derived(
		vistaTradiciones === 'por_jornadas' && repartoPorJornadas.length > 0
	);

	function tradicionesExportables(contenido: string | undefined) {
		return contenido === 'todas-las-jornadas' ? repartoPorJornadas : [tradicionesDeLaObra];
	}

	const figuraTradiciones = $derived<Figura>({
		titulo: 'Españolas e italianas',
		archivo: 'tradiciones',
		admiteGrises: true,
		contenidos: [
			{ valor: 'obra-completa', etiqueta: 'Obra completa' },
			...(repartoPorJornadas.length ? [{ valor: 'todas-las-jornadas', etiqueta: 'Por jornadas' }] : [])
		],
		contenidoInicial: muestraTradicionesPorJornadas ? 'todas-las-jornadas' : 'obra-completa',
		leyenda: ({ paleta, contenido }) => {
			const puntos = tradicionesExportables(contenido);
			return leyendaDeTradiciones(paleta, puntos.some((fila) => fila.sinTradicion > 0));
		}
	});

	/** Las jornadas con sus cuadros dentro, que es como se lee una comedia. */
	const estructuraJornadas = $derived(
		jornadas.map((jornada) => ({
			numero: jornada.jornada_num,
			v_ini: jornada.v_ini,
			v_fin: jornada.v_fin,
			cuadros: cuadros
				.filter((cuadro) => cuadro.jornada_id === jornada.jornada_id)
				.map((cuadro) => ({ numero: cuadro.cuadro_num, v_ini: cuadro.v_ini, v_fin: cuadro.v_fin }))
				.sort((a, b) => a.numero - b.numero)
		}))
	);

	const hasBibliografia = $derived((obra.bibliografia ?? '').trim().length > 0);
	// **La estructura son jornadas y cuadros.** El recuento de secuencias métricas estaba aquí y no
	// pertenece: cómo está partida la obra es un dato de la obra, y en cuántas tiradas está
	// versificada es un dato del verso. Vive en el resumen métrico, con la longitud media y los
	// extremos, que es lo que lo hace legible.
	const estructuraItems = $derived.by(() => [
		{ label: jornadas.length === 1 ? 'jornada' : 'jornadas', value: jornadas.length },
		{ label: cuadros.length === 1 ? 'cuadro' : 'cuadros', value: cuadros.length }
	]);

	$effect(() => {
		if (tabs.some((tab) => tab.id === activeTab)) return;
		activeTab = tabs[0]?.id ?? 'estructura';
	});
</script>

{#if estructuraAbierta}
	<div use:portal class="fixed inset-0 z-[120]">
		<button
			type="button"
			class="absolute inset-0 bg-black/40"
			aria-label="Cerrar el desglose de la estructura"
			onclick={() => (estructuraAbierta = false)}
		></button>
		<div
			class="absolute inset-x-4 top-10 bottom-10 overflow-y-auto border border-[color:var(--border)] bg-white p-4 md:inset-x-1/4 md:p-6"
			role="dialog"
			aria-modal="true"
			aria-label="Estructura de la obra"
		>
			<div class="mb-4 flex items-center justify-between gap-3 border-b border-[color:var(--border)] pb-3">
				<h2 class="text-lg font-semibold">Estructura</h2>
				<button
					type="button"
					class="border border-[color:var(--gray-800)] bg-[color:var(--gray-800)] px-2 py-1 text-xs font-semibold text-white"
					onclick={() => (estructuraAbierta = false)}
				>
					Cerrar
				</button>
			</div>
			<StructureOutline jornadas={estructuraJornadas} totalVersos={totalVersos} />
		</div>
	</div>
{/if}

<section class="space-y-6">
	<Breadcrumb
		items={[
			{ label: 'Obras', href: '/obras' },
			{ label: obra.titulo, preserveCase: true }
		]}
	/>

	<header class="card p-4 md:p-5">
		<div class="flex flex-wrap items-start justify-between gap-4 border-b border-[color:var(--border)] pb-4">
			<div class="min-w-0 flex-1">
				<h1 class="font-display text-3xl text-[color:var(--gray-900)] md:text-4xl">{obra.titulo}</h1>
				<!-- Las variantes son parte del título: van pegadas a él y en cursiva, no como una nota. -->
				{#if variantesLabel}
					<p class="mt-1 text-base italic text-[color:var(--gray-700)] md:text-lg">{variantesLabel}</p>
				{/if}
			</div>
		</div>

		{#if data.canSeeAllPublished && isEditorialPreview}
			<div class="mt-4 flex flex-wrap items-center justify-between gap-3 border border-[color:var(--border)] bg-[color:var(--muted)] p-3 text-sm text-[color:var(--muted-foreground)]">
				<span>
					Estás viendo esta obra en vista previa. Para editarla, vuelve al dashboard y cambia el estado a borrador.
				</span>
				<a class="button secondary text-sm" href={dashboardObraHref}>Volver</a>
			</div>
		{:else if data.canSeeAllPublished && !obra.visible_publico}
			<div class="mt-4 border border-[color:var(--border)] bg-[color:var(--muted)] p-3 text-sm text-[color:var(--muted-foreground)]">
				Esta obra está publicada internamente, pero no visible sin login.
			</div>
		{/if}

		<!-- **Contraste en vez de líneas.** Los datos de la obra van un punto más grandes que el resto de
		     la cabecera y el bloque de la ficha, en pequeño y gris: con todo al mismo tamaño la
		     cabecera se leía plana. -->
		<dl class="mt-5 grid gap-x-6 gap-y-5 text-base md:grid-cols-2 lg:grid-cols-[minmax(0,1.3fr)_repeat(3,minmax(0,1fr))]">
			{#if showAutoria}
				<div>
					<dt class="text-xs font-semibold uppercase tracking-[0.06em] text-[color:var(--muted-foreground)]">
						Autoría
					</dt>
					<dd class="mt-1">
						<FichaAutoriaBlock autoria={ficha.autoria} showFuentes={showFuentes} />
					</dd>
				</div>
			{/if}
			<div>
				<dt class="text-xs font-semibold uppercase tracking-[0.06em] text-[color:var(--muted-foreground)]">
					Datación
				</dt>
				<dd class="mt-1 font-semibold">
					{datacionLabel}
					{#if fuenteDatacion}
						<span class="mt-1 block font-normal">
							<InlineNotePopover
								text={fuenteDatacion}
								label="Mostrar la fuente de la datación"
								multilinea
								claseBoton="text-left text-xs leading-5 text-[color:var(--muted-foreground)] underline decoration-dotted underline-offset-4 hover:text-[color:var(--foreground)] focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2"
							>
								{#snippet disparador()}Fuente de la datación{/snippet}
							</InlineNotePopover>
						</span>
					{/if}
				</dd>
			</div>
			<div>
				<dt class="text-xs font-semibold uppercase tracking-[0.06em] text-[color:var(--muted-foreground)]">
					Género dramático
				</dt>
				<dd class="mt-1 font-semibold">{obra.genero_term ?? '--'}</dd>
			</div>
			<div>
				<dt class="text-xs font-semibold uppercase tracking-[0.06em] text-[color:var(--muted-foreground)]">
					Extensión
				</dt>
				<!-- **El total y cómo está partido van juntos**: los dos contestan cuánto mide la obra, y
				     suelto el total de versos ocupaba una columna para un solo número.
				     **El desglose es el botón**, y lo dice su flecha: sin ella el recuento no parecía
				     pulsable. Cómo está partida la obra es un dato de la obra, no del verso, y por eso
				     vive aquí y no en el esquema métrico. -->
				<dd class="mt-1 font-semibold">{totalVersos} vv.</dd>
				<dd class="mt-1">
					{#if estructuraJornadas.length > 0}
						<button
							type="button"
							class="group inline-flex items-center gap-1.5 border-l-2 border-[color:var(--gray-800)] bg-[color:var(--gray-50)] px-2 py-1 text-left hover:bg-[color:var(--gray-100)]"
							title="Ver el desglose en jornadas y cuadros"
							onclick={() => (estructuraAbierta = true)}
						>
							{#each estructuraItems as item, indice (item.label)}
								{#if indice > 0}<span class="text-[color:var(--muted-foreground)]">—</span>{/if}
								<span>
									<span class="font-semibold">{item.value}</span>
									<span class="text-xs text-[color:var(--muted-foreground)]">{item.label}</span>
								</span>
							{/each}
							<ChevronRight
								class="h-3.5 w-3.5 text-[color:var(--muted-foreground)] transition-transform group-hover:translate-x-0.5 group-hover:text-[color:var(--foreground)]"
								aria-hidden="true"
							/>
						</button>
					{:else}
						<span class="inline-flex items-center gap-1.5 border-l-2 border-[color:var(--border)] bg-[color:var(--gray-50)] px-2 py-1">
							{#each estructuraItems as item, indice (item.label)}
								{#if indice > 0}<span class="text-[color:var(--muted-foreground)]">—</span>{/if}
								<span>
									<span class="font-semibold">{item.value}</span>
									<span class="text-xs text-[color:var(--muted-foreground)]">{item.label}</span>
								</span>
							{/each}
						</span>
					{/if}
				</dd>
			</div>
		</dl>

		<!-- **La obra arriba, la ficha abajo.** Lo de encima describe la comedia —quién, cuándo, de
		     qué género, cuánto mide y cómo está partida—; esto, el trabajo sobre ella: quién la anotó,
		     desde cuándo está publicada, sobre qué edición y cómo se cita. Antes el editor y la fecha
		     iban en la misma rejilla que la datación, como si fueran datos de la obra. -->
		<section
			class="mt-8 border-t border-[color:var(--border)] pt-5 text-[color:var(--gray-700)]"
			aria-labelledby="ficha-sobre"
		>
			<h2 id="ficha-sobre" class="text-[10px] font-semibold tracking-[0.18em] text-[color:var(--primary)]">
				LA FICHA
			</h2>
			{#if obra.autor_ficha_publico || publicadaLabel}
				<dl class="mt-2 flex flex-wrap gap-x-8 gap-y-2 text-sm">
					{#if obra.autor_ficha_publico}
						<div>
							<dt class="text-xs font-semibold uppercase tracking-[0.06em] text-[color:var(--muted-foreground)]">
								Editor a cargo
							</dt>
							<dd class="mt-0.5 flex items-center gap-2 font-medium">
								<span>{obra.autor_ficha_publico}</span>
								{#if editorOrcidHref}
									<a
										class="inline-flex items-center text-[color:var(--muted-foreground)] transition-colors hover:text-[color:var(--foreground)]"
										href={editorOrcidHref}
										target="_blank"
										rel="noreferrer"
										aria-label={`ORCID de ${obra.autor_ficha_publico}`}
									>
										<OrcidIcon size={15} />
										<span class="sr-only">ORCID</span>
									</a>
								{/if}
							</dd>
						</div>
					{/if}
					{#if publicadaLabel}
						<div>
							<dt class="text-xs font-semibold uppercase tracking-[0.06em] text-[color:var(--muted-foreground)]">
								Publicada
							</dt>
							<dd class="mt-0.5 font-medium">{publicadaLabel}</dd>
							{#if actualizadaLabel}
								<dd class="text-xs text-[color:var(--muted-foreground)]">Actualizada el {actualizadaLabel}</dd>
							{/if}
						</div>
					{/if}
				</dl>
			{/if}

			{#if (obra.edicion ?? '').trim().length > 0}
				<div class="mt-3">
					<div class="mb-0.5 text-xs font-semibold uppercase tracking-[0.06em] text-[color:var(--muted-foreground)]">
						Edición base usada
					</div>
					<div class="space-y-2 text-xs leading-5">{@html renderMarkdown(obra.edicion ?? '')}</div>
				</div>
			{/if}

			<CitaDeFicha
				titulo={obra.titulo}
				autorFicha={obra.autor_ficha_publico}
				updatedAt={fechaDeLaVersion}
				obraSlug={obra.slug}
			/>
		</section>
	</header>

	{#if tabs.length > 0}
		<Tabs tabs={tabs} active={activeTab} onChange={(id) => (activeTab = id as TabId)} />
	{/if}

	{#snippet selectorAmbito(
		label: string,
		vista: MetricViewMode,
		cambiarVista: (vista: MetricViewMode) => void
	)}
		<div class="flex flex-wrap items-center gap-2" role="group" aria-label={label}>
			{#each opcionesDeAmbito as opcion (opcion.valor)}
				<button
					type="button"
					class={`rounded-full border px-3 py-1.5 text-xs font-semibold tracking-[0.05em] ${vista === opcion.valor ? 'border-[color:var(--gray-800)] bg-[color:var(--gray-800)] text-white' : 'border-[color:var(--border)] bg-white text-[color:var(--gray-800)]'}`}
					aria-pressed={vista === opcion.valor}
					onclick={() => cambiarVista(opcion.valor)}
				>
					{opcion.etiqueta}
				</button>
			{/each}
		</div>
	{/snippet}

	{#if activeTab === 'estructura'}
		{#if showMetrica}
			<section class="space-y-6">
				{@render selectorAmbito('Vista de De un vistazo', metricViewMode, (vista) => (metricViewMode = vista))}
				{#if metricViewMode === 'obra_completa'}
					<MetricWorkSummary summary={tecnica} />
				{:else}
					<MetricJornadaSummary
						columns={metricProfilesByJornada.map(({ jornada, summary }) => ({
							id: jornada.jornada_id,
							label: `Jornada ${jornada.jornada_num}`,
							range: `vv. ${jornada.v_ini}–${jornada.v_fin}`,
							summary
						}))}
					/>
				{/if}
				<div class="space-y-3">
					{#if cantosDeLaObra.length > 0}
						<div class="flex justify-end">
							<button
								type="button"
								class={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs ${mostrarCanto ? 'border-[color:var(--gray-800)] bg-[color:var(--gray-800)] text-white' : 'border-[color:var(--border)] bg-white text-[color:var(--gray-800)]'}`}
								aria-pressed={mostrarCanto}
								title="Mostrar u ocultar los pasajes cantados"
								onclick={() => (mostrarCanto = !mostrarCanto)}
							>
								<MusicNote color={mostrarCanto ? '#ffffff' : undefined} /> Canto
							</button>
						</div>
					{/if}
					{#if secuenciasOrdenadas.length === 0}
						<p class="text-sm text-[color:var(--muted-foreground)]">
							No hay secuencias métricas registradas para esta obra.
						</p>
					{:else}
						<FiguraDescargable figura={figuraCodigoDeBarras} procedencia={procedenciaFigura}>
							{#if metricViewMode === 'obra_completa'}
								<!-- El margen de arriba es el sitio de los versos de los cortes, que salen al pasar por
								     la leyenda: sin él se montaban sobre los controles de la vista. -->
								<div class="mt-10"></div>
								<MetricBarcode
									cantoMarkers={cantosVisibles}
									segments={barSegments}
									totalVerses={totalVersos}
									jornadaMarkers={rayasDeJornada}
									cuadroMarkers={rayasDeCuadro}
									colorByForma={colorByForma}
									onOpenSegment={openSequenceModal}
									highlightedForma={formaForGroup('obra')}
									markerLabels={cortesALaVista}
									showSubsegments
								/>
								<div class="mt-5 flex flex-wrap items-center gap-4 text-xs text-[color:var(--muted-foreground)]">
									<span
										class="inline-flex cursor-default items-center gap-2 hover:text-[color:var(--foreground)]"
										role="presentation"
										onpointerenter={() => (cortesALaVista = 'jornada')}
										onpointerleave={() => (cortesALaVista = null)}
									>
										<span class="inline-block h-3 w-[2px] bg-[color:var(--gray-900)]"></span>
										Corte de jornada
									</span>
									<span
										class="inline-flex cursor-default items-center gap-2 hover:text-[color:var(--foreground)]"
										role="presentation"
										onpointerenter={() => (cortesALaVista = 'cuadro')}
										onpointerleave={() => (cortesALaVista = null)}
									>
										<svg width="12" height="16" viewBox="0 0 12 16" aria-hidden="true"><line x1="3" x2="3" y1="0" y2="16" stroke={CORTE_CUADRO.color} stroke-width={CORTE_CUADRO.ancho} stroke-dasharray={CORTE_CUADRO.trazos} /></svg>
										Corte de cuadro
									</span>
								</div>
							{:else}
								<div class="space-y-5">
									{#each jornadas as jornada (jornada.jornada_id)}
										<div>
											<h3 class="mb-4 text-sm font-semibold">
												Jornada {jornada.jornada_num} (vv. {jornada.v_ini}-{jornada.v_fin})
											</h3>
											<MetricBarcode
												cantoMarkers={cantosVisibles}
												segments={segmentsByJornada.get(jornada.jornada_id) ?? []}
												totalVerses={totalVersos}
												rangeStart={jornada.v_ini}
												rangeEnd={jornada.v_fin}
												cuadroMarkers={rayasDeCuadro}
												colorByForma={colorByForma}
												onOpenSegment={openSequenceModal}
												highlightedForma={formaForGroup(jornada.jornada_id)}
												showSubsegments
											/>
										</div>
									{/each}
								</div>
							{/if}
							{#snippet grafico(opciones)}
								<MetricBarcodeFigura filas={filasExportables(opciones.contenido)} colorByForma={colorByForma} cantoMarkers={opciones.canto ? cantosDeLaObra : []} paleta={opciones.paleta} rotulos={opciones.rotulos} estilosGrises={tramasDelDiagrama} />
							{/snippet}
						</FiguraDescargable>
					{/if}
				</div>

				{#snippet perfilEnPantalla()}
					{#if metricViewMode === 'obra_completa'}
						<FinalAcentualRecuento recuento={contarFinales(secuenciasOrdenadas)} />
						<MetricDistributionPie
							items={distribucionFormasSlices}
							canto={cantoDelPerfil}
							sequences={secuenciasOrdenadas}
							colorByForma={colorByForma}
							arquitecturasPorForma={data.arquitecturasPorForma}
							valueMode={pieValueMode}
							highlightedForma={formaForGroup('obra')}
							onHoverForma={(forma) => (hoveredForma = forma ? { groupId: 'obra', forma } : null)}
						/>
					{:else}
						<div class="space-y-5">
							{#each metricProfilesByJornada as profile (profile.jornada.jornada_id)}
								<MetricDistributionPie
									title={`Perfil métrico — Jornada ${profile.jornada.jornada_num}`}
									items={profile.distribution}
									canto={profile.canto}
									sequences={profile.sequences}
									colorByForma={colorByForma}
									arquitecturasPorForma={data.arquitecturasPorForma}
									valueMode={pieValueMode}
									highlightedForma={formaForGroup(profile.jornada.jornada_id)}
									onHoverForma={(forma) =>
										(hoveredForma = forma ? { groupId: profile.jornada.jornada_id, forma } : null)}
								/>
							{/each}
						</div>
					{/if}
				{/snippet}
				<div class="space-y-3">
					<div class="flex flex-wrap items-center gap-2" role="group" aria-label="Valores del perfil métrico">
						<span class="text-xs text-[color:var(--muted-foreground)]">Perfil métrico:</span>
						<button
							type="button"
							class={`border px-2 py-1 text-xs font-semibold ${pieValueMode === 'percent' ? 'border-[color:var(--gray-800)] bg-[color:var(--gray-800)] text-white' : 'border-[color:var(--border)] bg-white text-[color:var(--gray-800)]'}`}
							aria-pressed={pieValueMode === 'percent'}
							onclick={() => (pieValueMode = 'percent')}
						>
							%
						</button>
						<button
							type="button"
							class={`border px-2 py-1 text-xs font-semibold ${pieValueMode === 'absolute' ? 'border-[color:var(--gray-800)] bg-[color:var(--gray-800)] text-white' : 'border-[color:var(--border)] bg-white text-[color:var(--gray-800)]'}`}
							aria-pressed={pieValueMode === 'absolute'}
							onclick={() => (pieValueMode = 'absolute')}
						>
							Nº versos
						</button>
					</div>
					{#if secuenciasOrdenadas.length > 0}
						<FiguraDescargable figura={figuraPerfil} procedencia={procedenciaFigura}>
							{@render perfilEnPantalla()}
							{#snippet grafico(opciones)}
								<MetricDistributionPieFigura
									grupos={gruposPerfilExportables(opciones.contenido)}
									colorByForma={colorByForma}
									valueMode={pieValueMode}
									paleta={opciones.paleta}
									estilosGrises={tramasDelDiagrama}
								/>
							{/snippet}
						</FiguraDescargable>
					{:else}
						{@render perfilEnPantalla()}
					{/if}
				</div>
			</section>
		{/if}
	{:else if activeTab === 'esquema'}
		{#if showMetrica}
			<section class="space-y-6">
				<div class="flex flex-wrap items-center justify-between gap-2">
					<h2 class="text-lg font-semibold">Esquema métrico</h2>
					{#if schemeEntries.length > 0}
						<button
							type="button"
							class={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs ${mostrarIndicadores ? 'border-[color:var(--gray-800)] bg-[color:var(--gray-800)] text-white' : 'border-[color:var(--border)] bg-white text-[color:var(--gray-800)]'}`}
							aria-pressed={mostrarIndicadores}
							title="Mostrar u ocultar los indicadores de secuencia"
							onclick={() => (mostrarIndicadores = !mostrarIndicadores)}
						>
							Indicadores
						</button>
					{/if}
				</div>

				{#if schemeEntries.length === 0}
					<p class="text-sm text-[color:var(--muted-foreground)]">
						No hay secuencias métricas registradas para esta obra.
					</p>
				{:else}
					{#if mostrarIndicadores}
						<IndicadoresDeSecuencia />
					{/if}
					<MetricScheme
						entries={schemeEntries}
						colorByForma={colorByForma}
						cuadros={cuadrosConRango}
						{mostrarIndicadores}
						onOpen={openSequenceModal}
					/>
				{/if}
			</section>
		{/if}
	{:else if activeTab === 'analisis'}
		{#if showMetrica}
			<div class="grid gap-8 xl:grid-cols-[13rem_minmax(0,1fr)]">
				{#if indiceAnalisis.length > 0}
					{#snippet enlacesAnalisis(movil: boolean)}
						{#each indiceAnalisis as grupo (grupo.grupo)}
							<p class="mt-4 text-xs font-semibold text-[color:var(--muted-foreground)] first:mt-0">{grupo.grupo}</p>
							<ul class="mt-1 space-y-1">
								{#each grupo.items as item (item.id)}
									<li>
										<a
											class="block rounded py-1.5 text-sm leading-snug underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 xl:py-0.5"
											href={`#${item.id}`}
											onclick={movil ? () => cerrarIndiceYEnfocar(item.id) : undefined}
										>{item.label}</a>
									</li>
								{/each}
							</ul>
						{/each}
					{/snippet}
					<button
						type="button"
						popovertarget="indice-analisis-movil"
						class="fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 inline-flex min-h-11 items-center gap-2 rounded-full bg-[color:var(--gray-800)] px-4 text-sm font-semibold text-white shadow-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 xl:hidden"
					><List size={18} aria-hidden="true" /> Índice</button>
					<nav
						bind:this={menuAnalisis}
						id="indice-analisis-movil"
						popover="auto"
						aria-label="Secciones del análisis"
						class="fixed inset-auto right-4 bottom-[calc(max(1rem,env(safe-area-inset-bottom))+3.5rem)] m-0 max-h-[min(70dvh,33rem)] w-72 max-w-[calc(100vw-2rem)] overflow-auto rounded-lg border border-[color:var(--border)] bg-white p-4 text-[color:var(--foreground)] shadow-xl xl:hidden"
					>
						<div class="mb-3 flex items-center justify-between gap-3 border-b border-[color:var(--border)] pb-2">
							<p class="text-sm font-semibold">Índice del análisis</p>
							<button type="button" popovertarget="indice-analisis-movil" popovertargetaction="hide" aria-label="Cerrar índice" class="grid size-9 place-items-center rounded hover:bg-[color:var(--muted)]">
								<X size={18} aria-hidden="true" />
							</button>
						</div>
						{@render enlacesAnalisis(true)}
					</nav>
					<nav
						class="sticky top-4 hidden max-h-[calc(100dvh-2rem)] self-start overflow-auto border-l border-[color:var(--border)] pl-4 xl:block"
						aria-label="Secciones del análisis"
					>
						{@render enlacesAnalisis(false)}
					</nav>
				{/if}

			<section class="min-w-0 space-y-10">

				<div id="analisis-donde-cae" tabindex="-1" class="space-y-3 scroll-mt-4">
					<MetricAnalysisHeading
						title="Formas a lo largo de la obra"
						description="En qué punto de la obra aparece cada forma. Las líneas verticales son los cambios de jornada."
					/>
					<FiguraDescargable figura={figuraFranjas} procedencia={procedenciaFigura}>
						<MetricFormStrips
							filas={franjas}
							totalVersos={totalVersos}
							colorByForma={colorByForma}
							jornadas={jornadas.map((jornada) => jornada.v_ini)}
							resaltada={hoveredForma?.forma ?? null}
							onOpenSequence={openSequenceModal}
							onHoverForma={(forma) =>
								(hoveredForma = forma ? { groupId: 'analisis', forma } : null)}
						/>
						{#snippet grafico({ paleta })}
							<MetricFormStrips
								filas={franjas}
								totalVersos={totalVersos}
								colorByForma={colorByForma}
								jornadas={jornadas.map((jornada) => jornada.v_ini)}
								modo="figura"
								{paleta}
							/>
						{/snippet}
					</FiguraDescargable>
				</div>

				<div id="analisis-articulacion" tabindex="-1" class="scroll-mt-4">
					<MetricDramaticArticulation
						cuts={cortesCuadro}
						jornadas={extremosDeJornadas}
						colorByForma={colorByForma}
						onOpen={openSequenceModal}
					/>
				</div>

				{#if transicionesDeLaObra.length > 0}
					<div id="analisis-transiciones" tabindex="-1" class="scroll-mt-4">
						<MetricTransitions rows={transicionesDeLaObra} onOpen={openSequenceModal} colorByForma={colorByForma} />
					</div>
				{/if}

				<!--
					**Un bloque por fila, aunque sobre ancho.** Se probaron dos columnas para aprovechar
					la pantalla y se cortaba justo lo que hay que leer: la tabla de secuencias perdía sus
					últimas columnas tras una barra de desplazamiento, y las transiciones quedaban en
					«Red… → Rom…». El sumario de la izquierda ya recupera el alto que costaba recorrer la
					pestaña; el ancho sobrante no vale lo que cuesta.
				-->
				<div id="analisis-como-cambia" tabindex="-1" class="space-y-3 scroll-mt-4">
					<MetricAnalysisHeading
						title="Peso de cada forma por jornada"
						description="Cuánto ocupa cada forma dentro de cada jornada, para ver si crece, se retira o aparece. Un círculo hueco quiere decir que esa jornada no la usa."
					/>
					{#if momentos.length < 2}
						<p class="text-sm text-[color:var(--muted-foreground)]">
							Hace falta más de una jornada anotada para poder comparar.
						</p>
					{:else}
						{#if pendientes.length > PENDIENTES_PRINCIPALES}
							<div class="flex gap-2">
								{#each [{ todas: false, etiqueta: `${PENDIENTES_PRINCIPALES} principales` }, { todas: true, etiqueta: 'Todas' }] as opcion (opcion.etiqueta)}
									<button
										type="button"
										class={`border px-2 py-1 text-xs font-semibold ${pendientesTodas === opcion.todas ? 'border-[color:var(--gray-800)] bg-[color:var(--gray-800)] text-white' : 'border-[color:var(--border)] bg-white text-[color:var(--gray-800)]'}`}
										onclick={() => (pendientesTodas = opcion.todas)}
									>
										{opcion.etiqueta}
									</button>
								{/each}
							</div>
						{/if}
						<FiguraDescargable figura={figuraPendientes} procedencia={procedenciaFigura}>
							<MetricSlopeChart
								momentos={momentos}
								series={pendientes}
								colorByForma={colorByForma}
								destacadas={pendientesDestacadas}
								resaltada={hoveredForma?.forma ?? null}
								onHoverForma={(forma) =>
									(hoveredForma = forma ? { groupId: 'analisis', forma } : null)}
							/>
							{#if pendientesMenores.length > 0}
								<p class="mt-2 text-xs text-[color:var(--muted-foreground)]">
									En gris:
									{#each pendientesMenores as menor, indice (menor.colorKey)}
										{indice > 0 ? ', ' : ''}<span
											class="cursor-default underline decoration-dotted underline-offset-2 hover:text-[color:var(--foreground)]"
											role="presentation"
											onpointerenter={() => (hoveredForma = { groupId: 'analisis', forma: menor.colorKey })}
											onpointerleave={() => (hoveredForma = null)}>{menor.forma}</span
										>
									{/each}.
								</p>
							{/if}
							{#snippet grafico({ paleta })}
								<MetricSlopeChart
									momentos={momentos}
									series={pendientes}
									colorByForma={colorByForma}
									destacadas={pendientesDestacadas}
									modo="figura"
									{paleta}
								/>
							{/snippet}
						</FiguraDescargable>
					{/if}
				</div>

				{#if tradicionGlobal.total > 0}
					<div id="analisis-tradiciones" tabindex="-1" class="space-y-3 scroll-mt-4">
						<MetricAnalysisHeading
							title="Españolas e italianas"
							description="Porcentaje de versos en las secuencias registradas. La línea de puntos marca la mitad."
						/>
						{#if repartoPorJornadas.length}
							{@render selectorAmbito('Vista del reparto por tradición', vistaTradiciones, (vista) => (vistaTradiciones = vista))}
						{/if}
						<FiguraDescargable figura={figuraTradiciones} procedencia={procedenciaFigura}>
							<MetricTraditionSplit
								puntos={muestraTradicionesPorJornadas ? repartoPorJornadas : [tradicionesDeLaObra]}
								obraCompleta={!muestraTradicionesPorJornadas}
							/>
							{#snippet grafico({ paleta, contenido })}
								<MetricTraditionSplit
									puntos={tradicionesExportables(contenido)}
									obraCompleta={contenido !== 'todas-las-jornadas'}
									modo="figura"
									{paleta}
								/>
							{/snippet}
						</FiguraDescargable>
					</div>
				{/if}

				{#if evolucionDeLaObra.length > 1}
					<div id="analisis-evolucion" tabindex="-1" class="scroll-mt-4">
						<MetricEvolution puntos={evolucionDeLaObra} />
					</div>
				{/if}

				{#if secuenciasPorFormaDeLaObra.length > 0}
					<div id="analisis-secuencias" tabindex="-1" class="scroll-mt-4">
						<MetricRunTable rows={secuenciasPorFormaDeLaObra} colorByForma={colorByForma} onOpen={openSequenceModal} />
					</div>
				{/if}

				{#if caracterizacionesEnunciativas.length > 0}
					<div id="analisis-enunciacion" tabindex="-1" class="scroll-mt-4">
						<MetricEnunciationSummary rows={caracterizacionesEnunciativas} />
					</div>
				{/if}

				<!-- Cierra la pestaña porque es lo único que no contesta una pregunta sino que
				     lleva a un sitio: se usa después de haber leído, no antes. -->
				{#if phenomenaIndex.length > 0}
					<div id="analisis-localizar" tabindex="-1" class="scroll-mt-4">
						<MetricPhenomenaIndex
							groups={phenomenaIndex}
							colorByForma={colorByForma}
							onOpen={openSequenceModal}
						/>
					</div>
				{/if}
			</section>
			</div>
		{/if}
	{:else if activeTab === 'sinopsis_metrica'}
		{#if showSinopsisMetrica}
			<section class="space-y-4">
				<div>
					<h2 class="text-lg font-semibold">Sinopsis</h2>
					<p class="mt-1 text-sm text-[color:var(--muted-foreground)]">
						{sinopsisMetricaSequences.length} secuencias
						{#if sinopsisMetricaMissingCount > 0}
							— {sinopsisMetricaMissingCount} sin sinopsis
						{/if}
					</p>
				</div>
				<SequenceSynopsisView groups={sinopsisMetricaGroups} colorByForma={colorByForma} />
			</section>
		{/if}
	{:else if activeTab === 'observaciones'}
		{#if showObservaciones}
			<FichaObservaciones
				observaciones={obra.observaciones}
				comentarios={showComentarios ? comentariosPublicos : []}
				secuencias={secuenciasDeAclaraciones}
				canOpenSequence={(id) => secuenciasOrdenadas.some((s) => s.secuencia_id === id)}
				onOpenSequence={openSequenceModal}
			/>
		{/if}
	{:else if activeTab === 'bibliografia'}
		{#if showBibliografia}
			<section class="space-y-3 border-t border-[color:var(--border)] pt-4">
				<h2 class="text-lg font-semibold">Bibliografía métrica</h2>
				{#if hasBibliografia}
					<div class="space-y-2 text-sm leading-7">{@html renderMarkdown(obra.bibliografia ?? '')}</div>
				{:else}
					<p class="text-sm text-[color:var(--muted-foreground)]">Sin bibliografía métrica publicada.</p>
				{/if}
			</section>
		{/if}
	{/if}

	<SequenceDetailModal
		open={selectedSequence !== null}
		secuencia={selectedSequence}
		patrones={ficha.metrica.patrones_construccion}
		structure={selectedSequenceStructure}
		comentariosPublicos={showComentarios ? selectedSequenceComments : []}
		index={Math.max(selectedSequenceIndex, 0)}
		total={secuenciasOrdenadas.length}
		canPrev={selectedSequenceIndex > 0}
		canNext={selectedSequenceIndex >= 0 && selectedSequenceIndex < secuenciasOrdenadas.length - 1}
		previousLabel={previousSequenceLabel}
		nextLabel={nextSequenceLabel}
		onClose={closeSequenceModal}
		onPrev={openPrevSequence}
		onNext={openNextSequence}
	/>
</section>
