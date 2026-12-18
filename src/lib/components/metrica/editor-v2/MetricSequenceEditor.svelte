<script lang="ts">
	import { etiquetaFinal, finalPredominante, finalesPredominantes } from '$lib/metrica/final-acentual';
	import { tick, untrack } from 'svelte';
	import { SvelteMap } from 'svelte/reactivity';
	import {
		structuralAdditionCount,
		structuralAdditionRanges,
		rangesOutsideCompleteUnits,
		exceptionalLengthRanges,
		continuaElPatron,
		errorDeVersosAdicionales,
		leerMedidaYRima,
		metricAdditionCoordinates,
		unidadesParaRimaAdicional,
		type VersoAdicional
	} from '$lib/metrica/structural-additions';
	import { errorDeCoherenciaDeRasgos } from './coherencia-rasgos';
	import { disposicionesDeQuebrados, disposicionCompatible } from './disposiciones-quebrados';
	import { preguntaAplica, tiposDeRimaAfirmados } from './regimen-respondido';
	import { componerEsquemaEscrito, leerEsquemaEscrito, separarRegimen } from '$lib/metrica/esquema-rima-escrito';
	import { errorDeRimaObservada, resolverRimaObservada, rimaAplicadaAlTramo } from '$lib/metrica/rima-observada';
	import { medidaObservadaEn, notacionConVersosAdicionales, type TramoDeMedidaObservada } from '$lib/metrica/medida-observada';
	import ObservedRhymeGrid from '$lib/components/metrica/ObservedRhymeGrid.svelte';
	import {
		errorDePosicionesDelPatron,
		esExtensionExcepcional,
		longitudFija,
		proyectarPatronDelFragmento,
		rimaDelPatron
	} from '$lib/metrica/fragmentos';
	import FieldHelpTooltip from '$lib/components/ui/field-help-tooltip.svelte';
	import CheckDropdown from '$lib/components/ui/check-dropdown.svelte';
	import SegmentedChoice from '$lib/components/ui/segmented-choice.svelte';
	import type {
		MetricCatalogConfiguration,
		MetricCatalogDomainRow,
		MetricCatalogForEditor,
		MetricCatalogForm,
		MetricCatalogOption,
		MetricLengthRule
	} from '$lib/metrica/catalogo';
	import { metricFormLabel } from '$lib/metrica/catalogo';
	import {
		metricLengthCycles,
		metricLengthError,
		tramoIncompatibleEntreExcepciones,
		metricLengthNoun,
		normativeMetricLength
	} from '$lib/metrica/metric-length';
	import {
		contradiceLaRelacion,
		fijarValorObservado,
		medidaDeLaNorma,
		medidaDominante,
		notaDelMetroObservado,
		opcionesObservadas,
		tramosDeMedidaObservada,
		valorObservado
	} from './desviaciones';
	import MetricChoiceField from './MetricChoiceField.svelte';
	import MetricGridRow from './MetricGridRow.svelte';
	import MetricNormSummary from './MetricNormSummary.svelte';
	import MetricDisclosureIcon from './MetricDisclosureIcon.svelte';
	import MetricFragmentRhymeField from './MetricFragmentRhymeField.svelte';
	import MetricPanelSection from './MetricPanelSection.svelte';
	import MetricStructureEditor from './MetricStructureEditor.svelte';
	import { metricNormFacts, metricNormGrid } from './norm-summary';
	import { compactRhymeNotation, normalizeRhymeSymbol } from '$lib/metrica/rhyme-notation';
	import { stripMarkdown } from '$lib/utils/markdown';
	import { metricStructureCoverage } from './structure-coverage';
	import {
		childrenOfSection,
		hayUnidadConArquitecturaPropia,
		partesDeLaRealizacion,
		metricUnitPlan,
		reflowMetricUnits,
		sectionId as structuredSectionId,
		sectionLabel as structuredSectionLabel,
		sectionMaximum,
		sectionMinimum,
		sectionVerseMaximum,
		sectionVerseMinimum,
		syncRepeatedMetricUnits,
		type MetricChoiceDraft,
		type MetricUnitDraft
	} from './editor-model';
	import { seRespondeDentroDeLaUnidad } from '$lib/metrica/alcance';
	import { targetUnitsForGroup } from './grid-rows';
	import {
		catalogParts,
		defaultRelationFor,
		emptyDeviation,
		metricDeviationRelations,
		applyProposedUnitAnswers,
		normalizeStructuredUnits,
		planDeExtensionExcepcional,
		seccionesIntercalables,
		unitPlanFor,
		METRIC_DEVIATION_DIMENSIONS,
		type MetricDeviationDimension,
		type MetricDeviationDraft,
		type MetricSequenceDraft,
		type MetricSequenceEditorState
	} from './sequence-draft';

	/**
	 * El formulario de una secuencia métrica. No sabe dónde vive: no conoce escenarios de
	 * prueba, ni la tabla que lo abre, ni la API que lo guarda. Recibe el catálogo y un
	 * borrador, y devuelve hacia arriba su estado —resumen, progreso y el motivo por el que
	 * todavía no se puede guardar— para que lo pinte la cabecera del contenedor.
	 */
	const props = $props<{
		catalog: MetricCatalogForEditor;
		/** Borrador de partida. El editor se queda con él; el contenedor lo recibe de vuelta
		 *  por `onStateChange`. Para editar otra secuencia, remontar con `{#key}`. */
		initialDraft: MetricSequenceDraft;
		onStateChange?: (state: MetricSequenceEditorState) => void;
		alMarcarRepeticion?: (rango: { v_ini: number; v_fin: number }) => void;
		/**
		 * El resto del formulario de la secuencia, que no es métrico: caracterizaciones por
		 * rango, intervención de personajes, sinopsis. Se pinta a continuación de lo métrico,
		 * en la misma columna, porque el editor las rellena en la misma pasada.
		 */
		bodyExtra?: import('svelte').Snippet;
		/**
		 * Sus entradas en el mapa, para que el raíl cubra el formulario entero. Cada una es
		 * un destino con su propio título, no un punto de la lista de lo métrico.
		 */
		/**
		 * Las demás secciones del modal, para que el raíl sea el índice de todas y no solo de la
		 * métrica. `alAbrir` las despliega antes de bajar hasta ellas: llevar a una sección plegada
		 * es llevar a un título.
		 */
		extraRailItems?: {
			id: string;
			label: string;
			/** Lo que se dice al lado del nombre: «3 de 6», «sin escribir», «2». */
			detalle?: string;
			pendiente?: boolean;
			alAbrir?: () => void;
		}[];
		/**
		 * Si la sección métrica está desplegada. La gobierna quien monta el modal, porque es una
		 * sección entre varias y solo la primera viene abierta.
		 */
		seccionAbierta?: boolean;
		alAlternarSeccion?: () => void;
		/** Contenido suelto al final del raíl. */
		railExtra?: import('svelte').Snippet;
		/**
		 * Respuestas de ámbito unidad que llegan ya deducidas —el esquema de los tercetos de un
		 * soneto, la tipología de un sexteto-lira—. No pueden venir dentro de `initialDraft`
		 * porque en ese momento las unidades no existen todavía: las materializa este editor al
		 * conocer la arquitectura. Se aplican en cuanto existen.
		 */
		initialUnitAnswers?: { grupo_eleccion_id: string; opcion_eleccion_id: string }[];
	}>();

	// El borrador es del editor, no del contenedor: así ningún componente de fuera muta un
	// estado que no le pertenece y el mismo formulario sirve en cualquier pantalla. Al
	// abrirlo, las realizaciones se ponen al día con lo que declara la arquitectura, de modo
	// que quien lo invoca solo tiene que traer las filas tal como están guardadas.
	let draft = $state<MetricSequenceDraft>(
		untrack(() => {
			const initial = structuredClone(
				$state.snapshot(props.initialDraft)
			) as MetricSequenceDraft;
			for (const tramo of initial.desviaciones) {
				if (!tramo.rima_del_tramo_heredada) continue;
				// La nota guardada para la ficha se vuelve a deducir de las respuestas editables.
				tramo.notacion_rima_del_tramo = null;
				tramo.rima_del_tramo_heredada = false;
			}
			if (!initial.arquitectura_id) return initial;
			initial.unidades = normalizeStructuredUnits(
				props.catalog,
				initial.unidades,
				initial.elecciones,
				initial.arquitectura_id,
				initial.v_ini,
				initial.v_fin,
				initial.desviaciones
			);
			const parts = catalogParts(props.catalog, initial.arquitectura_id);

			// Ya hay unidades: se pueden colgar de ellas las respuestas que llegan deducidas.
			initial.elecciones = applyProposedUnitAnswers(
				initial.unidades,
				initial.elecciones,
				parts.groups,
				props.initialUnitAnswers ?? []
			);

			return initial;
		})
	);

	/** El editor ha vuelto a abrir la identificación ya resuelta para corregirla. */
	let structureEditor = $state<{
		validarDisposicionesPendientes: () => string | null;
		validarEsquemasEscritos: () => string | null;
		tieneResumenFinal: () => boolean;
		rimaComunParaElFragmento: (posiciones: number[], longitud: number) => string | null;
		medidaYRimaEn: (verso: number) => { silabas: number | null; rima: string | null } | undefined;
	} | null>(null);
	let identificationForced = $state(false);
	let rangoExplicito = untrack(() => Boolean(props.initialDraft.secuencia_id || props.initialDraft.anotacion_id));
	let rangoEnEdicion = $state(false);
	let rangoDeDesviacionEnEdicion = $state<{
		bloque: HTMLFieldSetElement;
		desviacion: MetricDeviationDraft;
	} | null>(null);
	const rangosPendientes = new SvelteMap<MetricDeviationDraft, {
		nuevo: boolean;
		inicio?: number;
		fin?: number;
	}>();
	const desviacionesConRango = $derived(draft.desviaciones.filter((tramo) =>
		tramo.dimension !== 'estructura' || !rangosPendientes.get(tramo)?.nuevo
	));
	const rangoEstructuralPendiente = $derived(rangoDeDesviacionEnEdicion !== null ||
		draft.desviaciones.some((tramo) => tramo.dimension === 'estructura' && rangosPendientes.has(tramo))
	);
	/** Las desviaciones son una sección secundaria: al añadir una se abre, pero puede plegarse. */
	let desviacionesAbiertas = $state(false);
	const tarjetasDeDesviacionAbiertas = new SvelteMap<MetricDeviationDraft, boolean>();

	const configurationsForDraft = $derived(
		props.catalog.configurations.filter(
			(configuration: MetricCatalogConfiguration) =>
				configuration.forma_id === draft.forma_id && configuration.activo
		)
	);
	const selectedForm = $derived(
		props.catalog.forms.find((form: MetricCatalogForm) => form.forma_id === draft.forma_id) ?? null
	);
	const selectedConfiguration = $derived(
		props.catalog.configurations.find(
			(configuration: MetricCatalogConfiguration) =>
				configuration.arquitectura_id === draft.arquitectura_id
		) ?? null
	);
	const isEditorialOutput = $derived(selectedForm?.tipo_registro === 'sin_forma');
	const isIsolatedVerse = $derived(selectedForm?.slug === 'verso_aislado');
	const admiteFinalPredominante = $derived(
		Boolean(selectedForm) && !isIsolatedVerse && selectedForm?.slug !== 'prosa' && draft.v_fin > draft.v_ini
	);
	const finalSistematico = $derived.by(() => {
		if (!['endecasilabo_suelto', 'endecasilabo_encadenado'].includes(selectedForm?.slug ?? '')) return null;
		const grupo = sequenceChoiceGroups.find((group: MetricCatalogDomainRow) =>
			group.slug === 'final_acentual_destacado'
		);
		if (!grupo) return null;
		const grupoId = String(grupo.grupo_eleccion_id);
		const opcion = optionsForGroup(grupoId).find((row) =>
			props.catalog.domain.traitValues.some((value: MetricCatalogDomainRow) =>
				value.valor_id === row.valor_rasgo_id && value.slug === 'esdrujulo'
			)
		);
		return opcion ? { grupoId, opcionId: String(opcion.opcion_eleccion_id) } : null;
	});
	const esdrujuloSistematico = $derived(
		finalSistematico !== null &&
		selectedChoiceIds(finalSistematico.grupoId, null).includes(finalSistematico.opcionId)
	);
	let rangoDelFinal = $state(untrack(() => ({ inicio: draft.v_ini, fin: draft.v_fin })));
	const finalAcentualVigente = $derived(
		admiteFinalPredominante && !esdrujuloSistematico &&
		rangoDelFinal.inicio === draft.v_ini && rangoDelFinal.fin === draft.v_fin
			? draft.final_acentual_predominante ?? null : null
	);
	const seleccionFinal = $derived(esdrujuloSistematico ? 'sistematico' : finalAcentualVigente);
	const opcionesFinal = $derived([
		...finalesPredominantes.map((final) => ({
			id: final,
			label: etiquetaFinal[final],
			description: 'Más de la mitad de los versos de la secuencia.'
		})),
		...(finalSistematico ? [{ id: 'sistematico', label: 'Esdrújulos sistemáticos',
			description: 'Los versos del pasaje terminan sistemáticamente en palabra esdrújula.' }] : []),
		...(seleccionFinal ? [{ id: 'quitar', label: 'Quitar marca' }] : [])
	]);

	function cambiarFinalAcentual(id: string | undefined) {
		if (id === seleccionFinal) return;
		if (finalSistematico) {
			setChoices(finalSistematico.grupoId, null, id === 'sistematico' ? [finalSistematico.opcionId] : []);
		}
		rangoDelFinal = { inicio: draft.v_ini, fin: draft.v_fin };
		draft.final_acentual_predominante = finalPredominante(id);
	}
	$effect(() => {
		if (draft.final_acentual_predominante && !finalAcentualVigente) {
			draft.final_acentual_predominante = null;
		}
	});
	const selectedLengthRule = $derived(
		props.catalog.lengthRules.find(
			(rule: MetricLengthRule) => rule.arquitectura_id === draft.arquitectura_id
		) ?? null
	);
	const activeForms = $derived(
		props.catalog.forms
			.filter((form: MetricCatalogForm) => form.activo)
			.sort((a: MetricCatalogForm, b: MetricCatalogForm) => a.nombre.localeCompare(b.nombre, 'es'))
	);
	const metricForms = $derived(
		activeForms.filter((form: MetricCatalogForm) => form.tipo_registro === 'forma')
	);
	const editorialOutputs = $derived(
		activeForms.filter((form: MetricCatalogForm) => form.tipo_registro === 'sin_forma')
	);

	const sectionsForDraft = $derived(
		props.catalog.domain.sections
			.filter((row: MetricCatalogDomainRow) => row.arquitectura_id === draft.arquitectura_id)
			.sort(
				(a: MetricCatalogDomainRow, b: MetricCatalogDomainRow) =>
					Number(a.orden ?? 999) - Number(b.orden ?? 999)
			)
	);
	/**
	 * Las preguntas de la arquitectura, **heredadas incluidas**.
	 *
	 * Ya no hay que inventarse ninguna: `preguntas_metricas` las trae, y una parte que reutiliza
	 * otra arquitectura recibe su repertorio de rima con el nombre de la parte delante, igual que
	 * si estuviera declarada. La regla vive **una vez**, en el catálogo, así que el editor, la
	 * ficha y el demarcador no pueden volver a separarse.
	 */
	/**
	 * Los tipos de rima que afirma lo respondido, para las preguntas que dependen de ellos.
	 *
	 * Las vocales de la asonancia son hoy las únicas: obligatorias en cuanto la rima asuena,
	 * inexistentes cuando rima en consonante. Lo declara el catálogo en `solo_si_tipo_rima_id` y lo
	 * exige `guardar_anotacion_metrica`; aquí solo se obedece.
	 */
	const contextoDeRima = $derived({
		elecciones: draft.elecciones,
		groups: props.catalog.domain.choiceGroups.filter(
			(row: MetricCatalogDomainRow) => row.arquitectura_id === draft.arquitectura_id
		),
		options: props.catalog.domain.choiceOptions,
		rhymePatterns: props.catalog.domain.rhymePatterns,
		rhymeTypes: props.catalog.rhymeTypes ?? []
	});
	const tiposDeRimaDichos = $derived(tiposDeRimaAfirmados(contextoDeRima));
	const condicionadaPorParte = (group: MetricCatalogDomainRow) =>
		group.alcance === 'unidad' && Boolean(group.solo_si_tipo_rima_id && group.seccion_tratada_id);

	function preguntaAplicaEnUnidad(group: MetricCatalogDomainRow, realizacionId: string | null) {
		if (!condicionadaPorParte(group)) return preguntaAplica(group, tiposDeRimaDichos);
		if (!realizacionId) return false;
		return preguntaAplica(
			group,
			tiposDeRimaAfirmados({
				...contextoDeRima,
				parte: { seccionId: String(group.seccion_tratada_id), realizacionId }
			})
		);
	}
	const choiceGroupsForDraft = $derived(
		props.catalog.domain.choiceGroups
			.filter(
				(row: MetricCatalogDomainRow) =>
					row.arquitectura_id === draft.arquitectura_id &&
					row.activo &&
					(condicionadaPorParte(row) || preguntaAplica(row, tiposDeRimaDichos))
			)
			.sort(
				(a: MetricCatalogDomainRow, b: MetricCatalogDomainRow) =>
					Number(a.orden ?? 999) - Number(b.orden ?? 999)
			)
	);
	/**
	 * **Una respuesta a una pregunta que ha dejado de aplicar se retira.**
	 *
	 * Quien declara las vocales y después corrige la rima a consonante dejaría un dato colgado
	 * detrás de una pregunta que ya no se enseña, y la base rechazaría el guardado con un error que
	 * desde la pantalla no habría manera de arreglar. Se quita al vuelo, que es lo que el editor
	 * haría a mano si pudiera verlo.
	 */
	$effect(() => {
		const condicionadas = props.catalog.domain.choiceGroups.filter(
			(row: MetricCatalogDomainRow) =>
				row.arquitectura_id === draft.arquitectura_id &&
				row.activo &&
				row.solo_si_tipo_rima_id
		);
		if (condicionadas.length === 0) return;
		const porId = new Map<string, MetricCatalogDomainRow>(
			condicionadas.map((row: MetricCatalogDomainRow) => [String(row.grupo_eleccion_id), row])
		);
		const quedan = draft.elecciones.filter((choice: MetricChoiceDraft) => {
			const group = porId.get(choice.grupo_eleccion_id);
			return !group || preguntaAplicaEnUnidad(group, choice.realizacion_id);
		});
		if (quedan.length !== draft.elecciones.length) draft.elecciones = quedan;
	});
	const sequenceChoiceGroups = $derived(
		choiceGroupsForDraft.filter((row: MetricCatalogDomainRow) => row.alcance === 'secuencia')
	);
	const unitChoiceGroups = $derived(
		choiceGroupsForDraft.filter((row: MetricCatalogDomainRow) =>
			seRespondeDentroDeLaUnidad(row.alcance)
		)
	);
	/**
	 * Los regímenes de rima entre los que hay que elegir al escribir un esquema.
	 *
	 * **Solo cuando varían dentro de la arquitectura.** El § 3.3 dice que el régimen se declara
	 * arriba cuando es uno —el soneto es consonante y se acabó— y abajo, en cada disposición, cuando
	 * varía. Donde está arriba se hereda y no se pregunta; donde varía, un esquema escrito no está
	 * completo sin él, porque la octava aguda tiene `---a---a` consonante y `---a---a` asonante y la
	 * notación sola no dice cuál se ha leído.
	 *
	 * Se devuelve vacío también cuando abajo hay uno solo: no hay entre qué elegir.
	 */
	const rhymeRegimes = $derived.by(() => {
		const arquitectura = props.catalog.domain.configurations?.find(
			(row: MetricCatalogDomainRow) =>
				String(row.arquitectura_id) === String(draft.arquitectura_id)
		);
		if (!draft.arquitectura_id || arquitectura?.tipo_rima_id) return [];
		// Leía `domain.vocabularies`, que **no existe**: no está entre los recursos del dominio ni
		// lo rellena nadie. Así que esta lista salía siempre vacía y el régimen de un esquema
		// escrito no se ha podido preguntar nunca, en las doce arquitecturas que admiten más de uno.
		const terminos = new Map<string, { id: string; slug: string; etiqueta: string }>();
		for (const esquema of props.catalog.domain.rhymePatterns) {
			if (String(esquema.arquitectura_id) !== String(draft.arquitectura_id)) continue;
			if (!esquema.tipo_rima_id) continue;
			const termino = props.catalog.rhymeTypes?.find(
				(row: MetricCatalogOption) => String(row.id) === String(esquema.tipo_rima_id)
			);
			if (!termino) continue;
			if (termino.slug) terminos.set(termino.slug, {
				id: String(termino.id), slug: termino.slug, etiqueta: termino.label || termino.slug
			});
		}
		return terminos.size > 1
			? [...terminos.values()]
			: [];
	});

	/**
	 * Las arquitecturas de la forma que el catálogo declara **intercalables**.
	 *
	 * Una arquitectura intercalable aparece entre realizaciones de otra de su misma forma sin que el
	 * pasaje deje de ser esa forma: la décima aumentada entre décimas normales, que alarga su miembro
	 * final de cuatro versos a seis y que Morley y Bruerton documentan así. **No es una desviación**,
	 * y por eso no se registra como tal: la norma admite la estrofa larga.
	 *
	 * Se excluye la de la propia secuencia —una unidad no es excepción de sí misma— y sale vacío en
	 * todas las formas menos una, que es donde el editor no ve nada de esto.
	 */
	const interleavedArchitectures = $derived(
		!draft.forma_id
			? []
			: props.catalog.configurations
					.filter(
						(configuration: MetricCatalogConfiguration) =>
							configuration.forma_id === draft.forma_id &&
							configuration.activo &&
							configuration.intercalable &&
							configuration.arquitectura_id !== draft.arquitectura_id
					)
					.map((configuration: MetricCatalogConfiguration) => ({
						arquitectura_id: String(configuration.arquitectura_id),
						nombre: String(configuration.nombre),
						descripcion: configuration.descripcion
					}))
	);

	/** Las secciones de esas arquitecturas, para que la unidad marcada se dibuje por las suyas. */
	const interleavedSections = $derived(
		draft.arquitectura_id ? seccionesIntercalables(props.catalog, draft.arquitectura_id) : []
	);

	/**
	 * Marcar o desmarcar una unidad como la excepción.
	 *
	 * Solo se toca esa unidad. Que el pasaje deje de dividirse en unidades iguales lo deduce el plan
	 * —`metricUnitPlan` apaga `countFromRange` en cuanto hay una excepción—, y la longitud deja de
	 * exigir la congruencia por el mismo motivo.
	 */
	function setUnitArchitecture(unit: MetricUnitDraft, arquitecturaId: string | null) {
		const marcadas = draft.unidades.map((row: MetricUnitDraft) =>
			row.realizacion_id === unit.realizacion_id
				? { ...row, arquitectura_id: arquitecturaId }
				: row
		);
		// **Marcar la excepción rehace la estructura de esa unidad.** La espinela tiene tres
		// secciones y la aumentada dos: las viejas se van y entran las nuevas. Lo hace la misma
		// función que normaliza al elegir arquitectura, para que no haya dos maneras de construir
		// lo mismo. Y de paso apaga la derivación desde el rango, porque una tirada con una
		// aumentada ya no mide un múltiplo de diez.
		draft.unidades = normalizeStructuredUnits(
			props.catalog,
			marcadas,
			draft.elecciones,
			draft.arquitectura_id,
			draft.v_ini,
			draft.v_fin,
			desviacionesConRango
		);
	}

	const dominantMetreSyllables = $derived.by(() => {
		if (!draft.arquitectura_id) return null;
		const patternIds = new Set(
			props.catalog.domain.metricPatterns
				.filter(
					(pattern: MetricCatalogDomainRow) =>
						pattern.arquitectura_id === draft.arquitectura_id
				)
				.map((pattern: MetricCatalogDomainRow) => String(pattern.esquema_metrico_id))
		);
		const metreIds = new Set(
			props.catalog.domain.metricOptions
				.filter(
					(option: MetricCatalogDomainRow) =>
						patternIds.has(String(option.esquema_metrico_id)) && option.rol === 'dominante'
				)
				.map((option: MetricCatalogDomainRow) => String(option.metro_id))
		);
		const syllables = [
			...new Set(
				props.catalog.domain.verseModels
					.filter((metre: MetricCatalogDomainRow) => metreIds.has(String(metre.metro_id)))
					.map((metre: MetricCatalogDomainRow) => Number(metre.silabas))
					.filter((value: number) => Number.isFinite(value) && value > 0)
			)
		];
		return syllables.length === 1 ? syllables[0] : null;
	});
	const disposicionesQuebrados = $derived(
		disposicionesDeQuebrados(props.catalog.domain, draft.arquitectura_id)
	);
	const choiceOptionsForDraft = $derived(
		props.catalog.domain.choiceOptions.filter(
			(row: MetricCatalogDomainRow) =>
				row.activo &&
				choiceGroupsForDraft.some(
					(group: MetricCatalogDomainRow) => group.grupo_eleccion_id === row.grupo_eleccion_id
				)
		).map((row: MetricCatalogDomainRow) => {
			const metre = props.catalog.domain.verseModels.find(
				(candidate: MetricCatalogDomainRow) => candidate.metro_id === row.metro_id
			);
			return {
				...row,
				disposiciones_quebrados: disposicionesQuebrados,
				metro_silabas: metre?.silabas ?? null,
				metro_base_silabas: dominantMetreSyllables
			};
		})
	);
	/**
	 * Lo que cada variedad afirma, ya resuelto: su rima y lo que mide cada verso.
	 *
	 * Una variedad **reúne un esquema de rima y uno métrico** —el sexteto-lira tiene ocho, que
	 * combinan tres disposiciones con seis medidas—, y el resumen de la secuencia solo sabía leer
	 * preguntas de metro y de rima: elegir una variedad no cambiaba nada de lo que se veía. Se
	 * resuelve aquí, que es donde vive el catálogo entero, y baja masticado.
	 */
	const varietiesForDraft = $derived.by(() => {
		if (!draft.arquitectura_id) return [];
		return props.catalog.domain.patternCombinations
			.filter(
				(row: MetricCatalogDomainRow) =>
					String(row.arquitectura_id) === String(draft.arquitectura_id)
			)
			.map((row: MetricCatalogDomainRow) => {
				const rima = props.catalog.domain.rhymePatterns.find(
					(candidate: MetricCatalogDomainRow) =>
						String(candidate.esquema_rima_id) === String(row.esquema_rima_id)
				);
				const posiciones = props.catalog.domain.metricPositions
					.filter(
						(candidate: MetricCatalogDomainRow) =>
							String(candidate.esquema_metrico_id) === String(row.esquema_metrico_id)
					)
					.sort(
						(a: MetricCatalogDomainRow, b: MetricCatalogDomainRow) =>
							Number(a.posicion ?? 0) - Number(b.posicion ?? 0)
					);
				return {
					variedadId: String(row.variedad_id),
					notacion: rima?.notacion ? String(rima.notacion) : null,
					medidas: posiciones.map((posicion: MetricCatalogDomainRow) => {
						const metre = props.catalog.domain.verseModels.find(
							(candidate: MetricCatalogDomainRow) =>
								String(candidate.metro_id) === String(posicion.metro_id)
						);
						const silabas = Number(metre?.silabas);
						return Number.isFinite(silabas) && silabas > 0 ? silabas : null;
					})
				};
			});
	});
	const exceptions = $derived(exceptionalLengthRanges(draft.v_ini, draft.v_fin, desviacionesConRango));
	const wholeRangeExceptional = $derived(exceptions.length === 1 &&
		exceptions[0].v_ini === draft.v_ini && exceptions[0].v_fin === draft.v_fin);
	const lengthError = $derived(draft.v_fin >= draft.v_ini ? metricLengthError(
		selectedLengthRule,
		draft.v_ini,
		draft.v_fin,
		selectedConfiguration?.nombre,
		selectedForm?.nombre,
		hayUnidadConArquitecturaPropia(draft.unidades),
		desviacionesConRango
	) : null);
	const requiereConfirmacion = $derived(Boolean(lengthError && !exceptions.length && !isEditorialOutput && !rangoEstructuralPendiente));
	const conflictoDeReparto = $derived(lengthError && selectedLengthRule && !rangoEstructuralPendiente
		? tramoIncompatibleEntreExcepciones(selectedLengthRule, draft.v_ini, draft.v_fin, desviacionesConRango)
		: null);
	const tramoConConflicto = $derived.by(() => {
		const conflicto = conflictoDeReparto;
		if (!conflicto) return null;
		return desviacionesConRango.find((tramo) => {
			if (!esExtensionExcepcional(tramo) || continuaElPatron(tramo)) return false;
			return conflicto.lado === 'antes'
				? tramo.v_ini === conflicto.exception.v_ini
				: tramo.v_fin === conflicto.exception.v_fin;
		});
	});
	const avisoDelTramo = $derived.by(() => {
		if (!conflictoDeReparto || !selectedLengthRule) return null;
		const { v_ini, v_fin, lado } = conflictoDeReparto;
		const cantidad = normativeMetricLength(v_ini, v_fin, desviacionesConRango);
		const donde = lado === 'antes' ? 'Antes' : 'Después';
		const extremo = lado === 'antes' ? 'inicial' : 'final';
		const rango = v_ini === v_fin ? `v. ${v_ini}` : `vv. ${v_ini}–${v_fin}`;
		return `${donde} del tramo ${cantidad === 1 ? 'queda 1 verso' : `quedan ${cantidad} versos`} para el reparto (${rango}). El reparto requiere ${selectedLengthRule.explicacion}. Revisa el verso ${extremo} del tramo.`;
	});
	const planDeExtension = $derived(
		requiereConfirmacion ? planDeExtensionExcepcional(props.catalog, draft, selectedLengthRule) : null
	);
	const unitPlanForDraft = $derived(
		metricUnitPlan(selectedConfiguration, sectionsForDraft, selectedForm?.nivel_estructural, draft.unidades)
	);
	const hasDerivedUnitCount = $derived(unitPlanForDraft?.countFromRange ?? false);
	const repartoFijoPendiente = $derived(hasDerivedUnitCount && Boolean(
		rangoEstructuralPendiente || tramoConConflicto || (lengthError && !planDeExtension)
	));
	const avisoDeLongitud = $derived.by(() => {
		if (!requiereConfirmacion) return null;
		if (!planDeExtension) return unitPlanForDraft || draft.unidades.length > 0
			? 'La secuencia conservará su forma y su rango. Se guardará sin unidades ni respuestas por unidad.'
			: 'Se registrará la extensión de toda la secuencia como excepcional.';
		const { completas, tramos } = planDeExtension;
		const rangos = tramos.map(({ v_ini, v_fin }) => v_ini === v_fin ? String(v_ini) : `${v_ini}–${v_fin}`);
		const singular = tramos.length === 1 && tramos[0].v_ini === tramos[0].v_fin;
		return `Se ${completas === 1 ? 'conservará 1 unidad completa con sus respuestas' : `conservarán ${completas} unidades completas con sus respuestas`}. ${singular ? `El v. ${rangos[0]} quedará` : `Los vv. ${rangos.join(', ')} quedarán`} fuera del reparto.`;
	});
	const avisoDeExtensionEnEdicion = $derived.by(() => {
		if (!avisoDeLongitud) return null;
		if (planDeExtension) return `${lengthError} ${avisoDeLongitud}`;
		if (!unitPlanForDraft) return `${lengthError} Puedes guardar la secuencia con esta extensión.`;
		const preguntas = repartoFijoPendiente && unitChoiceGroups.length > 0
			? ' Las preguntas de cada unidad aparecerán cuando se pueda calcular el reparto.'
			: '';
		return `${lengthError}${preguntas} Si puedes localizar la excepción, indica sus versos en «Registrar una desviación». También puedes guardar la secuencia sin repartirla en unidades.`;
	});
	const hasStructuredEditor = $derived(
		!wholeRangeExceptional &&
		Boolean(unitPlanForDraft) &&
			(unitChoiceGroups.length > 0 || sectionsForDraft.length > 0 || !hasDerivedUnitCount)
	);
	const normFacts = $derived(
		draft.arquitectura_id
			? metricNormFacts({
					architectureId: draft.arquitectura_id,
					domain: props.catalog.domain,
					unitPlan: unitPlanForDraft,
					lengthRule: selectedLengthRule,
					rhymeTypes: props.catalog.rhymeTypes
				})
			: []
	);
	const normGrid = $derived(
		draft.arquitectura_id
			? metricNormGrid({
					architectureId: draft.arquitectura_id,
					domain: props.catalog.domain,
					rhymeTypes: props.catalog.rhymeTypes
				})
			: null
	);
	const longitudDelPatron = $derived(longitudFija(
		selectedConfiguration?.unidad_versos_min, selectedConfiguration?.unidad_versos_max
	));
	const fragmentosDelPatron = $derived(desviacionesConRango
		.filter((d) => esExtensionExcepcional(d) && Boolean(d.tratamiento_extension))
		.sort((a, b) => a.v_ini - b.v_ini)
	);
	const medidasDelPatron = $derived.by(() => {
		const admiteQuebrados = unitChoiceGroups.some(
			(grupo: MetricCatalogDomainRow) => grupo.slug === 'posiciones_pie_quebrado' &&
				!grupo.seccion_id && Number(grupo.selecciones_min) === 0
		);
		const base = admiteQuebrados && typeof dominantMetreSyllables === 'number' ? dominantMetreSyllables : null;
		return normGrid?.celdas.map(({ medida }) => {
			if (medida?.silabas) return Number(medida.silabas);
			// Los quebrados se marcan. Sin esa marca, la celda se lee con la medida de base.
			return base && medida?.alternativas.includes(String(base)) ? base : null;
		});
	});

	function admitePosicionesDelPatron(deviation: MetricDeviationDraft) {
		return esExtensionExcepcional(deviation) && deviation.tratamiento_extension === 'fragmento_patron' && longitudDelPatron !== null &&
			deviation.v_fin - deviation.v_ini + 1 < longitudDelPatron;
	}

	const opcionesDeEstructura = [
		{ value: 'continuar_patron', label: 'Versos adicionales', rango: 'Rango de los versos adicionales' },
		{ value: 'fragmento_patron', label: 'Tramo incompleto de la misma forma', rango: 'Rango del tramo' },
		{ value: 'otra_forma', label: 'Otra forma dentro de la tirada', rango: 'Rango de la forma integrada' },
		{ value: 'falta', label: 'Laguna textual', rango: 'Posiciones vacías' },
		{ value: 'extension_excepcional', label: 'Extensión excepcional, lectura por determinar', rango: 'Rango de la excepción' }
	] as const;

	function opcionDeEstructura(deviation: MetricDeviationDraft) {
		if (continuaElPatron(deviation)) return 'continuar_patron';
		if (esExtensionExcepcional(deviation) && deviation.tratamiento_extension !== 'misma_forma') {
			return deviation.tratamiento_extension ?? 'extension_excepcional';
		}
		return deviation.relacion_norma;
	}

	function elegirOpcionDeEstructura(deviation: MetricDeviationDraft, opcion: string) {
		if (opcion === 'continuar_patron' || opcion === 'fragmento_patron' || opcion === 'otra_forma') {
			deviation.relacion_norma = 'extension_excepcional';
			elegirTratamiento(deviation, opcion);
			return;
		}
		deviation.relacion_norma = opcion as MetricDeviationDraft['relacion_norma'];
		if (opcion === 'falta') setObserved(deviation, '');
		elegirTratamiento(deviation, null);
	}

	function faltanVersosParaElPatron(deviation: MetricDeviationDraft): boolean {
		const restantes = draft.v_fin - draft.v_ini - (deviation.v_fin - deviation.v_ini);
		return restantes < (longitudDelPatron ?? selectedLengthRule?.minimo_versos ?? 1);
	}

	function elegirTratamiento(deviation: MetricDeviationDraft, tratamiento: MetricDeviationDraft['tratamiento_extension']) {
		deviation.tratamiento_extension = tratamiento ?? null;
		if (!continuaElPatron(deviation)) deviation.versos_adicionales = null;
		if (tratamiento !== 'fragmento_patron') deviation.posiciones_del_patron = null;
		if (tratamiento !== 'otra_forma') fijarArquitecturaDelTramo(deviation, '');
	}

	function versosQueFormanElPatron(deviation: MetricDeviationDraft): string | null {
		const unidad = draft.unidades.find((u: MetricUnitDraft) =>
			!u.realizacion_padre_id && u.v_ini <= deviation.v_ini && u.v_fin >= deviation.v_fin);
		const tramo = unidad ?? (longitudDelPatron !== null &&
			normativeMetricLength(draft.v_ini, draft.v_fin, desviacionesConRango) === longitudDelPatron ? draft : null);
		if (!tramo) return null;
		const rangos = structuralAdditionRanges(tramo.v_ini, tramo.v_fin, desviacionesConRango);
		let inicio = tramo.v_ini;
		const versos: string[] = [];
		for (const rango of rangos) {
			if (inicio < rango.v_ini) versos.push(inicio === rango.v_ini - 1 ? String(inicio) : `${inicio}–${rango.v_ini - 1}`);
			inicio = rango.v_fin + 1;
		}
		if (inicio <= tramo.v_fin) versos.push(inicio === tramo.v_fin ? String(inicio) : `${inicio}–${tramo.v_fin}`);
		return versos.length ? new Intl.ListFormat('es').format(versos) : null;
	}

	function arquitecturasDelTramo(deviation: MetricDeviationDraft): MetricCatalogConfiguration[] {
		const versos = deviation.v_fin - deviation.v_ini + 1;
		return props.catalog.configurations.filter((architecture: MetricCatalogConfiguration) =>
			architecture.activo && architecture.forma_id !== draft.forma_id &&
			architecture.unidad_versos_min !== null && architecture.unidad_versos_min <= versos &&
			architecture.unidad_versos_max !== null && versos <= architecture.unidad_versos_max
		);
	}

	function esquemasDelTramo(deviation: MetricDeviationDraft): MetricCatalogDomainRow[] {
		if (!deviation.arquitectura_del_tramo_id) return [];
		const versos = deviation.v_fin - deviation.v_ini + 1;
		return props.catalog.domain.rhymePatterns.filter((row: MetricCatalogDomainRow) =>
			row.arquitectura_id === deviation.arquitectura_del_tramo_id && !row.seccion_id &&
			typeof row.notacion === 'string' && leerEsquemaEscrito(row.notacion, { versos }).estado === 'ok'
		);
	}

	function opcionesDeRimaDelFragmento(deviation: MetricDeviationDraft): { notacion: string; etiqueta: string }[] {
		const posiciones = deviation.posiciones_del_patron;
		const longitud = longitudDelPatron;
		const versos = deviation.v_fin - deviation.v_ini + 1;
		if (!longitud || posiciones?.length !== versos) return [];
		const opciones = new Map<string, string>();
		const grupos = new Map<string, { desde: number; hasta: number }>();
		for (const grupo of unitChoiceGroups) {
			if (grupo.dimension !== 'rima') continue;
			const seccionId = grupo.seccion_tratada_id ?? grupo.seccion_id;
			const seccion = sectionsForDraft.find((fila: MetricCatalogDomainRow) => fila.seccion_id === seccionId);
			const bandas = seccion ? normGrid?.bandas.filter((banda) =>
				banda.nombre === structuredSectionLabel(seccion) && !banda.repeticiones
			) : [];
			const rango = seccionId ? (bandas?.length === 1 ? bandas[0] : null) : { desde: 1, hasta: longitud };
			if (rango && posiciones.every((posicion) => posicion >= rango.desde && posicion <= rango.hasta)) {
				grupos.set(String(grupo.grupo_eleccion_id), rango);
			}
		}
		for (const opcion of choiceOptionsForDraft) {
			const rango = grupos.get(String(opcion.grupo_eleccion_id));
			if (!rango || !opcion.esquema_rima_id) continue;
			const esquema = props.catalog.domain.rhymePatterns.find(
				(fila: MetricCatalogDomainRow) => fila.esquema_rima_id === opcion.esquema_rima_id
			);
			const notacion = rimaDelPatron(typeof esquema?.notacion === 'string' ? esquema.notacion : null);
			if (notacion?.length !== rango.hasta - rango.desde + 1) continue;
			const lectura = leerEsquemaEscrito(posiciones.map((posicion) => notacion[posicion - rango.desde]).join(''), { versos });
			if (lectura.estado !== 'ok') continue;
			const regimen = selectedConfiguration?.tipo_rima_id ? null : props.catalog.rhymeTypes?.find(
				(tipo: MetricCatalogOption) => tipo.id === esquema?.tipo_rima_id
			)?.slug ?? null;
			const propuesta = componerEsquemaEscrito(lectura.canonica, regimen);
			if (!opciones.has(propuesta)) opciones.set(propuesta, String(opcion.nombre ?? ''));
		}
		return [...opciones].map(([notacion, etiqueta]) => ({ notacion, etiqueta }));
	}

	function fijarArquitecturaDelTramo(deviation: MetricDeviationDraft, arquitecturaId: string) {
		deviation.arquitectura_del_tramo_id = arquitecturaId || null;
		deviation.esquema_rima_del_tramo_id = null;
		deviation.notacion_rima_del_tramo = null;
	}

	function leerRimaDelTramo(deviation: MetricDeviationDraft) {
		const arquitectura = props.catalog.configurations.find((fila: MetricCatalogConfiguration) =>
			fila.arquitectura_id === deviation.arquitectura_del_tramo_id);
		return leerEsquemaEscrito(deviation.notacion_rima_del_tramo, {
			versos: deviation.v_fin - deviation.v_ini + 1,
			catalogados: esquemasDelTramo(deviation).map((fila) => ({
				esquemaRimaId: String(fila.esquema_rima_id),
				notacion: String(fila.notacion),
				regimen: props.catalog.rhymeTypes?.find((r: MetricCatalogOption) =>
					r.id === (fila.tipo_rima_id ?? arquitectura?.tipo_rima_id))?.slug ?? null
			}))
		});
	}

	function regimenesDelTramo(deviation: MetricDeviationDraft): MetricCatalogOption[] {
		const arquitectura = props.catalog.configurations.find((fila: MetricCatalogConfiguration) =>
			fila.arquitectura_id === deviation.arquitectura_del_tramo_id);
		if (!arquitectura || arquitectura.tipo_rima_id) return [];
		const tipos = new Set(esquemasDelTramo(deviation).map((esquema) => esquema.tipo_rima_id));
		return (props.catalog.rhymeTypes ?? []).filter((r: MetricCatalogOption) => r.slug && tipos.has(r.id));
	}

	function fijarRimaDelTramo(deviation: MetricDeviationDraft) {
		const lectura = leerRimaDelTramo(deviation);
		if (lectura.estado !== 'ok') return;
		if (!lectura.regimen && lectura.esquemaCatalogadoId) {
			deviation.esquema_rima_del_tramo_id = lectura.esquemaCatalogadoId;
			deviation.notacion_rima_del_tramo = null;
		} else {
			deviation.notacion_rima_del_tramo = componerEsquemaEscrito(lectura.canonica, lectura.regimen);
		}
	}

	function alternarPosicionDelPatron(deviation: MetricDeviationDraft, posicion: number) {
		const actuales = deviation.posiciones_del_patron ?? [];
		const posiciones = actuales.includes(posicion)
			? actuales.filter((value) => value !== posicion)
			: [...actuales, posicion].sort((a, b) => a - b);
		deviation.posiciones_del_patron = posiciones.length ? posiciones : null;
	}
	const hasSequenceChoices = $derived(sequenceChoiceGroups.length > 0);

	/**
	 * Los rasgos que la forma admite y que nadie ha dicho que haya.
	 *
	 * **Un rasgo opcional sin responder no es una pregunta pendiente**: es una licencia que casi
	 * nunca se usa. Puestos arriba, cinco de ellos —el endecasílabo suelto tiene cinco— se leen como
	 * cinco cosas que hay que resolver, y hacen creer que el trabajo es mayor de lo que es. Bajan al
	 * pie, en una línea, y allí se despliegan en cuanto se dice que los hay.
	 *
	 * Lo que se ha dicho que hay conserva el mismo sitio: ya no es solo el botón, sino el campo con
	 * su respuesta y la acción para retirarlo.
	 */
	let rasgosPedidos = $state<string[]>([]);
	const esLicenciaDeSecuencia = (group: MetricCatalogDomainRow) =>
		Number(group.selecciones_min ?? 0) === 0 &&
		(String(group.dimension) === 'rasgo' || Boolean(group.rasgo_id));
	const rasgoSinTocar = (group: MetricCatalogDomainRow) => {
		const groupId = String(group.grupo_eleccion_id);
		if (!esLicenciaDeSecuencia(group)) return false;
		if (rasgosPedidos.includes(groupId)) return false;
		return (
			selectedChoiceIds(groupId, null).length === 0 && !choiceTextValue(groupId, null).trim()
		);
	};
	/**
	 * **Una pregunta que depende de otra va detrás de ella.**
	 *
	 * Las de la secuencia se pintan arriba, antes del reparto, porque hablan del pasaje entero. Las
	 * vocales de la asonancia también son de la secuencia, pero **no se pueden contestar hasta haber
	 * dicho la rima**, que se responde más abajo: puestas arriba, aparecían encabezando la lista en
	 * cuanto se elegía «asonante», por encima de la respuesta que las ha hecho aparecer. Bajan al
	 * mismo sitio donde vive una licencia ya activada —después del reparto—, que es donde se lee como
	 * lo que es: una consecuencia de lo que acabas de responder.
	 */
	const esCondicionadaPorLaRima = (group: MetricCatalogDomainRow) =>
		Boolean(group.solo_si_tipo_rima_id);
	const preguntasDeSecuencia = $derived(
		sequenceChoiceGroups.filter(
			(group: MetricCatalogDomainRow) =>
				!esLicenciaDeSecuencia(group) && !esCondicionadaPorLaRima(group)
		)
	);
	/**
	 * Las condicionadas que hoy aplican. `choiceGroupsForDraft` ya ha dejado fuera las que no.
	 */
	const condicionadasDeSecuencia = $derived(
		sequenceChoiceGroups.filter(esCondicionadaPorLaRima)
	);
	/**
	 * Una licencia activada sigue en el pie donde se añadió. Antes pasaba a
	 * `preguntasDeSecuencia` y reaparecía encima de todas las preguntas de unidad, un salto que no
	 * sufrían las licencias de unidad como el pie quebrado.
	 */
	const licenciasActivasDeSecuencia = $derived(
		sequenceChoiceGroups.filter(
			(group: MetricCatalogDomainRow) =>
				esLicenciaDeSecuencia(group) && !rasgoSinTocar(group) &&
				String(group.grupo_eleccion_id) !== finalSistematico?.grupoId
		)
	);
	const rasgosQueAdmite = $derived(
		sequenceChoiceGroups.filter((group: MetricCatalogDomainRow) =>
			rasgoSinTocar(group) && String(group.grupo_eleccion_id) !== finalSistematico?.grupoId
		)
	);
	const cuantasLicenciasDeSecuencia = $derived(rasgosQueAdmite.length + Number(admiteFinalPredominante));

	function quitarLicenciaDeSecuencia(group: MetricCatalogDomainRow) {
		const groupId = String(group.grupo_eleccion_id);
		draft.elecciones = draft.elecciones.filter(
			(choice: MetricChoiceDraft) =>
				!(choice.grupo_eleccion_id === groupId && choice.realizacion_id === null)
		);
		rasgosPedidos = rasgosPedidos.filter((id) => id !== groupId);
	}
	const materializedUnitCount = $derived(
		unitPlanForDraft
			? draft.unidades.filter(
					(unit: MetricUnitDraft) =>
						unit.realizacion_padre_id === null && unit.seccion_id === null
				).length
			: 0
	);
	/**
	 * Cuántas veces cabe en el pasaje lo que la arquitectura repite.
	 *
	 * Una serie no estrófica no materializa unidades, pero **sí sabemos cuántas veces se repite lo
	 * que la dibuja**: la endecha real pide ciclos completos de cuatro versos, así que en veintiocho
	 * caben siete. El dato ya existía y solo se usaba para el aviso de cuando el rango *no* cuadra;
	 * decirlo también cuando cuadra es la mitad que faltaba.
	 */
	const reparticionDelPasaje = $derived(
		exceptions.length ? null : metricLengthCycles(
			selectedLengthRule,
			draft.v_ini,
			draft.v_fin,
			hayUnidadConArquitecturaPropia(draft.unidades),
			desviacionesConRango
		)
	);
	/**
	 * Cómo se llama lo contado. Sale del `origen` de la regla, que es donde el catálogo ya lo dice:
	 * la lira cuenta **unidades** y el romance, **ciclos de rima**. Llamarlo «ciclos» a todo hacía
	 * que la cabecera y el cuerpo de la misma pantalla nombraran distinto una misma cosa.
	 */
	/**
	 * De qué son los versos que sobran, cuando la arquitectura declara un cierre opcional.
	 *
	 * El terceto encadenado mide `3n` o `3n+1`, y ese verso de más es su remate final. Las dos
	 * congruencias son **excluyentes** —`3n ≡ 0` y `3n+1 ≡ 1` en módulo 3—, así que **el rango ya
	 * decide si el cierre está**: en cuarenta versos la única lectura posible lo lleva, y en treinta
	 * y nueve no cabe. Por eso no se pregunta; lo que faltaba era decir su nombre en vez de «y 1
	 * verso más», que obliga a adivinar qué es.
	 */
	const nombreDeLosSobrantes = $derived.by(() => {
		const sobrantes = reparticionDelPasaje?.sobrantes ?? 0;
		if (sobrantes <= 0) return null;
		const cierre = sectionsForDraft.find(
			(row: MetricCatalogDomainRow) =>
				Number(row.repeticiones_min ?? 1) === 0 &&
				Number(row.repeticiones_max ?? 1) === 1 &&
				Number(row.versos_min) === sobrantes &&
				Number(row.versos_max) === sobrantes
		);
		return cierre?.nombre ? String(cierre.nombre) : null;
	});
	const nombreDeLaReparticion = $derived(
		reparticionDelPasaje ? metricLengthNoun(reparticionDelPasaje.origen) : null
	);

	const addedVerseCount = $derived(
		structuralAdditionCount(draft.v_ini, draft.v_fin, desviacionesConRango)
	);
	const outsideCompleteUnits = $derived(rangesOutsideCompleteUnits(draft.v_ini, draft.v_fin, desviacionesConRango));
	const additionKey = $derived(JSON.stringify(outsideCompleteUnits));
	let previousAdditionKey = '[]';
	$effect(() => {
		// Al teclear una desviación localizada, espera a que queden tramos capaces de formar unidades.
		if (rangoEstructuralPendiente || (exceptions.length && lengthError)) return;
		const key = additionKey;
		if (key === previousAdditionKey) return;
		untrack(() => {
			if (key !== '[]' || previousAdditionKey !== '[]') normalizeDraftUnits();
		});
		previousAdditionKey = key;
	});

	function normalizeDraftUnits(units: MetricUnitDraft[] = draft.unidades) {
		if (!draft.arquitectura_id) return;
		const next = normalizeStructuredUnits(
			props.catalog, units, draft.elecciones, draft.arquitectura_id,
			draft.v_ini, draft.v_fin, desviacionesConRango
		);
		const kept = new Set(next.map((unit) => unit.realizacion_id));
		removeStructuredReferences(
			units.filter((unit) => !kept.has(unit.realizacion_id)).map((unit) => unit.realizacion_id)
		);
		draft.unidades = next;
	}

	const structureCoverage = $derived(
		metricStructureCoverage(draft.v_ini, draft.v_fin, draft.unidades, desviacionesConRango)
	);

	// Algunas arquitecturas no cíclicas pueden compartir la medida de varias secciones. Las
	// composiciones variables se excluyen: mezclar composición, sección y ciclo en una zona
	// común confundía más de lo que ahorraba, y se responden directamente por partes.
	const measureGroups = $derived(
		unitChoiceGroups.filter(
			(group: MetricCatalogDomainRow) =>
				group.dimension === 'metro' && Boolean(group.seccion_id)
		)
	);
	const measureMetres = $derived.by(() => {
		const byMetre = new Map<string, string>();
		for (const group of measureGroups) {
			for (const option of optionsForGroup(String(group.grupo_eleccion_id))) {
				if (option.metro_id) byMetre.set(String(option.metro_id), String(option.nombre));
			}
		}
		return [...byMetre].map(([id, label]) => ({ id, label }));
	});
	const measureAnswers = $derived.by(() => {
		const metres = new Set<string>();
		let answered = 0;
		let total = 0;
		for (const group of measureGroups) {
			const groupId = String(group.grupo_eleccion_id);
			const options = optionsForGroup(groupId);
			for (const unit of unitsForGroup(group)) {
				total += 1;
				const selected = selectedChoiceIds(groupId, unit.realizacion_id);
				if (selected.length === 0) continue;
				answered += 1;
				for (const optionId of selected) {
					const option = options.find(
						(candidate: MetricCatalogDomainRow) =>
							String(candidate.opcion_eleccion_id) === optionId
					);
					if (option?.metro_id) metres.add(String(option.metro_id));
				}
			}
		}
		return { total, answered, metres: [...metres] };
	});
	const uniformMetreId = $derived(
		measureAnswers.total > 0 &&
			measureAnswers.answered === measureAnswers.total &&
			measureAnswers.metres.length === 1
			? measureAnswers.metres[0]
			: null
	);
	const hasCompositionMeasure = $derived(
		measureGroups.length >= 2 &&
			!Boolean(
				unitPlanForDraft &&
					!unitPlanForDraft.countFromRange &&
					sectionsForDraft.length > 0
			)
	);

	// Un tramo sin forma también elige arquitectura, así que la identificación se resuelve igual
	// para todo: forma y arquitectura.
	const identificationResolved = $derived(
		Boolean(draft.forma_id) && Boolean(draft.arquitectura_id)
	);
	const identificationOpen = $derived(!identificationResolved || identificationForced);
	/** Sin quien la gobierne desde fuera, la sección métrica está siempre abierta. */
	const seccionMetricaAbierta = $derived(props.seccionAbierta !== false);

	/**
	 * La identificación se lee en dos alturas: la forma, que es el dato que el editor
	 * busca de un vistazo, y el resto —arquitectura y unidades— en segundo plano. El rango
	 * no está aquí: vive en la cabecera, junto al título de la secuencia.
	 */
	const identificationForm = $derived(draft.forma_id ? formLabel(draft.forma_id) : '');
	const identificationDetails = $derived.by(() => {
		const parts: string[] = [];
		if (draft.arquitectura_id && configurationsForDraft.length > 1) {
			parts.push(configurationLabel(draft.arquitectura_id));
		}
		if (materializedUnitCount > 1 && unitPlanForDraft?.extent && hasDerivedUnitCount) {
			parts.push(`${materializedUnitCount} unidades de ${unitPlanForDraft.extent.minimum} versos`);
		} else if (materializedUnitCount > 1) {
			parts.push(`${materializedUnitCount} unidades`);
		}
		return parts.join(' — ');
	});
	const identificationSummary = $derived(
		[identificationForm, identificationDetails].filter(Boolean).join(' — ')
	);

	const summary = $derived.by(() => {
		const parts: string[] = [];
		if (draft.forma_id) parts.push(formLabel(draft.forma_id));
		if (draft.arquitectura_id && configurationsForDraft.length > 1) {
			parts.push(configurationLabel(draft.arquitectura_id));
		}
		const verses = draft.v_fin - draft.v_ini + 1;
		parts.push(`vv. ${draft.v_ini}–${draft.v_fin}`);
		parts.push(`${verses} ${verses === 1 ? 'verso' : 'versos'}`);
		if (materializedUnitCount > 1) parts.push(`${materializedUnitCount} unidades`);
		if (finalAcentualVigente) parts.push(etiquetaFinal[finalAcentualVigente]);
		return parts.join(' — ');
	});

	function formLabel(id: string): string {
		return (
			props.catalog.forms.find((form: MetricCatalogForm) => form.forma_id === id)?.nombre ?? id
		);
	}

	function configurationLabel(id: string): string {
		return (
			props.catalog.configurations.find(
				(configuration: MetricCatalogConfiguration) => configuration.arquitectura_id === id
			)?.nombre ?? id
		);
	}

	function optionsForGroup(groupId: string): MetricCatalogDomainRow[] {
		return props.catalog.domain.choiceOptions
			.filter(
				(row: MetricCatalogDomainRow) =>
					String(row.grupo_eleccion_id) === groupId && row.activo
			)
			.sort(
				(a: MetricCatalogDomainRow, b: MetricCatalogDomainRow) =>
					Number(a.orden ?? 999) - Number(b.orden ?? 999)
			);
	}

	function selectedChoiceIds(groupId: string, unitId: string | null): string[] {
		return draft.elecciones
			.filter(
				(choice: MetricChoiceDraft) =>
					choice.grupo_eleccion_id === groupId &&
					choice.realizacion_id === unitId &&
					Boolean(choice.opcion_eleccion_id)
			)
			.map((choice: MetricChoiceDraft) => choice.opcion_eleccion_id as string);
	}

	function choiceTextValue(groupId: string, unitId: string | null): string {
		return (
			draft.elecciones.find(
				(choice: MetricChoiceDraft) =>
					choice.grupo_eleccion_id === groupId &&
					choice.realizacion_id === unitId &&
					Boolean(choice.valor_texto)
			)?.valor_texto ?? ''
		);
	}

	function normalizeRhymeScheme(value: string): string {
		return compactRhymeNotation(value);
	}

	function setChoices(groupId: string, unitId: string | null, optionIds: string[]) {
		draft.elecciones = [
			...draft.elecciones.filter(
				(choice: MetricChoiceDraft) =>
					!(choice.grupo_eleccion_id === groupId && choice.realizacion_id === unitId)
			),
			...optionIds.map((optionId) => ({
				realizacion_id: unitId,
				grupo_eleccion_id: groupId,
				opcion_eleccion_id: optionId,
				valor_texto: null,
				observaciones: null
			}))
		];
	}

	function setChoiceText(groupId: string, unitId: string | null, value: string) {
		// Una serie de medidas se escribe con espacios y con números: la normalización de la rima
		// le quitaría precisamente lo que la separa en versos.
		const esSerie = sequenceChoiceGroups.some(
			(group: MetricCatalogDomainRow) =>
				String(group.grupo_eleccion_id) === groupId &&
				String(group.tipo_control ?? '') === 'serie_medidas'
		);
		const normalized = esSerie
			? value.replace(/\s+/g, ' ').trimStart()
			: normalizeRhymeScheme(value);
		draft.elecciones = [
			...draft.elecciones.filter(
				(choice: MetricChoiceDraft) =>
					!(choice.grupo_eleccion_id === groupId && choice.realizacion_id === unitId)
			),
			...(normalized
				? [
						{
							realizacion_id: unitId,
							grupo_eleccion_id: groupId,
							opcion_eleccion_id: null,
							valor_texto: normalized,
							observaciones: null
						}
					]
				: [])
		];
	}

	function choiceCount(groupId: string, unitId: string | null): number {
		return draft.elecciones.filter(
			(choice: MetricChoiceDraft) =>
				choice.grupo_eleccion_id === groupId && choice.realizacion_id === unitId
		).length;
	}

	/** Las realizaciones a las que se dirige una pregunta por unidad. */
	function unitsForGroup(group: MetricCatalogDomainRow): MetricUnitDraft[] {
		return targetUnitsForGroup(draft.unidades, group, choiceOptionsForDraft);
	}

	/** Responde de una vez la medida de todas las secciones con versos. */
	function applyMetreToAllSections(metreId: string) {
		if (!metreId) return;
		let next = [...draft.elecciones];
		for (const group of measureGroups) {
			const groupId = String(group.grupo_eleccion_id);
			const options = optionsForGroup(groupId).filter(
				(option: MetricCatalogDomainRow) => String(option.metro_id) === metreId
			);
			if (options.length === 0) continue;
			const positional = options.every(
				(option: MetricCatalogDomainRow) => Number(option.posicion_unidad ?? 0) > 0
			);
			for (const unit of unitsForGroup(group)) {
				const unitLength = unit.v_fin - unit.v_ini + 1;
				const chosen = positional
					? options.filter(
							(option: MetricCatalogDomainRow) =>
								Number(option.posicion_unidad) <= unitLength
						)
					: options.slice(0, Math.max(1, Number(group.selecciones_max ?? 1)));
				next = [
					...next.filter(
						(choice: MetricChoiceDraft) =>
							!(
								choice.grupo_eleccion_id === groupId &&
								choice.realizacion_id === unit.realizacion_id
							)
					),
					...chosen.map((option: MetricCatalogDomainRow) => ({
						realizacion_id: unit.realizacion_id,
						grupo_eleccion_id: groupId,
						opcion_eleccion_id: String(option.opcion_eleccion_id),
						valor_texto: null,
						observaciones: null
					}))
				];
			}
		}
		draft.elecciones = next;
	}

	/**
	 * Al elegir arquitectura, el rango se estira hasta lo que la estructura ocupa. **F65.**
	 *
	 * Las formas que crecen por ciclos materializan su ciclo mínimo en cuanto se las elige, y el
	 * rango recién creado —dos versos— no les llegaba: el villancico y el zéjel se abrían con un
	 * aviso en rojo, «la estructura ocupa 13 versos y el rango declara 2», antes de que el editor
	 * tocara nada. Un error de partida no dice nada de lo que se está anotando y enseña a no leer
	 * los avisos.
	 *
	 * **Solo al elegir, y solo hacia arriba.** No es sincronizar el rango con la estructura, que es
	 * justo lo que no se hace —«ajusta las unidades o revisa el verso final; el rango no cambiará
	 * automáticamente»—: es que el rango de una secuencia recién abierta todavía no dice nada, y
	 * ponerlo donde la forma lo deja es lo que haría el editor a mano un segundo después.
	 */
	function resetForConfiguration(configurationId: string) {
		draft.arquitectura_id = configurationId;
		draft.unidades = normalizeStructuredUnits(
			props.catalog,
			[],
			[],
			configurationId,
			draft.v_ini,
			draft.v_fin
		);
		const ultimo = draft.unidades.reduce(
			(mayor: number, unit: MetricUnitDraft) => Math.max(mayor, unit.v_fin),
			draft.v_ini - 1
		);
		if (!rangoExplicito && ultimo > draft.v_fin) draft.v_fin = ultimo;
		draft.elecciones = [];
		draft.desviaciones = [];
		rangosPendientes.clear();
		tarjetasDeDesviacionAbiertas.clear();
		rangoDeDesviacionEnEdicion = null;
	}

	export function changeForm(formId: string) {
		draft.forma_id = formId;
		identificationForced = true;
		const form = props.catalog.forms.find((item: MetricCatalogForm) => item.forma_id === formId);
		// Un tramo acota su rango —un verso el aislado, dos lo menos el irregular— y a partir de
		// ahí se comporta como cualquier otra entrada: elige arquitectura y responde lo suyo.
		if (form?.tipo_registro === 'sin_forma') {
			if (form.slug === 'verso_aislado') {
				draft.v_fin = draft.v_ini;
			} else if (form.slug === 'irregular' && draft.v_fin === draft.v_ini) {
				draft.v_fin = draft.v_ini + 1;
			}
		}
		const configurations = props.catalog.configurations.filter(
			(configuration: MetricCatalogConfiguration) =>
				configuration.forma_id === formId && configuration.activo
		);
		const principalConfiguration = configurations.find(
			(configuration: MetricCatalogConfiguration) => configuration.principal
		);
		resetForConfiguration(
			principalConfiguration?.arquitectura_id ??
				(configurations.length === 1 ? configurations[0].arquitectura_id : '')
		);
	}

	/**
	 * El rango de una desviación, acotado al de la secuencia y coherente consigo mismo.
	 *
	 * Se corrige mientras se escribe en vez de avisar después: una desviación fuera del pasaje que
	 * describe no es un dato que haya que discutir, es un dedo.
	 */
	function fijarRangoDeDesviacion(
		deviation: MetricDeviationDraft,
		inicio: number,
		fin: number
	) {
		const vIni = Math.min(Math.max(Number.isFinite(inicio) ? inicio : deviation.v_ini, draft.v_ini), draft.v_fin);
		const vFin = Math.min(Math.max(Number.isFinite(fin) ? fin : deviation.v_fin, vIni), draft.v_fin);
		if (deviation.v_ini === vIni && deviation.v_fin === vFin) return;
		deviation.v_ini = vIni;
		deviation.v_fin = vFin;
		deviation.posiciones_del_patron = null;
		if (deviation.versos_adicionales?.length) {
			deviation.versos_adicionales = deviation.versos_adicionales.filter(
				({ verso }) => verso >= deviation.v_ini && verso <= deviation.v_fin
			);
		}
		if (deviation.tratamiento_extension === 'fragmento_patron') deviation.notacion_rima_del_tramo = null;
		if (deviation.arquitectura_del_tramo_id &&
			!arquitecturasDelTramo(deviation).some((a) => a.arquitectura_id === deviation.arquitectura_del_tramo_id)) {
			fijarArquitecturaDelTramo(deviation, '');
		}
		if (deviation.esquema_rima_del_tramo_id &&
			!esquemasDelTramo(deviation).some((r) => r.esquema_rima_id === deviation.esquema_rima_del_tramo_id)) {
			deviation.esquema_rima_del_tramo_id = null;
		}
	}

	export function confirmarRangoDeDesviacionEnEdicion(): boolean {
		const pendiente = rangoDeDesviacionEnEdicion;
		if (!pendiente) return false;
		rangoDeDesviacionEnEdicion = null;
		const { bloque, desviacion } = pendiente;
		const inicio = bloque.querySelector<HTMLInputElement>('input[name="v_ini"]');
		const fin = bloque.querySelector<HTMLInputElement>('input[name="v_fin"]');
		if (!inicio || !fin) return false;
		const anterior = rangosPendientes.get(desviacion);
		const extremos = {
			nuevo: anterior?.nuevo ?? false,
			inicio: Number.isInteger(inicio.valueAsNumber) ? inicio.valueAsNumber : undefined,
			fin: Number.isInteger(fin.valueAsNumber) ? fin.valueAsNumber : undefined
		};
		if (extremos.inicio === undefined || extremos.fin === undefined ||
			extremos.inicio < draft.v_ini || extremos.fin > draft.v_fin || extremos.inicio > extremos.fin) {
			rangosPendientes.set(desviacion, extremos);
			return true;
		}
		// Un extremo provisional puede encoger el reparto y hacer desaparecer coplas con respuestas.
		// Aplicar ambos a la vez permite recalcular solo con el rango que ha indicado el editor.
		fijarRangoDeDesviacion(desviacion, extremos.inicio, extremos.fin);
		rangosPendientes.delete(desviacion);
		return true;
	}

	async function addDeviation() {
		const indice = draft.desviaciones.length;
		draft.desviaciones = [...draft.desviaciones, emptyDeviation(draft.v_ini, draft.v_fin)];
		const nueva = draft.desviaciones[indice];
		rangosPendientes.set(nueva, { nuevo: true });
		tarjetasDeDesviacionAbiertas.set(nueva, true);
		desviacionesAbiertas = true;
		await tick();
		const bloque = document.getElementById(`desviacion-${indice}`);
		bloque?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
		bloque?.querySelector('select')?.focus({ preventScroll: true });
	}

	export function confirmarLongitudDeLaSecuencia() {
		if (!avisoDeLongitud) return;
		const plan = planDeExtension;
		const tramos = plan?.tramos ?? [{ v_ini: draft.v_ini, v_fin: draft.v_fin }];
		draft.desviaciones = [...draft.desviaciones, ...tramos.map(({ v_ini, v_fin }) => ({
			...emptyDeviation(v_ini, v_fin), v_fin,
			dimension: 'estructura',
			relacion_norma: 'extension_excepcional'
		} as MetricDeviationDraft))];
		if (!plan) {
			normalizeDraftUnits();
			return;
		}
		const conservadas = new Set(plan.unidades.map((u) => u.realizacion_id));
		removeStructuredReferences(draft.unidades.filter((u) => !conservadas.has(u.realizacion_id)).map((u) => u.realizacion_id));
		draft.unidades = plan.unidades;
	}

	// El valor observado de una desviación vive en `desviaciones.ts`: son funciones puras y
	// merecen prueba. Aquí quedan solo los envoltorios que las atan al borrador vivo.

	const normSyllables = $derived(medidaDeLaNorma(props.catalog.domain, draft.arquitectura_id));
	const patronDeRimaDeSecuencia = $derived.by(() => {
		const respuestas = draft.elecciones.filter((respuesta) =>
			!respuesta.realizacion_id && sequenceChoiceGroups.some(
				(grupo: MetricCatalogDomainRow) => grupo.dimension === 'rima' && !grupo.seccion_tratada_id &&
					String(grupo.grupo_eleccion_id) === respuesta.grupo_eleccion_id
			)
		);
		if (respuestas.length === 1) {
			const respuesta = respuestas[0];
			if (respuesta.valor_texto) return separarRegimen(respuesta.valor_texto).notacion;
			const opcion = choiceOptionsForDraft.find(
				(fila: MetricCatalogDomainRow) => fila.opcion_eleccion_id === respuesta.opcion_eleccion_id
			);
			const esquema = props.catalog.domain.rhymePatterns.find(
				(fila: MetricCatalogDomainRow) => fila.esquema_rima_id === opcion?.esquema_rima_id
			);
			if (esquema?.notacion) return String(esquema.notacion);
		}
		const patrones = props.catalog.domain.rhymePatterns.filter(
			(fila: MetricCatalogDomainRow) => fila.arquitectura_id === draft.arquitectura_id &&
				fila.modalidad === 'definitoria' && !fila.seccion_id && fila.notacion
		);
		return patrones.length === 1 ? String(patrones[0].notacion) : null;
	});
	const desviacionesParaRima = $derived(desviacionesConRango.map((tramo) => {
		const id = tramo.esquema_rima_del_tramo_id ?? tramo.esquema_rima_observado_id;
		if (!id) return tramo;
		const esquema = props.catalog.domain.rhymePatterns.find(
			(fila: MetricCatalogDomainRow) => fila.esquema_rima_id === id
		);
		if (typeof esquema?.notacion !== 'string') return tramo;
		return tramo.esquema_rima_del_tramo_id
			? { ...tramo, notacion_rima_del_tramo: esquema.notacion }
			: { ...tramo, esquema_rima_observado: { notacion: esquema.notacion } };
	}));
	const unidadesDeRima = $derived(draft.unidades.filter((unidad) => !unidad.realizacion_padre_id)
		.sort((a, b) => a.v_ini - b.v_ini));
	const rimaObservada = $derived(resolverRimaObservada(
		draft.v_ini, draft.v_fin, patronDeRimaDeSecuencia, desviacionesParaRima, unidadesDeRima
	));
	const rangosAdicionales = $derived(structuralAdditionRanges(draft.v_ini, draft.v_fin, desviacionesConRango));
	const coordenadasAdicionales = $derived(metricAdditionCoordinates(rangosAdicionales));
	const rimaDelFragmento = $derived(rimaDelPatron(patronDeRimaDeSecuencia));
	const medidasObservadas = $derived(tramosDeMedidaObservada(props.catalog.domain, desviacionesConRango));
	const resumenConAdicionales = $derived(longitudDelPatron !== null && medidasDelPatron?.length === longitudDelPatron
		? notacionConVersosAdicionales(draft.v_ini, draft.v_fin, medidasDelPatron, desviacionesConRango,
			medidasObservadas, (verso) => rimaObservada.posicion(verso).signo)
		: null);

	function fijarDetalleAdicional(tramo: MetricDeviationDraft, verso: number, cambio: Partial<VersoAdicional>) {
		const actuales = tramo.versos_adicionales ?? [];
		const anterior = actuales.find((dato) => dato.verso === verso);
		const dato = { verso, silabas: null, rima: null, unidad_rima: null, ...anterior, ...cambio };
		if (!dato.rima || dato.rima === '-') dato.unidad_rima = null;
		const restantes = actuales.filter((detalle) => detalle.verso !== verso);
		tramo.versos_adicionales = dato.silabas === null && dato.rima === null
			? restantes : [...restantes, dato].sort((a, b) => a.verso - b.verso);
	}

	function referenciaAdicional(tramo: MetricDeviationDraft) {
		const verso = tramo.v_ini > draft.v_ini ? tramo.v_ini - 1 : tramo.v_fin + 1;
		if (verso > draft.v_fin || rangosAdicionales.some((rango) => verso >= rango.v_ini && verso <= rango.v_fin)) return null;
		const lectura = structureEditor?.medidaYRimaEn(verso);
		const observada = medidaObservadaEn(medidasObservadas, verso);
		const silabas = lectura?.silabas ?? (observada === undefined && longitudDelPatron !== null &&
			normativeMetricLength(draft.v_ini, draft.v_fin, desviacionesConRango) === longitudDelPatron
			? medidasDelPatron?.[coordenadasAdicionales.toNorm(verso) - draft.v_ini] ?? null : observada ?? null);
		const rima = lectura?.rima ?? rimaObservada.posicion(verso).signo;
		return silabas !== null || rima !== null ? {
			verso, silabas, rima,
			unidad_rima: unidadesDeRima.find((unidad) => unidad.v_ini <= verso && verso <= unidad.v_fin)?.v_ini ?? null
		} : null;
	}
	const filasSinUnidades = $derived.by(() => {
		const fueraDeFragmentos = (tramo: { v_ini: number; v_fin: number }) =>
			!fragmentosDelPatron.some((fragmento) => fragmento.v_ini <= tramo.v_ini && fragmento.v_fin >= tramo.v_fin);
		return [
			...fragmentosDelPatron.map((tramo) => ({ tipo: 'fragmento' as const, tramo })),
			...medidasObservadas.filter(fueraDeFragmentos).map((tramo) => ({ tipo: 'metro' as const, tramo })),
			...rimaObservada.tramos.filter(fueraDeFragmentos).map((tramo) => ({ tipo: 'rima' as const, tramo }))
		].sort((a, b) => a.tramo.v_ini - b.tramo.v_ini);
	});

	function elPatronDeterminaLaRima(fragmento: MetricDeviationDraft): boolean {
		return Boolean(proyectarPatronDelFragmento(fragmento, undefined, rimaDelFragmento)
			?.every(({ signo }) => signo !== null));
	}

	const rimaComunPorFragmento = $derived.by(() => {
		const rimas = new Map<MetricDeviationDraft, string>();
		const editor = structureEditor;
		const longitud = longitudDelPatron;
		if (!editor || !longitud) return rimas;
		const porPosiciones = new Map<string, string | null>();
		for (const tramo of fragmentosDelPatron) {
			const posiciones = tramo.posiciones_del_patron;
			if (!admitePosicionesDelPatron(tramo) || posiciones?.length !== tramo.v_fin - tramo.v_ini + 1 ||
				elPatronDeterminaLaRima(tramo)) continue;
			const clave = posiciones.join(',');
			if (!porPosiciones.has(clave)) {
				porPosiciones.set(clave, editor.rimaComunParaElFragmento(posiciones, longitud));
			}
			const esquema = porPosiciones.get(clave);
			if (esquema) rimas.set(tramo, esquema);
		}
		return rimas;
	});

	let rimaFragmentariaEnEdicion = $state.raw<MetricDeviationDraft | null>(null);

	async function irARimaDelFragmento(fragmento: MetricDeviationDraft) {
		desviacionesAbiertas = true;
		tarjetasDeDesviacionAbiertas.set(fragmento, true);
		rimaFragmentariaEnEdicion = fragmento;
		await tick();
		const campo = document.getElementById(`rima-fragmento-${draft.desviaciones.indexOf(fragmento)}`);
		campo?.closest('label')?.scrollIntoView({ block: 'center' });
		campo?.focus({ preventScroll: true });
	}

	function lecturaDelFragmento(fragmento: MetricDeviationDraft) {
		const patron = proyectarPatronDelFragmento(fragmento, medidasDelPatron, rimaDelFragmento);
		const lectura = fragmento.tratamiento_extension === 'fragmento_patron' ? leerRimaDelTramo(fragmento) : null;
		const local = lectura?.estado === 'ok' ? lectura.canonica : lectura?.estado === 'vacio'
			? rimaComunPorFragmento.get(fragmento) ?? null
			: null;
		const versos = Array.from({ length: fragmento.v_fin - fragmento.v_ini + 1 }, (_, indice) => {
			const verso = fragmento.v_ini + indice;
			const observada = rimaObservada.posicion(verso);
			const medidaObservada = medidaObservadaEn(medidasObservadas, verso);
			const silabas = medidaObservada === undefined ? patron?.[indice].silabas ?? null : medidaObservada;
			const signo = observada.desviacion ? observada.signo : local?.[indice] ?? patron?.[indice].signo ?? null;
			const letra = signo === '-' ? '–' : signo ? normalizeRhymeSymbol(signo, silabas) : '';
			return { signo, pieza: `${silabas ?? (medidaObservada === null ? '?' : '')}${letra}` };
		});
		return {
			notacion: versos.some(({ pieza }) => pieza)
				? componerEsquemaEscrito(versos.map(({ pieza }) => pieza || '?').join(' '), lectura?.estado === 'ok' ? lectura.regimen : null)
				: null,
			rimaCompleta: versos.every(({ signo }) => signo !== null)
		};
	}

	function esFinalAcentual(id: string) {
		const value = props.catalog.domain.traitValues.find((row: MetricCatalogDomainRow) => String(row.valor_id) === id);
		return Boolean(finalPredominante(value?.slug)) && props.catalog.domain.traits.some(
			(row: MetricCatalogDomainRow) => row.rasgo_id === value?.rasgo_id && row.slug === 'final_acentual'
		);
	}

	function observedOptions(dimension: MetricDeviationDimension | '') {
		return opcionesObservadas(
			props.catalog.domain,
			dimension,
			draft.arquitectura_id,
			sectionsForDraft,
			medidaDominante(props.catalog.domain, draft.arquitectura_id)
		);
	}

	const observedValue = valorObservado;

	function setObserved(deviation: MetricDeviationDraft, value: string) {
		fijarValorObservado(deviation, value);
	}

	function observedMetreNote(deviation: MetricDeviationDraft): string {
		return notaDelMetroObservado(props.catalog.domain, deviation, normSyllables);
	}

	function observedContradiction(deviation: MetricDeviationDraft): boolean {
		return contradiceLaRelacion(props.catalog.domain, deviation, normSyllables);
	}

	/**
	 * **Mover el principio mueve el final, siempre.** La secuencia conserva su longitud y se
	 * desplaza entera.
	 *
	 * Antes esto solo pasaba cuando la forma deriva sus unidades del rango; en las demás el final se
	 * quedaba quieto y podía acabar **detrás** del principio. Con un rango imposible la pantalla
	 * seguía calculando: en una forma de trece versos, 116–112 anunciaba que «la estructura rebasa el
	 * rango en 39 versos». El error existía, pero solo al pulsar Guardar, cuando llevaba un rato
	 * mintiendo.
	 */
	function updateSequenceStart(value: number) {
		const previousLength = draft.v_fin - draft.v_ini + 1;
		draft.v_ini = Math.max(1, value);
		if (isIsolatedVerse) {
			draft.v_fin = draft.v_ini;
			return;
		}
		draft.v_fin = draft.v_ini + previousLength - 1;
		if (outsideCompleteUnits.length) {
			normalizeDraftUnits();
			return;
		}
		if (hasDerivedUnitCount) {
			const { sections, options } = catalogParts(props.catalog, draft.arquitectura_id);
			const synchronized = syncRepeatedMetricUnits(
				draft.unidades,
				sections,
				unitPlanForDraft?.extent ?? null,
				draft.v_ini,
				draft.v_fin,
				draft.elecciones,
				options
			);
			if (synchronized.compatible) {
				removeStructuredReferences(synchronized.removedUnitIds);
				draft.unidades = synchronized.units;
			}
			return;
		}
		if (!hasStructuredEditor) return;
		draft.unidades = reflowMetricUnits(
			draft.unidades,
			sectionsForDraft,
			draft.v_ini,
			draft.elecciones,
			choiceOptionsForDraft
		);
	}

	/**
	 * El final no puede quedar antes que el principio. El navegador ya lo rechaza con `min`, pero un
	 * `input` admite que le escriban cualquier cosa: aquí se acota de verdad.
	 */
	function updateSequenceEnd(value: number) {
		if (isIsolatedVerse) {
			draft.v_fin = draft.v_ini;
			return;
		}
		draft.v_fin = Math.max(draft.v_ini, value);
		if (outsideCompleteUnits.length) {
			normalizeDraftUnits();
			return;
		}
		if (!hasDerivedUnitCount) return;
		const { sections, options } = catalogParts(props.catalog, draft.arquitectura_id);
		const synchronized = syncRepeatedMetricUnits(
			draft.unidades,
			sections,
			unitPlanForDraft?.extent ?? null,
			draft.v_ini,
			draft.v_fin,
			draft.elecciones,
			options
		);
		if (!synchronized.compatible) return;
		removeStructuredReferences(synchronized.removedUnitIds);
		draft.unidades = synchronized.units;
	}

	function confirmarExtremo(input: HTMLInputElement, campo: 'v_ini' | 'v_fin') {
		const value = input.valueAsNumber;
		if (Number.isFinite(value) && value !== draft[campo]) {
			draft.desviaciones = draft.desviaciones.filter((d) =>
				d.relacion_norma !== 'extension_excepcional' || d.v_ini !== draft.v_ini || d.v_fin !== draft.v_fin ||
				d.seccion_observada_id || d.observaciones || d.tratamiento_extension
			);
			rangoExplicito = true;
			if (campo === 'v_ini') updateSequenceStart(value);
			else updateSequenceEnd(value);
		}
		input.value = String(draft[campo]);
		rangoEnEdicion = false;
	}

	function removeStructuredReferences(unitIds: string[]) {
		if (unitIds.length === 0) return;
		const removed = new Set(unitIds);
		draft.elecciones = draft.elecciones.filter(
			(choice: MetricChoiceDraft) =>
				!choice.realizacion_id || !removed.has(choice.realizacion_id)
		);
		draft.desviaciones = draft.desviaciones.map((deviation: MetricDeviationDraft) =>
			deviation.realizacion_id && removed.has(deviation.realizacion_id)
				? { ...deviation, realizacion_id: null }
				: deviation
		);
	}

	/**
	 * Cuántas preguntas obligatorias hay y cuántas están contestadas. Sirve para que la
	 * cabecera diga lo que falta antes de que el editor pulse Guardar y se lleve el aviso.
	 */
	const questionProgress = $derived.by(() => {
		let total = 0;
		let answered = 0;
		if (!draft.arquitectura_id) return { total, answered };
		for (const group of sequenceChoiceGroups) {
			if (Number(group.selecciones_min) < 1) continue;
			total += 1;
			if (choiceCount(String(group.grupo_eleccion_id), null) >= Number(group.selecciones_min)) {
				answered += 1;
			}
		}
		/**
		 * **Se cuentan preguntas, no realizaciones.**
		 *
		 * Contaba un pendiente por cada unidad a la que alcanza la pregunta, y con eso una tirada de
		 * cincuenta y dos quintillas decía «0 de 52» para una sola pregunta que se contesta de una
		 * vez. El número asustaba y además describía una manera de trabajar que ya no existe: se
		 * responde arriba, en todas, y lo que se aparta se declara aparte.
		 *
		 * Una pregunta está hecha cuando **no queda ninguna realización suya sin responder**, así que
		 * las excepciones no añaden pendientes: son otra respuesta, no una respuesta menos.
		 */
		for (const group of unitChoiceGroups) {
			if (Number(group.selecciones_min) < 1) continue;
			const destinatarias = unitsForGroup(group);
			if (destinatarias.length === 0) continue;
			total += 1;
			const todasRespondidas = destinatarias.every(
				(unit: MetricUnitDraft) =>
					choiceCount(String(group.grupo_eleccion_id), unit.realizacion_id) >=
					Number(group.selecciones_min)
			);
			if (todasRespondidas) answered += 1;
		}
		return { total, answered };
	});

	/**
	 * Lo que está mal en el rango, que es lo único que se dice mientras se anota.
	 *
	 * Las dos comprobaciones que miran el par de campos de arriba: si el número de versos cabe en la
	 * forma y si la estructura materializada cubre lo declarado. `validateDraft` las incluye —y
	 * unas cuantas más— para decidir si se puede guardar; esto es solo esa mitad.
	 */
	function errorDeRango(): string | null {
		if (!draft.forma_id || !draft.arquitectura_id) return null;
		if (draft.v_fin < draft.v_ini) return 'El verso final no puede ser anterior al inicial.';
		if (rangoEstructuralPendiente || tramoConConflicto) return null;
		if (lengthError) return lengthError;
		if (hasStructuredEditor && structureCoverage.state !== 'complete') {
			const difference = Math.abs(structureCoverage.difference);
			const ocupa = `La estructura ocupa ${structureCoverage.coveredVerses} ${structureCoverage.coveredVerses === 1 ? 'verso' : 'versos'} y el rango declara ${structureCoverage.declaredVerses}`;
			return structureCoverage.state === 'missing'
				? `${ocupa}: ${difference === 1 ? 'falta 1 verso' : `faltan ${difference} versos`} por asignar.`
				: `${ocupa}: ${difference === 1 ? 'sobra 1' : `sobran ${difference}`}.`;
		}
		return null;
	}

	function validateDraft(): string | null {
		if (rangoEstructuralPendiente) {
			return draft.desviaciones.some((tramo) => tramo.dimension === 'estructura' && !tramo.relacion_norma)
				? 'Elige qué quieres registrar en la desviación de estructura.'
				: 'Completa el rango de la desviación de estructura.';
		}
		const descartaUnidades = avisoDeLongitud && !planDeExtension;
		const pendiente = descartaUnidades ? null : structureEditor?.validarDisposicionesPendientes();
		if (pendiente) return pendiente;
		const esquemaInvalido = descartaUnidades ? null : structureEditor?.validarEsquemasEscritos();
		if (esquemaInvalido) return esquemaInvalido;
		if (!draft.forma_id) {
			return 'Selecciona una forma o una salida editorial.';
		}
		if (!draft.arquitectura_id) {
			return 'Selecciona la arquitectura de la forma.';
		}
		if (selectedForm?.slug === 'irregular' && draft.v_fin - draft.v_ini + 1 < 2) {
			return 'Versificación irregular debe abarcar al menos dos versos.';
		}
		if (isIsolatedVerse && draft.v_fin !== draft.v_ini) {
			return 'Verso aislado debe abarcar exactamente un verso.';
		}
		if (draft.v_fin < draft.v_ini) return 'El verso final no puede ser anterior al inicial.';
		// Con una arquitectura intercalada, el pasaje no se divide en unidades iguales y la
		// congruencia deja de valer: gobierna la cobertura del rango. Ver `metric-length.ts`.
		if (lengthError && !avisoDeLongitud) return (tramoConConflicto && avisoDelTramo) || lengthError;
		const unidades = planDeExtension?.unidades ?? (descartaUnidades ? [] : draft.unidades);
		// El mismo recuento que pinta el recuadro de la cobertura, y dicho igual: los dos números con
		// su nombre. Uno solo no basta —«rebasa el rango en 37 versos» no dice cuánto ocupa ni cuánto
		// se declaró— y el editor llega aquí buscando cuál de los dos corregir.
		if (!avisoDeLongitud && hasStructuredEditor && structureCoverage.state !== 'complete') {
			const difference = Math.abs(structureCoverage.difference);
			const ocupa = `La estructura ocupa ${structureCoverage.coveredVerses} ${structureCoverage.coveredVerses === 1 ? 'verso' : 'versos'} y el rango declara ${structureCoverage.declaredVerses}`;
			return structureCoverage.state === 'missing'
				? `${ocupa}: ${difference === 1 ? 'falta 1 verso' : `faltan ${difference} versos`} por asignar.`
				: `${ocupa}: ${difference === 1 ? 'sobra 1' : `sobran ${difference}`}.`;
		}
		for (const unit of unidades) {
			if (unit.v_fin < unit.v_ini || unit.v_ini < draft.v_ini || unit.v_fin > draft.v_fin) {
				return `La unidad ${unit.orden} queda fuera del rango de la secuencia.`;
			}
			if (exceptions.some((range) => range.v_ini <= unit.v_fin && range.v_fin >= unit.v_ini)) {
				return 'Sitúa el tramo excepcional fuera de las unidades completas.';
			}
			const unitLength = normativeMetricLength(unit.v_ini, unit.v_fin, draft.desviaciones);
			// La sección puede ser de una arquitectura intercalada: los dos bloques de la aumentada
			// tienen extensión propia y hay que comprobarla igual que la de cualquier otra.
			const section = [...sectionsForDraft, ...interleavedSections].find(
				(row: MetricCatalogDomainRow) => structuredSectionId(row) === unit.seccion_id
			);
			if (section) {
				const maximum = sectionVerseMaximum(section);
				if (
					unitLength < sectionVerseMinimum(section) ||
					(maximum !== null && unitLength > maximum)
				) {
					return `Revisa el número de versos de «${structuredSectionLabel(section)}».`;
				}
			} else if (
				unit.seccion_id === null &&
				// **Una unidad que declara su propia arquitectura no mide lo que mide la de la
				// secuencia.** La aumentada son doce versos donde la espinela exige diez, y exigirle
				// los diez impedía guardar lo que la norma admite. Sus partes sí se comprueban, cada
				// una contra la suya, en la rama de arriba.
				!unit.arquitectura_id &&
				unitPlanForDraft?.extent
			) {
				const { minimum, maximum } = unitPlanForDraft.extent;
				if (unitLength < minimum || unitLength > maximum) {
					return `La unidad ${unit.orden} debe tener entre ${minimum} y ${maximum} versos.`;
				}
			}
		}
		// Cada sección se cuenta dentro de la realización que la contiene: las raíces dentro
		// de su unidad, las internas dentro de su sección superior.
		if (hasStructuredEditor) {
			for (const parent of unidades) {
				for (const child of partesDeLaRealizacion(
					sectionsForDraft,
					parent,
					interleavedSections
				)) {
					const childTotal = draft.unidades.filter(
						(unit: MetricUnitDraft) =>
							unit.realizacion_padre_id === parent.realizacion_id &&
							unit.seccion_id === structuredSectionId(child)
					).length;
					const childMaximum = sectionMaximum(child);
					if (
						childTotal < sectionMinimum(child) ||
						(childMaximum !== null && childTotal > childMaximum)
					) {
						const contenedor = parent.seccion_id
							? `«${structuredSectionLabel(
									sectionsForDraft.find(
										(row: MetricCatalogDomainRow) =>
											structuredSectionId(row) === parent.seccion_id
									) as MetricCatalogDomainRow
								)}»`
							: `la unidad ${parent.orden}`;
						return `Revisa «${structuredSectionLabel(child)}» en ${contenedor}.`;
					}
				}
			}
		}
		// Las desviaciones no se miraban en ninguna línea, ni su rango ni que cayera dentro de la
		// secuencia. Lo paraba la base, y el editor se comía un error crudo.
		for (const [indice, deviation] of draft.desviaciones.entries()) {
			/**
			 * **Una desviación que no dice nada no es una desviación.**
			 *
			 * Comprobado contra la base: `dimensión` y `relación` bastan para que la fila entre, así
			 * que se podía pulsar «Registrar una desviación», no tocar nada y guardar una fila que no
			 * registra nada. Por eso hay que decir de qué habla y qué le pasa; la descripción añade
			 * contexto y se recomienda, pero no impide guardar.
			 */
			const numero = draft.desviaciones.length > 1 ? ` ${indice + 1}` : '';
			if (!deviation.dimension) {
				return `Di de qué habla la desviación${numero}: metro, rima, estructura, repetición o rasgo.`;
			}
			if (!deviation.relacion_norma) {
				return `Di qué le pasa a ${METRIC_DEVIATION_DIMENSIONS.find(
					(option) => option.value === deviation.dimension
				)?.label.toLocaleLowerCase('es')} en la desviación${numero}.`;
			}
			if (deviation.v_fin < deviation.v_ini) {
				return 'Una desviación no puede terminar antes de donde empieza.';
			}
			if (deviation.v_ini < draft.v_ini || deviation.v_fin > draft.v_fin) {
				return `Las desviaciones deben quedar dentro del rango de la secuencia (${draft.v_ini}–${draft.v_fin}).`;
			}
			if (deviation.tratamiento_extension === 'continuar_patron' && faltanVersosParaElPatron(deviation)) {
				return 'Acota el rango de los versos adicionales para dejar los versos que forman el patrón.';
			}
			if (deviation.arquitectura_del_tramo_id &&
				!arquitecturasDelTramo(deviation).some((a) => a.arquitectura_id === deviation.arquitectura_del_tramo_id)) {
				return `Revisa la forma elegida para el tramo ${deviation.v_ini}–${deviation.v_fin}.`;
			}
			if (deviation.tratamiento_extension === 'otra_forma' && !deviation.arquitectura_del_tramo_id) {
				return `Elige la forma del tramo ${deviation.v_ini}–${deviation.v_fin}.`;
			}
			const rimaDelTramo = leerRimaDelTramo(deviation);
			if (rimaDelTramo.estado === 'error') return rimaDelTramo.mensaje;
			if (rimaDelTramo.estado === 'ok' && !rimaDelTramo.regimen && regimenesDelTramo(deviation).length > 1) {
				return `Elige el tipo de rima del tramo ${deviation.v_ini}–${deviation.v_fin}.`;
			}
		}
		const errorRima = errorDeRimaObservada(draft.desviaciones);
		if (errorRima) return errorRima;
		const errorFragmento = errorDePosicionesDelPatron(draft.desviaciones, longitudDelPatron);
		if (errorFragmento) return errorFragmento;
		const errorAdicionales = errorDeVersosAdicionales(draft.desviaciones, draft.v_ini, draft.v_fin, unidadesDeRima);
		if (errorAdicionales) return errorAdicionales;

		for (const group of sequenceChoiceGroups) {
			const grupoId = String(group.grupo_eleccion_id);
			if (group.dimension === 'rima') {
				const lectura = leerEsquemaEscrito(choiceTextValue(grupoId, null), {
					versos: draft.v_fin - draft.v_ini + 1
				});
				if (lectura.estado === 'error') return String(group.nombre) + ': ' + lectura.mensaje;
			}
			const total = choiceCount(grupoId, null);
			if (total < Number(group.selecciones_min) || total > Number(group.selecciones_max)) {
				return `Revisa la pregunta «${String(group.nombre)}».`;
			}
		}
		const preguntaCopla = unitChoiceGroups.find(
			(group: MetricCatalogDomainRow) => group.slug === 'rima_copla_completa'
		);
		if (preguntaCopla) {
			const preguntasLocales = unitChoiceGroups.filter(
				(group: MetricCatalogDomainRow) =>
					group.slug === 'rima_primera_quintilla' || group.slug === 'rima_segunda_quintilla'
			);
			for (const unidad of unidades.filter((u: MetricUnitDraft) => u.realizacion_padre_id === null)) {
				const texto = choiceTextValue(String(preguntaCopla.grupo_eleccion_id), unidad.realizacion_id);
				const partes = draft.unidades.filter((u: MetricUnitDraft) => u.realizacion_padre_id === unidad.realizacion_id);
				const locales = preguntasLocales.map((group: MetricCatalogDomainRow) => partes.reduce(
					(total: number, parte: MetricUnitDraft) => parte.seccion_id === group.seccion_id
						? total + choiceCount(String(group.grupo_eleccion_id), parte.realizacion_id) : total,
					0
				));
				if (!texto && locales.length === 2 && locales.every((n: number) => n === 1)) continue;
				if (!texto || locales.some((n: number) => n !== 0))
					return 'La copla debe tener un esquema completo o una respuesta para cada quintilla.';
				const notacion = texto.toLowerCase().replace(/\s/gu, '');
				if (!/^[a-z-]{5}\|[a-z-]{5}$/u.test(notacion))
					return 'Escribe cinco posiciones en cada quintilla, separadas por una barra.';
				const [primera, segunda] = notacion.split('|');
				if (Array.from(primera).some(letra => letra !== '-' && segunda.includes(letra)))
					return 'El catálogo vigente exige rimas independientes en las dos quintillas.';
			}
		}
		for (const group of unitChoiceGroups) {
			// Una pregunta sin sección se refiere a la unidad entera, no a una parte suya.
			const applicableUnits = unidades.filter(
				(unit: MetricUnitDraft) =>
					preguntaAplicaEnUnidad(group, unit.realizacion_id) &&
					(group.seccion_id
						? String(group.seccion_id) === unit.seccion_id
						: unit.realizacion_padre_id === null)
			);
			for (const unit of applicableUnits) {
				if (group.dimension === 'metro' && disposicionesQuebrados.length > 1) {
					const ids = draft.elecciones.filter((e) => e.realizacion_id === unit.realizacion_id && e.grupo_eleccion_id === String(group.grupo_eleccion_id)).map((e) => e.opcion_eleccion_id);
					const posiciones = choiceOptionsForDraft
						.filter((o: MetricCatalogDomainRow) => ids.includes(String(o.opcion_eleccion_id)))
						.map((o: MetricCatalogDomainRow) => Number(o.posicion_unidad));
					const pauta = disposicionCompatible(disposicionesQuebrados, posiciones);
					if (!pauta || pauta.posiciones.length !== posiciones.length || new Set(posiciones).size !== posiciones.length) {
						return `Revisa la disposición de los quebrados en la unidad ${unit.orden}: debe estar completa.`;
					}
				}
				const total = choiceCount(
					String(group.grupo_eleccion_id),
					unit.realizacion_id
				);
				if (total < Number(group.selecciones_min) || total > Number(group.selecciones_max)) {
					const unanswered = applicableUnits.every(
						(candidate: MetricUnitDraft) =>
							choiceCount(
								String(group.grupo_eleccion_id),
								candidate.realizacion_id
							) === 0
					);
					if (group.permite_aplicar_global && unanswered) {
						return applicableUnits.length > 1
							? `Responde «${String(group.nombre)}» y aplícala a todas las unidades.`
							: `Revisa la pregunta «${String(group.nombre)}».`;
					}
					return `Revisa la pregunta «${String(group.nombre)}».`;
				}
			}
		}
		// Dos rasgos de la secuencia no pueden decir lo contrario: sin rima y con pareados.
		const incoherencia = errorDeCoherenciaDeRasgos(
			descartaUnidades ? draft.elecciones.filter((choice) => !choice.realizacion_id) : draft.elecciones,
			props.catalog.domain.choiceOptions,
			props.catalog.domain.traitValues,
			props.catalog.domain.traits
		);
		if (incoherencia) return incoherencia;
		return null;
	}

	// La cabecera del contenedor necesita el borrador vivo, el resumen, el progreso y el
	// motivo por el que todavía no se puede guardar.
	$effect(() => {
		props.onStateChange?.({
			draft: {
				...draft,
				final_acentual_predominante: finalAcentualVigente,
				desviaciones: draft.desviaciones.map((tramo) => {
					const comun = rimaComunPorFragmento.get(tramo);
					return comun && !tramo.notacion_rima_del_tramo?.trim()
						? { ...tramo, notacion_rima_del_tramo: comun, rima_del_tramo_heredada: true }
						: tramo;
				})
			},
			rangoEnEdicion: rangoEnEdicion || rangoDeDesviacionEnEdicion !== null,
			summary,
			answered: questionProgress.answered,
			total: questionProgress.total,
			error: validateDraft(),
			errorDeRango: avisoDeLongitud ? null : errorDeRango(),
			avisoDeLongitud
		});
	});

	/** Lleva la vista a un bloque del cuerpo desde el raíl. */
	function goTo(anchor: string) {
		if (anchor === 'desviaciones') desviacionesAbiertas = true;
		document
			.getElementById(anchor)
			?.scrollIntoView({ behavior: 'smooth', block: 'start' });
	}

	/**
	 * El mapa de la secuencia: los destinos que hay en el cuerpo, con lo que falta en cada uno.
	 *
	 * **Informa, no limita.** Ninguna de estas cosas impide guardar —lo normal es anotar por
	 * tandas— y por eso el estado se dice aquí, en el mapa, y no en el aviso rojo de la cabecera,
	 * que se reserva para lo que de verdad está mal: el rango.
	 *
	 * Los rótulos son los que la pantalla lleva escritos. Antes decía «Datos de esta realización» y
	 * «Estructura», que eran secciones de cuando las preguntas se repartían en dos sitios.
	 */
	const railItems = $derived.by(() => {
		const items: { id: string; label: string; detalle: string; state: 'done' | 'pending' }[] = [];
		const muestraRespuestasPorUnidad = hasStructuredEditor && !repartoFijoPendiente;
		if (muestraRespuestasPorUnidad || hasSequenceChoices) {
			const total = questionProgress.total;
			items.push({
				id: muestraRespuestasPorUnidad ? 'estructura' : 'secuencia',
				label: 'Respuestas',
				detalle: total === 0 ? 'nada que responder' : `${questionProgress.answered} de ${total}`,
				state: total > 0 && questionProgress.answered < total ? 'pending' : 'done'
			});
		}
		// Lo que ya está en pantalla entra en el mapa, aunque se haya añadido a mano.
		if (draft.desviaciones.length > 0) {
			items.push({
				id: 'desviaciones',
				label: 'Desviaciones',
				detalle: String(draft.desviaciones.length),
				state: 'done'
			});
		}
		if (hasStructuredEditor ? structureEditor?.tieneResumenFinal() : filasSinUnidades.length > 0) {
			items.push({ id: 'metrica-resultado', label: 'Qué se va a registrar', detalle: '', state: 'done' });
		}
		return items;
	});
</script>

<div class="grid min-h-0 lg:grid-cols-[15rem_minmax(0,1fr)]">
	<!--
		Raíl: el mapa de la secuencia. Dice dónde estás y qué falta, no pide datos.

		**La banda llega hasta abajo.** Con `h-fit` y `self-start` el fondo gris terminaba donde
		acababa el texto del menú, a un tercio de la altura, y lo que quedaba debajo era una franja
		blanca del ancho de la columna: no se leía como un lateral sino como un recuadro suelto
		arriba a la izquierda. Ahora la columna se estira y lo que se queda quieto al desplazarse es
		el contenido, dentro.
	-->
	<aside
		class="border-b border-[color:var(--border)] bg-[color:var(--muted)] lg:border-b-0 lg:border-r"
	>
		<div class="p-4 lg:sticky lg:top-0">
		<button
			type="button"
			class="form-section-title mb-2 block w-full text-left hover:text-[color:var(--foreground)]"
			onclick={() => {
				if (props.seccionAbierta === false) props.alAlternarSeccion?.();
				goTo('identificacion');
			}}
		>
			Identificación métrica
		</button>
		<!--
			**La forma va por debajo de su título, no por encima.**

			Se pintaba en `text-base` y el rótulo de la sección en el tamaño pequeño de las cabeceras
			del raíl, así que «Quintilla» era lo más grande de la columna y «Identificación métrica»
			parecía su antetítulo. Es al revés: la sección manda y la forma es lo que hay dentro.

			Y lo que hay dentro va **sangrado y con una guía a la izquierda**, para que se vea de un
			vistazo que «Respuestas» y «Qué se va a registrar» pertenecen a esta sección y no son
			hermanas de «Caracterizaciones».
		-->
		<div class="mt-1 border-l border-[color:var(--border)] pl-3">
			{#if identificationForm}
				<p class="text-sm font-medium leading-snug text-[color:var(--foreground)]">
					{identificationForm}
				</p>
				{#if identificationDetails}
					<p class="mt-0.5 text-xs leading-snug text-[color:var(--muted-foreground)]">
						{identificationDetails}
					</p>
				{/if}
			{:else}
				<p class="text-sm text-[color:var(--muted-foreground)]">Sin forma elegida.</p>
			{/if}

			{#if railItems.length > 0}
			<ul class="mt-2 space-y-1">
				{#each railItems as item (item.label)}
					<li>
						<button
							type="button"
							class="flex w-full items-baseline gap-2 py-0.5 text-left text-sm hover:text-[color:var(--foreground)]"
							onclick={() => goTo(item.id)}
						>
							<span
								class={`mt-1 h-1.5 w-1.5 shrink-0 ${
									item.state === 'pending'
										? 'bg-[color:var(--primary)]'
										: 'bg-[color:var(--muted-foreground)]'
								}`}
								aria-hidden="true"
							></span>
							<span class="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-2 text-[color:var(--muted-foreground)]">
								<span>{item.label}</span>
								{#if item.detalle}
									<span class="text-xs tabular-nums">{item.detalle}</span>
								{/if}
							</span>
						</button>
					</li>
				{/each}
			</ul>
			{/if}
		</div>

		<!-- El resto de la secuencia: cada bloque es un destino con su propio título, al
		     mismo nivel que la métrica, porque son partes distintas del mismo formulario. -->
		{#each props.extraRailItems ?? [] as extra (extra.id)}
			<button
				type="button"
				class="mb-0 mt-5 flex w-full items-baseline gap-2 text-left hover:text-[color:var(--foreground)]"
				onclick={() => {
					extra.alAbrir?.();
					goTo(extra.id);
				}}
			>
				{#if extra.detalle}
					<span
						class={`mt-1 h-1.5 w-1.5 shrink-0 ${
							extra.pendiente
								? 'bg-[color:var(--primary)]'
								: 'bg-[color:var(--muted-foreground)]'
						}`}
						aria-hidden="true"
					></span>
				{/if}
				<span class="form-section-title mb-0 min-w-0 flex-1">{extra.label}</span>
				{#if extra.detalle}
					<span class="shrink-0 text-xs tabular-nums text-[color:var(--muted-foreground)]">
						{extra.detalle}
					</span>
				{/if}
			</button>
		{/each}

			{@render props.railExtra?.()}
		</div>
	</aside>

	<!-- Cuerpo: una cosa cada vez. Lo métrico va junto, bajo un solo título. -->
	<div class="min-w-0 space-y-4 bg-[color:var(--gray-50)] p-5">
		<!-- El bloque métrico es un panel principal, al mismo nivel que caracterizaciones,
		     sinopsis y comentarios. Sus títulos internos son subsecciones, no paneles hermanos. -->
		<!--
			**La métrica es una sección plegable, como las demás.** Su cabecera se llamaba «Versos y
			forma» y llevaba un «Plegar identificación» que solo recogía el primer bloque de campos;
			ahora lleva el nombre con el que la llama el raíl y pliega **la sección entera**, que es
			lo que hace falta cuando se está trabajando en la sinopsis o en los comentarios.
		-->
		<section id="identificacion" class="border border-[color:var(--border)] bg-white">
			<div
				class={`flex flex-wrap items-center justify-between gap-2 bg-[color:var(--muted)] px-4 py-2.5 ${
					seccionMetricaAbierta ? 'border-b border-[color:var(--border)]' : ''
				}`}
			>
				<h3 class="form-panel-title">Identificación métrica</h3>
				<div class="flex items-baseline gap-3">
					{#if !seccionMetricaAbierta && identificationForm}
						<span class="text-xs text-[color:var(--muted-foreground)]">{identificationForm}</span>
					{/if}
					{#if props.alAlternarSeccion}
						<!--
							**Un icono, no un verbo.** «Colapsar» y «Desplegar» son dos palabras largas que
							cambian de una a otra y hay que leer para saber en qué estado está la sección; la
							flecha lo dice apuntando, y no cambia de tamaño al pulsarla.
						-->
						<button
							type="button"
							class="p-1 text-[color:var(--muted-foreground)] hover:text-[color:var(--foreground)]"
							aria-expanded={seccionMetricaAbierta}
							aria-label={seccionMetricaAbierta
								? 'Colapsar identificación métrica'
								: 'Desplegar identificación métrica'}
							title={seccionMetricaAbierta ? 'Colapsar' : 'Desplegar'}
							onclick={() => props.alAlternarSeccion?.()}
						>
							<MetricDisclosureIcon abierto={seccionMetricaAbierta} />
						</button>
					{/if}
				</div>
			</div>
			{#if seccionMetricaAbierta}
			<div class="space-y-6 p-4">
			{#if identificationOpen}
				<div class="space-y-3">
				<div class="grid gap-3 sm:grid-cols-2">
					<label class="form-field">
						<span class="form-label">Verso inicial</span>
						<input
							type="number"
							min="1"
							class="h-10 w-full border border-[color:var(--border)] px-3"
							value={draft.v_ini}
							oninput={(event) => rangoEnEdicion = event.currentTarget.valueAsNumber !== draft.v_ini}
							onchange={(event) => confirmarExtremo(event.currentTarget, 'v_ini')}
							onblur={(event) => confirmarExtremo(event.currentTarget, 'v_ini')}
						/>
					</label>
					<label class="form-field">
						<span class="form-label">Verso final</span>
						<input
							type="number"
							min={draft.v_ini}
							class="h-10 w-full border border-[color:var(--border)] px-3 disabled:bg-[color:var(--muted)]"
							value={draft.v_fin}
							oninput={(event) => rangoEnEdicion = event.currentTarget.valueAsNumber !== draft.v_fin}
							onchange={(event) => confirmarExtremo(event.currentTarget, 'v_fin')}
							onblur={(event) => confirmarExtremo(event.currentTarget, 'v_fin')}
							disabled={isIsolatedVerse}
						/>
					</label>
				</div>

				<div class="mt-3 space-y-3">
					<!--
						**Un solo aviso del rango, y en la cabecera.**

						Había dos y llegaron a ser tres. Uno aquí, de la regla de longitud; otro
						trescientos píxeles más abajo bajo el rótulo «Estructura», el de la cobertura,
						con distinta redacción y aconsejando «ajusta las unidades», que en una quintilla
						de doce versos no sirve —doce no es múltiplo de cinco y no hay unidades que
						ajustar—; y el tercero, el que de verdad impide guardar, que **no se veía** hasta
						pulsar el botón.

						Son dos comprobaciones distintas —si el número de versos cabe en la forma, y si
						la estructura materializada cubre lo declarado— pero para quien anota es una sola
						pregunta: ¿por qué no puedo guardar esto? Se contesta una vez, **en la cabecera
						del modal**, que es lo único que no se va de la pantalla al desplazarse y está
						pegado a Guardar. Aquí abajo no se repite.
					-->
					<div class="grid gap-3 lg:grid-cols-2">
						<label class="form-field">
							<span class="form-label">Forma métrica *</span>
							<select
								class="h-10 w-full border border-[color:var(--border)] bg-white px-3 text-sm"
								value={draft.forma_id}
								onchange={(event) => changeForm(event.currentTarget.value)}
							>
								<option value="">Seleccionar</option>
								<optgroup label="Formas métricas">
									{#each metricForms as form (form.forma_id)}
										<option value={form.forma_id}>
											{metricFormLabel(form)}
										</option>
									{/each}
								</optgroup>
								<optgroup label="Solo si no encaja en una forma">
									{#each editorialOutputs as form (form.forma_id)}
										<option value={form.forma_id}>{form.nombre}</option>
									{/each}
								</optgroup>
							</select>
						</label>
						<!-- Sin forma elegida no hay arquitectura que preguntar: el campo no se
						     enseña apagado, sencillamente no existe todavía. -->
						{#if draft.forma_id && configurationsForDraft.length === 1 && selectedConfiguration}
							<div class="form-field">
								<span class="form-label">Arquitectura</span>
								<p class="text-sm leading-10">
									{selectedConfiguration.nombre}
									<span class="text-[color:var(--muted-foreground)]">— única de esta forma</span>
								</p>
							</div>
						{:else if draft.forma_id}
							<!--
								**Siempre desplegable.**

								Había dos controles para lo mismo: fichas cuando las arquitecturas eran tres o
								menos y ninguna pasaba de veintiocho caracteres, y desplegable en los demás
								casos. La quintilla caía justo en la frontera —«Octosilábica consonante» mide
								veintitrés— y sus tres fichas no cabían en la fila, así que la tercera bajaba
								sola; la sextilla, con seis, salía desplegable. La misma pregunta cambiaba de
								forma al cambiar de forma métrica.

								Las fichas se ganan el sitio con dos opciones de una palabra, y estos nombres
								no lo son: «Estribillo tras la primera copla», «Sin rima, con pareado final».
								Y el desplegable lleva además la descripción de cada arquitectura, que las
								fichas no tenían dónde poner.
							-->
							<div class="form-field">
								<span class="form-label">Arquitectura *</span>
								<select
									class="h-10 w-full border border-[color:var(--border)] bg-white px-3 text-sm"
									value={draft.arquitectura_id}
									onchange={(event) => resetForConfiguration(event.currentTarget.value)}
								>
									<option value="">Seleccionar arquitectura</option>
									{#each configurationsForDraft as configuration (configuration.arquitectura_id)}
										<!--
											La descripción es lo único que dice en qué se diferencian dos
											arquitecturas de la misma forma, y no se veía en ninguna parte. Aquí va
											sin ocupar sitio; **dónde debe leerse de verdad se decide con la norma
											entera** —F61—.
										-->
										<option
											value={configuration.arquitectura_id}
											title={stripMarkdown(String(configuration.descripcion ?? ''))}
										>
											{configuration.nombre}
										</option>
									{/each}
								</select>
							</div>
						{:else if selectedForm}
							<div class="bg-amber-50 p-3 text-sm leading-6 text-amber-950">
								<p class="font-medium">Salida editorial, no forma métrica</p>
							</div>
						{/if}
					</div>
				</div>
				</div>
			{:else}
				<!-- Resuelta, la identificación pesa una línea: el sitio es para las preguntas. -->
				<div
					class="flex flex-wrap items-baseline justify-between gap-3 bg-[color:var(--gray-50)] px-3 py-2.5 text-sm"
				>
					<span>{identificationSummary}</span>
					<button type="button" class="link-action" onclick={() => (identificationForced = true)}>
						Cambiar versos o forma
					</button>
				</div>
			{/if}
			{#if avisoDeExtensionEnEdicion}
				<p class="mt-3 border-l-2 border-amber-500 bg-amber-50 px-3 py-2 text-sm leading-6 text-amber-950" role="status">{avisoDeExtensionEnEdicion}</p>
			{/if}
			{#if selectedConfiguration && selectedForm}
				<div class="mt-3">
					<MetricNormSummary facts={normFacts} catalogHref={`/recursos/catalogo-metrico/${selectedForm.slug}`} />
				</div>
			{/if}

		{#if draft.arquitectura_id}
			<!--
				**Los rasgos son respuestas, y van con las demás.**

				Vivían en su propia sección, «Datos de esta realización», encima del recuadro de la
				norma, mientras las preguntas de cada unidad quedaban debajo. Lo que las separaba era
				si la respuesta cuelga de la secuencia o de una realización, que es fontanería: para
				quien anota las dos son lo mismo, lo que hay que contestar de este pasaje. Y dejaba
				dos pies de licencias, uno en cada sitio, esperando a una forma que tuviera de los dos.

				Donde hay estructura, estos campos entran en la zona de respuestas, delante de los de
				unidad. Donde no la hay —el romance, el endecasílabo suelto—, son la zona entera.
			-->
			{#if hasSequenceChoices && (!hasStructuredEditor || repartoFijoPendiente)}
				<section id="secuencia" class="space-y-4 pt-4">
					<h4 class="form-subsection-title mb-0">Respuestas</h4>
					{@render camposDeLaSecuencia()}
					{@render licenciasActivasDeLaSecuencia()}
					{#if cuantasLicenciasDeSecuencia > 0}
						<div class="flex flex-wrap items-center gap-2">
							<span class="text-xs text-[color:var(--muted-foreground)]">
								{cuantasLicenciasDeSecuencia === 1
									? 'Esta forma admite además, si lo hay:'
									: 'Esta forma admite además, si los hay:'}
							</span>
							{@render licenciasDeLaSecuencia()}
						</div>
					{/if}
				</section>
			{/if}

			{#if addedVerseCount > 0 && reparticionDelPasaje && !avisoDeExtensionEnEdicion}
				<p class="text-sm text-[color:var(--muted-foreground)]" role="status">
					El pasaje cuenta {draft.v_fin - draft.v_ini + 1} versos. El patrón se comprueba con
					{normativeMetricLength(draft.v_ini, draft.v_fin, desviacionesConRango)}.
				</p>
			{/if}

			<!--
				**Las series también dicen cuánto cabe.** No tienen recuadro de cobertura porque no
				materializan unidades, y se quedaban sin decir nada de su extensión salvo cuando el
				rango no cuadraba y saltaba el error. Aquí se dice en positivo.
			-->
			{#if !hasStructuredEditor && reparticionDelPasaje && nombreDeLaReparticion}
				<section class="border-t border-[color:var(--border)] pt-5">
					<div
						class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border border-[color:var(--border)] bg-[color:var(--gray-50)] px-3 py-2.5 text-sm"
					>
						<p class="font-medium">
							{nombreDeLaReparticion.plural.charAt(0).toUpperCase() +
								nombreDeLaReparticion.plural.slice(1)} del pasaje
						</p>
						<p class="text-xs tabular-nums text-[color:var(--muted-foreground)]">
							{reparticionDelPasaje.veces}
							{reparticionDelPasaje.veces === 1
								? nombreDeLaReparticion.singular
								: nombreDeLaReparticion.plural} de {reparticionDelPasaje.modulo}
							{reparticionDelPasaje.modulo === 1 ? 'verso' : 'versos'}{reparticionDelPasaje.sobrantes >
							0
								? nombreDeLosSobrantes
									? ` — y el ${nombreDeLosSobrantes.toLocaleLowerCase('es')}`
									: ` — y ${reparticionDelPasaje.sobrantes} ${reparticionDelPasaje.sobrantes === 1 ? 'verso más' : 'versos más'}`
								: ''}
						</p>
					</div>
				</section>
			{/if}

			{#if hasStructuredEditor}
				<!--
					**Sin rótulo.** «Estructura» encabezaba una sección cuyo único contenido propio era la
					cobertura del rango, que ya no vive aquí. Lo que queda debajo son las respuestas y la
					lectura de lo que va a guardarse, y las dos se nombran solas.
				-->
				<section id="estructura" class="space-y-4 pt-4">

					{#key `${draft.anotacion_id ?? 'nueva'}-${draft.arquitectura_id}`}
						<MetricStructureEditor
							bind:this={structureEditor}
							sequenceStart={draft.v_ini}
							sections={sectionsForDraft}
							{rhymeRegimes}
							varieties={varietiesForDraft}
							unitPlan={unitPlanForDraft}
							groups={unitChoiceGroups}
							{preguntaAplicaEnUnidad}
							options={choiceOptionsForDraft}
							schemes={props.catalog.domain.rhymePatterns}
							rejilla={normGrid}
							{rimaObservada}
							{medidasObservadas}
							{resumenConAdicionales}
							desviaciones={bloqueDeDesviaciones}
							fragmentos={fragmentosDelPatron}
							{resumenFragmento}
							units={draft.unidades}
							choices={draft.elecciones}
							unitLabel={selectedForm?.nombre}
							globalQuestions={hasCompositionMeasure ? compositionMeasure : undefined}
							{interleavedArchitectures}
							{interleavedSections}
							onUnitArchitectureChange={setUnitArchitecture}
							onUnitsChange={(units) => {
								if (outsideCompleteUnits.length) normalizeDraftUnits(units);
								else draft.unidades = units;
							}}
							onChoicesChange={(choices) => (draft.elecciones = choices)}
							onUnitsRemoved={removeStructuredReferences}
							preguntasDeSecuencia={preguntasDeSecuencia.length > 0 ? camposDeLaSecuencia : undefined}
							rasgosActivosDeSecuencia={licenciasActivasDeSecuencia.length +
								condicionadasDeSecuencia.length >
							0
								? licenciasActivasDeLaSecuencia
								: undefined}
							licenciasDeSecuencia={cuantasLicenciasDeSecuencia > 0 ? licenciasDeLaSecuencia : undefined}
							{cuantasLicenciasDeSecuencia}
							{repartoFijoPendiente}
							ocultarResumen={requiereConfirmacion || repartoFijoPendiente}
							versosConTramoSinDelimitar={rangoEstructuralPendiente ? draft.v_fin - draft.v_ini + 1 : undefined}
							rangoSinCuadrar={lengthError !== null || structureCoverage.state !== 'complete'}
						/>
					{/key}
				</section>
			{/if}

			{#if admiteFinalPredominante && (!draft.arquitectura_id || (!hasSequenceChoices && !hasStructuredEditor))}
				<div class="mt-4 flex flex-wrap gap-2">{@render selectorFinalAcentual()}</div>
			{/if}

			{#if !hasStructuredEditor}
				{@render bloqueDeDesviaciones()}
				{#if filasSinUnidades.length > 0}
					<section id="metrica-resultado" aria-labelledby="metrica-resultado-titulo" class="border border-[color:var(--border)]">
						<h3 id="metrica-resultado-titulo" class="form-grid-title border-b border-[color:var(--border)] bg-[color:var(--muted)] px-3 py-2">Qué se va a registrar</h3>
						{#if resumenConAdicionales}
							<p class="px-3 pt-2.5 text-sm tabular-nums">{resumenConAdicionales}</p>
						{/if}
						<ol class="space-y-1 px-3 py-2.5" aria-label="Tramos en orden de verso">
							{#each filasSinUnidades as fila}
								{#if fila.tipo === 'fragmento'}
									{@render resumenFragmento(fila.tramo)}
								{:else if fila.tipo === 'metro'}
									<li class="text-sm">{@render medidaEnElResumen(fila.tramo)}</li>
								{:else}
									<li class="text-sm">
										{@render rangoEnElResumen(fila.tramo)}
										<span class="text-[color:var(--muted-foreground)]">· Rima observada</span>
										<span class="font-mono text-xs">{fila.tramo.notacion}</span>
									</li>
								{/if}
							{/each}
						</ol>
					</section>
				{/if}
			{/if}

			<!-- Aquí no hay observación libre, tampoco en un tramo sin forma: lo que el editor
			     quiera anotar sobre esta secuencia va a los comentarios internos, que ya se anclan
			     a ella, se tipifican y pueden hacerse públicos. Duplicarlo aquí partiría el mismo
			     trabajo en dos. -->
		{/if}
			</div>
			{/if}
		</section>

		<!-- El resto de la secuencia: no es métrico, pero el editor lo rellena en la misma
		     pasada, así que se ve en el mismo flujo y no en una columna aparte. **Fuera de la
		     sección métrica**, para que plegarla no se lo lleve por delante. -->
		{@render props.bodyExtra?.()}
	</div>
</div>

{#snippet rangoEnElResumen(tramo: { v_ini: number; v_fin: number })}
	<span class="tabular-nums">{tramo.v_ini === tramo.v_fin ? `v. ${tramo.v_ini}` : `vv. ${tramo.v_ini}–${tramo.v_fin}`}</span>
{/snippet}

{#snippet medidaEnElResumen(tramo: TramoDeMedidaObservada)}
	{@render rangoEnElResumen(tramo)}
	<span class="tabular-nums text-[color:var(--muted-foreground)]">· {tramo.silabas} {tramo.silabas === 1 ? 'sílaba' : 'sílabas'}</span>
{/snippet}

{#snippet resumenFragmento(fragmento: MetricDeviationDraft)}
	{@const arquitectura = props.catalog.configurations.find((a: MetricCatalogConfiguration) => a.arquitectura_id === fragmento.arquitectura_del_tramo_id)}
	{@const forma = props.catalog.forms.find((f: MetricCatalogForm) => f.forma_id === arquitectura?.forma_id)}
	{@const esquema = esquemasDelTramo(fragmento).find((r) => r.esquema_rima_id === fragmento.esquema_rima_del_tramo_id)}
	{@const adicionales = continuaElPatron(fragmento)}
	{@const esFragmento = fragmento.tratamiento_extension === 'fragmento_patron'}
	{@const versos = fragmento.v_fin - fragmento.v_ini + 1}
	{@const lectura = adicionales ? null : lecturaDelFragmento(fragmento)}
	{@const rimaAplicada = esFragmento ? null : rimaAplicadaAlTramo(rimaObservada, fragmento)}
	{@const rimaEscrita = separarRegimen(fragmento.notacion_rima_del_tramo ?? '')}
	{@const notacion = esFragmento ? lectura?.notacion : rimaAplicada
		? componerEsquemaEscrito(rimaAplicada, rimaEscrita.regimen)
		: esquema?.notacion ?? fragmento.notacion_rima_del_tramo ?? lectura?.notacion}
	<li class="border-l-2 border-[color:var(--border)] pl-2 text-sm leading-relaxed">
		<div class="flex flex-wrap items-baseline gap-x-3">
			<span>
				{forma?.nombre ?? (adicionales
					? (versos === 1 ? 'Verso adicional' : 'Versos adicionales')
					: 'Tramo')}
				<span class="tabular-nums text-[color:var(--muted-foreground)]">
					{versos === 1 ? `v. ${fragmento.v_ini}` : `vv. ${fragmento.v_ini}–${fragmento.v_fin}`}
				</span>
			</span>
			{#if arquitectura}
				<span class="text-xs text-[color:var(--muted-foreground)]">{arquitectura.nombre}</span>
			{/if}
			{#if adicionales && fragmento.versos_adicionales?.length}
				<span class="font-mono text-xs">{fragmento.versos_adicionales.map((dato) =>
					leerMedidaYRima(dato.silabas ?? null, rimaObservada.posicion(dato.verso).signo)).join(' ')}</span>
			{:else if notacion}
				<span class="font-mono text-xs">{String(notacion)}</span>
			{/if}
			{#if admitePosicionesDelPatron(fragmento) && !lectura?.rimaCompleta}
				<button type="button" class="link-action text-xs" onclick={() => irARimaDelFragmento(fragmento)}>
					Precisar rima
				</button>
			{/if}
		</div>
		{#if adicionales}
			{@const restantes = versosQueFormanElPatron(fragmento)}
			{#if restantes}<p class="form-help">Para el patrón se usan los vv. {restantes}.</p>{/if}
		{/if}
		{#if !esFragmento}
			{#each medidasObservadas as tramo}
				{@const v_ini = Math.max(tramo.v_ini, fragmento.v_ini)}
				{@const v_fin = Math.min(tramo.v_fin, fragmento.v_fin)}
				{#if v_ini <= v_fin}
					<p class="text-xs">{@render medidaEnElResumen({ ...tramo, v_ini, v_fin })}</p>
				{/if}
			{/each}
		{/if}
	</li>
{/snippet}

{#snippet bloqueDeDesviaciones()}
	{#if draft.desviaciones.length > 0}
		<MetricPanelSection
			id="desviaciones"
			titulo="Desviaciones"
			abierta={desviacionesAbiertas}
			alAlternar={() => (desviacionesAbiertas = !desviacionesAbiertas)}
			resumen={`${draft.desviaciones.length}`}
			sinContenedor={true}
		>
			<p class="form-help flex items-center gap-1">
				Solo lo que no encaja en ninguna de las respuestas anteriores.
				<FieldHelpTooltip
					text="Que no haya ninguna desviación significa que la realización cumple la norma, no que falte revisarla."
					label="Ayuda sobre las desviaciones"
				/>
			</p>
			{#each draft.desviaciones as deviation, deviationIndex (deviation)}
				{@const relaciones = metricDeviationRelations(deviation.dimension, deviation.relacion_norma)}
				{@const esRima = deviation.dimension === 'rima'}
				{@const esEstructura = deviation.dimension === 'estructura'}
				{@const opcionEstructural = esEstructura ? opcionDeEstructura(deviation) : null}
				{@const casoEstructural = opcionesDeEstructura.find((opcion) => opcion.value === opcionEstructural)}
				{@const rangoPendiente = esEstructura ? rangosPendientes.get(deviation) : undefined}
				{@const editandoRango = rangoDeDesviacionEnEdicion?.desviacion === deviation}
				{@const rangoPorDelimitar = Boolean(rangoPendiente) || editandoRango}
				{@const rimaComun = rimaComunPorFragmento.get(deviation)}
				{@const varias = draft.desviaciones.length > 1}
				{@const abierta = tarjetasDeDesviacionAbiertas.get(deviation) ?? !varias}
				{@const dimension = METRIC_DEVIATION_DIMENSIONS.find((opcion) => opcion.value === deviation.dimension)?.label}
				{@const relacion = relaciones.find((opcion) => opcion.value === deviation.relacion_norma)?.label}
				{@const titulo = casoEstructural?.label ?? (esEstructura || deviation.dimension === 'metro' ? relacion : null) ?? dimension ?? 'Desviación nueva'}
				{@const rango = deviation.v_ini === deviation.v_fin ? `v. ${deviation.v_ini}` : `vv. ${deviation.v_ini}–${deviation.v_fin}`}
				<div id={`desviacion-${deviationIndex}`} class="border-t border-[color:var(--border)] pt-2">
					<div class="flex items-center justify-between gap-3">
						<button
							type="button"
							class="flex min-w-0 flex-1 items-baseline gap-1.5 py-1 text-left text-sm"
							aria-expanded={abierta}
							aria-controls={`desviacion-${deviationIndex}-cuerpo`}
							onclick={() => tarjetasDeDesviacionAbiertas.set(deviation, !abierta)}
						>
							<MetricDisclosureIcon abierto={abierta} class="self-center text-[color:var(--muted-foreground)]" />
							<span>
								<span class="font-medium">{varias ? `${deviationIndex + 1}. ` : ''}{titulo}</span>
								{#if dimension}
									<span class="text-[color:var(--muted-foreground)]"> · {rangoPorDelimitar ? 'Rango por delimitar' : rango}</span>
								{/if}
								{#if !abierta && tramoConConflicto === deviation}
									<span class="text-[color:var(--warning)]"> · Revisa el rango</span>
								{/if}
							</span>
						</button>
						{#if abierta}
							<button
								type="button"
								class="link-action link-action--danger shrink-0 text-xs"
								onclick={() => {
									rangosPendientes.delete(deviation);
									tarjetasDeDesviacionAbiertas.delete(deviation);
									draft.desviaciones = draft.desviaciones.filter((tramo) => tramo !== deviation);
								}}
							>
								Quitar
							</button>
						{/if}
					</div>
					<div
						id={`desviacion-${deviationIndex}-cuerpo`}
						class={abierta ? `mt-3 grid gap-3 ${esRima ? 'grid-cols-2' : 'sm:grid-cols-2 xl:grid-cols-6'}` : 'hidden'}
					>
					<label class={`form-field ${esRima ? 'col-span-2' : 'xl:col-span-2'}`}>
						<span class="form-label">Dimensión</span>
						<select
							class="h-10 w-full border border-[color:var(--border)] bg-white px-2 text-sm"
							value={deviation.dimension}
							onchange={(event) => {
								const next = event.currentTarget.value as MetricDeviationDimension;
								deviation.dimension = next;
								// Al cambiar de dimensión, la relación se conserva si sigue
								// aplicando y se vacía si no: elegirla por el editor es lo que
								// hacía que la desviación afirmara algo que nadie ha dicho. Y el
								// valor observado se va, porque pertenecía a la otra dimensión.
								deviation.relacion_norma = defaultRelationFor(
									next,
									deviation.relacion_norma
								);
								setObserved(deviation, '');
								deviation.notacion_rima_observada = null;
								elegirTratamiento(deviation, null);
							}}
						>
							<option value="">De qué…</option>
							{#each METRIC_DEVIATION_DIMENSIONS.filter((option) => option.value !== 'repeticion' || deviation.dimension === 'repeticion') as option (option.value)}
								<option value={option.value}>{option.label}</option>
							{/each}
						</select>
					</label>
					{#if esEstructura}
						<label class="form-field xl:col-span-4">
							<span class="form-label">¿Qué quieres registrar?</span>
							<select class="h-10 w-full border border-[color:var(--border)] bg-white px-2 text-sm"
								value={opcionEstructural}
								onchange={(event) => elegirOpcionDeEstructura(deviation, event.currentTarget.value)}>
								<option value="">Elige qué registrar</option>
								{#each opcionesDeEstructura as opcion (opcion.value)}
									<option value={opcion.value}>{opcion.label}</option>
								{/each}
								{#if opcionEstructural === 'menor_que_norma' || opcionEstructural === 'mayor_que_norma' || opcionEstructural === 'otra'}
									<option value={opcionEstructural} disabled={opcionEstructural === 'otra'}>{relaciones.find((opcion) => opcion.value === opcionEstructural)?.label}</option>
								{/if}
							</select>
						</label>
						{#if !opcionEstructural}
							<p class="form-help col-span-full">Si tu caso no encaja en estas opciones, escribe al equipo e indica la obra y los versos.</p>
						{/if}
					{:else if !esRima}
						<label class="form-field xl:col-span-2">
							<span class="form-label">Relación con la norma</span>
							<select
								class="h-10 w-full border border-[color:var(--border)] bg-white px-2 text-sm"
								value={deviation.relacion_norma}
								onchange={(event) => {
									deviation.relacion_norma = event.currentTarget
										.value as MetricDeviationDraft['relacion_norma'];
									// «Falta» no admite valor observado: no había nada que observar.
									if (deviation.relacion_norma === 'falta') setObserved(deviation, '');
									if (!esExtensionExcepcional(deviation)) {
										elegirTratamiento(deviation, null);
									}
								}}
							>
								<option value="">
									{deviation.dimension ? 'Qué le pasa…' : 'Elige antes la dimensión'}
								</option>
								{#each relaciones as option (option.value)}
									<option value={option.value}>{option.label}</option>
								{/each}
							</select>
						</label>
					{/if}
					<!-- Lo observado: la precisión que hace analizable la desviación. Con
					     «Falta» no hay nada que observar, y la base lo exige vacío. -->
					{#if deviation.relacion_norma !== 'falta' && !esRima &&
						(!esExtensionExcepcional(deviation) || deviation.seccion_observada_id)}
						{@const opciones = observedOptions(deviation.dimension).filter((option) =>
							option.id === observedValue(deviation) || !esFinalAcentual(option.id)
						)}
						{#if opciones.length > 0}
							<label class="form-field sm:col-span-2 xl:col-span-3">
								<span class="form-label">
									{deviation.dimension === 'metro' ? 'Metro observado' : 'Observado'}
								</span>
								<select
									class="h-10 w-full border border-[color:var(--border)] bg-white px-2 text-sm"
									value={observedValue(deviation)}
									onchange={(event) => setObserved(deviation, event.currentTarget.value)}
								>
									<option value="">Sin precisar</option>
									<!--
										**Agrupados por su rasgo.** Los treinta y cuatro valores salían
										mezclados y en una sola lista: «a», «a-a», «Agudo»… Nadie puede saber
										que «a-e» es una vocal de asonancia y «Agudo» un final acentual.
									-->
									{#if opciones.some((option) => option.grupo)}
										{#each [...new Set(opciones.map((option) => option.grupo ?? '—'))] as grupo (grupo)}
											<optgroup label={grupo}>
												{#each opciones.filter((option) => (option.grupo ?? '—') === grupo) as option (option.id)}
													<option value={option.id}>{option.label}</option>
												{/each}
											</optgroup>
										{/each}
									{:else}
										{#each opciones as option (option.id)}
											<option value={option.id}>{option.label}</option>
										{/each}
									{/if}
								</select>
								{#if observedMetreNote(deviation)}
									<span
										class={`form-help ${
											observedContradiction(deviation)
												? 'text-[color:var(--danger)]'
												: ''
										}`}
									>
										{observedMetreNote(deviation)}
										{#if observedContradiction(deviation)}
											— no concuerda con la relación elegida
										{/if}
									</span>
								{/if}
							</label>
						{/if}
					{/if}
					<!--
						**Lo que le falta se dice aquí, no en la cabecera.**

						El aviso de arriba habla solo del rango, que es lo que está mal; esto es trabajo
						a medias y se dice donde se está haciendo. Callado mientras no se haya elegido
						dimensión: una desviación recién abierta está incompleta por definición y
						decírselo al editor en el mismo instante en que pulsa el botón es regañarle por
						no haber escrito todavía.
					-->
					{#if deviation.dimension && !esEstructura && !deviation.relacion_norma}
						<p class="text-xs text-[color:var(--primary)] sm:col-span-2 xl:col-span-6">
							Falta decir qué le pasa.
						</p>
					{/if}
					<!--
						Acotados al rango de la secuencia: una desviación es de un pasaje suyo. Iban
						sin `min` siquiera, así que admitían cero y negativos, y nadie los miraba al
						guardar: lo paraba la base, con un error crudo en vez de con un aviso.
					-->
					{#snippet extremosDeLaDesviacion()}
						<label class="form-field">
							<span class="form-label">V. inicial</span>
							<input
								type="number"
								name="v_ini"
								min={draft.v_ini}
								max={draft.v_fin}
								class="h-10 w-full border border-[color:var(--border)] px-2"
								value={rangoPendiente ? rangoPendiente.inicio ?? '' : deviation.v_ini}
								onchange={esEstructura ? undefined : (event) => {
									fijarRangoDeDesviacion(deviation, event.currentTarget.valueAsNumber, deviation.v_fin);
									event.currentTarget.value = String(deviation.v_ini);
								}}
							/>
						</label>
						<label class="form-field">
							<span class="form-label">V. final</span>
							<input
								type="number"
								name="v_fin"
								min={esEstructura ? draft.v_ini : deviation.v_ini}
								max={draft.v_fin}
								class="h-10 w-full border border-[color:var(--border)] px-2"
								value={rangoPendiente ? rangoPendiente.fin ?? '' : deviation.v_fin}
								onchange={esEstructura ? undefined : (event) => {
									fijarRangoDeDesviacion(deviation, deviation.v_ini, event.currentTarget.valueAsNumber);
									event.currentTarget.value = String(deviation.v_fin);
								}}
							/>
						</label>
					{/snippet}
					{#if esEstructura && opcionEstructural}
						<fieldset class="col-span-full grid gap-2 sm:grid-cols-2 xl:grid-cols-6"
							oninput={(event) => rangoDeDesviacionEnEdicion = { bloque: event.currentTarget, desviacion: deviation }}
							onfocusout={(event) => {
								if (rangoDeDesviacionEnEdicion?.bloque !== event.currentTarget) return;
								if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) {
									confirmarRangoDeDesviacionEnEdicion();
								}
							}}>
							<legend class="form-label mb-1">{casoEstructural?.rango ?? 'Rango afectado'}</legend>
							{@render extremosDeLaDesviacion()}
							{#if rangoPorDelimitar}
								<p class="form-help col-span-full">
									{#if !editandoRango && rangoPendiente?.inicio !== undefined && rangoPendiente?.fin !== undefined}
										Indica un rango válido dentro de los vv. {draft.v_ini}–{draft.v_fin}, del primero al último.
									{:else}Indica el primer y el último verso del tramo.{/if}
									{#if repartoFijoPendiente && unitChoiceGroups.length > 0} Las preguntas de cada unidad aparecerán cuando se pueda calcular el reparto.{/if}
								</p>
							{:else if tramoConConflicto === deviation && avisoDelTramo}
								<p class="col-span-full border-l-2 border-amber-500 bg-amber-50 px-3 py-2 text-sm text-amber-950" role="status">{avisoDelTramo}</p>
							{/if}
						</fieldset>
					{:else if !esEstructura}
						{@render extremosDeLaDesviacion()}
					{/if}
					{#if deviation.dimension === 'estructura' && deviation.relacion_norma === 'falta'}
						<div class="form-help space-y-1 sm:col-span-2 xl:col-span-6">
							<p>Marca las posiciones de verso vacías. Cada una cuenta en el patrón.</p>
							<p>Si sabes cuántos faltan, reserva primero esas posiciones en la numeración de trabajo. Si se desconoce la extensión, puedes indicarlo en una observación pública.</p>
							<p>Si la edición imprime un verso recuperado de otro testimonio, anótalo como cualquier verso presente.</p>
						</div>
					{/if}
					{#if opcionEstructural === 'extension_excepcional'}
						<label class="col-span-full flex items-center gap-2 text-sm">
							<input type="checkbox" checked={deviation.tratamiento_extension === 'misma_forma'}
								onchange={(event) => elegirTratamiento(deviation, event.currentTarget.checked ? 'misma_forma' : null)} />
							El tramo pertenece a la misma forma
						</label>
					{/if}
					{#if !rangoPorDelimitar && continuaElPatron(deviation)}
						{@const referencia = referenciaAdicional(deviation)}
						<p class="form-help col-span-full">
							{#if faltanVersosParaElPatron(deviation)}Acota el rango de los versos adicionales para dejar los versos que forman el patrón.
							{:else}Los versos adicionales cuentan en la secuencia. El patrón se comprueba con los demás versos.{/if}
						</p>
						{#if props.alMarcarRepeticion}
							<div class="col-span-full">
								<button type="button" class="link-action text-sm" onclick={() => props.alMarcarRepeticion?.(deviation)}>
									Marcar como repetición
								</button>
							</div>
						{/if}
						<details class="group/plegable-metrico col-span-full border-l border-[color:var(--border)] pl-3"
							open={untrack(() => Boolean(deviation.versos_adicionales?.length))}>
							<summary class="flex cursor-pointer list-none items-center gap-1.5 text-sm [&::-webkit-details-marker]:hidden">
								<MetricDisclosureIcon class="text-[color:var(--muted-foreground)] group-open/plegable-metrico:rotate-90" />
								<span>Medida y rima de los versos adicionales</span>
							</summary>
							<div class="mt-2 max-w-xl space-y-3">
								{#each Array.from({ length: deviation.v_fin - deviation.v_ini + 1 }, (_, i) => deviation.v_ini + i) as verso (verso)}
									{@const dato = deviation.versos_adicionales?.find((detalle) => detalle.verso === verso)}
									{@const unidades = unidadesParaRimaAdicional(verso, unidadesDeRima)}
									<div class="flex flex-wrap items-end gap-x-3 gap-y-2" role="group" aria-label={`Verso ${verso}`}>
										<span class="self-center text-sm tabular-nums">v. {verso}</span>
										<label class="form-field w-24">
											<span class="form-label">Sílabas</span>
											<input class="h-9 w-full border border-[color:var(--border)] px-2 text-sm" type="number" min="1" max="99"
												value={dato?.silabas ?? ''} placeholder="—"
												onchange={(event) => {
													const silabas = event.currentTarget.valueAsNumber;
													fijarDetalleAdicional(deviation, verso, { silabas: Number.isInteger(silabas) && silabas >= 1 && silabas <= 99 ? silabas : null });
												}} />
										</label>
										<label class="form-field w-20">
											<span class="form-label">Rima</span>
											<input class="h-9 w-full border border-[color:var(--border)] px-2 text-sm" type="text" maxlength="1"
												value={dato?.rima ?? ''} placeholder="—" aria-describedby={`ayuda-rima-adicional-${deviationIndex}`}
												oninput={(event) => {
													const texto = event.currentTarget.value.replace(/[–—]/gu, '-');
													const rima = /^[A-Za-z-]$/u.test(texto) ? texto : null;
													event.currentTarget.value = rima ?? '';
													fijarDetalleAdicional(deviation, verso, { rima, unidad_rima: dato?.unidad_rima ?? (unidades.length === 1 ? unidades[0].v_ini : null) });
												}} />
										</label>
										{#if dato?.rima && dato.rima !== '-' && (unidades.length > 1 ||
											(dato.unidad_rima != null && !unidades.some((unidad) => unidad.v_ini === dato.unidad_rima)))}
											<label class="form-field">
												<span class="form-label">Rima de la estrofa</span>
												<select class="h-9 border border-[color:var(--border)] bg-white px-2 text-sm" value={dato.unidad_rima ?? ''}
													onchange={(event) => fijarDetalleAdicional(deviation, verso, { unidad_rima: Number(event.currentTarget.value) || null })}>
													<option value="">Elige una estrofa</option>
													{#each unidades as unidad}
														<option value={unidad.v_ini}>Vv. {unidad.v_ini}–{unidad.v_fin}</option>
													{/each}
												</select>
											</label>
										{/if}
										{#if referencia}
											<button type="button" class="link-action my-1 text-xs"
												onclick={() => fijarDetalleAdicional(deviation, verso, {
													silabas: referencia.silabas ?? dato?.silabas ?? null,
													rima: referencia.rima ?? dato?.rima ?? null,
													unidad_rima: referencia.rima == null ? dato?.unidad_rima ?? null : referencia.unidad_rima
												})}>Tomar del v. {referencia.verso}</button>
										{/if}
									</div>
								{/each}
								<p id={`ayuda-rima-adicional-${deviationIndex}`} class="form-help">Usa la letra de la estrofa. Un guion indica verso suelto. Puedes dejar los campos en blanco.</p>
							</div>
						</details>
					{/if}
					{#if !rangoPorDelimitar && esExtensionExcepcional(deviation) && deviation.tratamiento_extension === 'otra_forma'}
						{@const arquitecturas = arquitecturasDelTramo(deviation)}
						{@const arquitectura = props.catalog.configurations.find((a: MetricCatalogConfiguration) => a.arquitectura_id === deviation.arquitectura_del_tramo_id)}
						{@const formas = props.catalog.forms.filter((f: MetricCatalogForm) =>
							f.activo && f.tipo_registro === 'forma' && arquitecturas.some((a) => a.forma_id === f.forma_id)
						).sort((a: MetricCatalogForm, b: MetricCatalogForm) => a.nombre.localeCompare(b.nombre, 'es'))}
						{@const candidatas = arquitecturas.filter((a) => a.forma_id === arquitectura?.forma_id)}
						{@const esquemas = esquemasDelTramo(deviation)}
						{#if formas.length}
							<div class="grid gap-3 sm:col-span-2 sm:grid-cols-2 xl:col-span-6 xl:grid-cols-3">
								<label class="form-field">
									<span class="form-label">Forma de este tramo</span>
									<select class="h-10 w-full border border-[color:var(--border)] bg-white px-2 text-sm"
										value={arquitectura?.forma_id ?? ''}
										onchange={(event) => {
											const opciones = arquitecturas.filter((a) => a.forma_id === event.currentTarget.value);
											fijarArquitecturaDelTramo(deviation, (opciones.find((a) => a.principal) ?? opciones[0])?.arquitectura_id ?? '');
										}}>
										<option value="">Selecciona una forma</option>
										{#each formas as forma (forma.forma_id)}
											<option value={forma.forma_id}>{forma.nombre}</option>
										{/each}
									</select>
								</label>
								{#if arquitectura && candidatas.length > 1}
									<label class="form-field">
										<span class="form-label">Arquitectura</span>
										<select class="h-10 w-full border border-[color:var(--border)] bg-white px-2 text-sm"
											value={arquitectura.arquitectura_id}
											onchange={(event) => fijarArquitecturaDelTramo(deviation, event.currentTarget.value)}>
											{#each candidatas as candidata (candidata.arquitectura_id)}
												<option value={candidata.arquitectura_id}>{candidata.nombre}</option>
											{/each}
										</select>
									</label>
								{/if}
								{#if arquitectura}
									<label class="form-field">
										<span class="form-label">Esquema de rima</span>
										<select class="h-10 w-full border border-[color:var(--border)] bg-white px-2 text-sm"
											value={deviation.notacion_rima_del_tramo != null ? 'escrito' : deviation.esquema_rima_del_tramo_id ?? ''}
											onchange={(event) => {
												const valor = event.currentTarget.value;
												deviation.esquema_rima_del_tramo_id = valor && valor !== 'escrito' ? valor : null;
												deviation.notacion_rima_del_tramo = valor === 'escrito' ? '' : null;
											}}>
											<option value="">Sin precisar</option>
											{#each esquemas as esquema (String(esquema.esquema_rima_id))}
												<option value={String(esquema.esquema_rima_id)}>{String(esquema.notacion)}</option>
											{/each}
											<option value="escrito">Rima de otra manera…</option>
										</select>
									</label>
									{#if deviation.notacion_rima_del_tramo != null}
										{@const escrita = separarRegimen(deviation.notacion_rima_del_tramo)}
										{@const regimenes = regimenesDelTramo(deviation)}
										<label class="form-field sm:col-span-2 xl:col-span-3">
											<span class="form-label">Escribe el esquema de rima</span>
											<input type="text" class="h-10 w-full max-w-md border border-[color:var(--border)] px-2 font-mono"
												value={escrita.notacion}
												oninput={(event) => deviation.notacion_rima_del_tramo = componerEsquemaEscrito(event.currentTarget.value, escrita.regimen)}
												onblur={() => fijarRimaDelTramo(deviation)} />
											<span class="form-help">Una letra por verso rimado y un guion por verso suelto.</span>
										</label>
										{#if regimenes.length > 1 && escrita.notacion}
											<label class="form-field">
												<span class="form-label">Tipo de rima</span>
												<select class="h-10 w-full border border-[color:var(--border)] bg-white px-2 text-sm"
													value={escrita.regimen ?? ''}
													onchange={(event) => deviation.notacion_rima_del_tramo = componerEsquemaEscrito(escrita.notacion, event.currentTarget.value || null)}>
													<option value="">Selecciona un tipo</option>
													{#each regimenes as regimen (regimen.id)}
														<option value={regimen.slug}>{regimen.label}</option>
													{/each}
												</select>
											</label>
										{/if}
									{/if}
								{/if}
							</div>
						{:else}
							<p class="form-help sm:col-span-2 xl:col-span-6">Revisa el rango para elegir una forma del catálogo con ese número de versos.</p>
						{/if}
					{/if}
					{#if !rangoPorDelimitar && longitudDelPatron && admitePosicionesDelPatron(deviation)}
						{@const versos = deviation.v_fin - deviation.v_ini + 1}
						{@const elegidas = deviation.posiciones_del_patron ?? []}
						<fieldset class="space-y-2 sm:col-span-2 xl:col-span-6">
							<legend class="form-label">Posiciones que conserva el tramo</legend>
							<p class="form-help">Si conoces la correspondencia, marca {versos} {versos === 1 ? 'posición' : 'posiciones'}. La estrofa se registra como incompleta aunque desconozcas qué posiciones conserva.</p>
							<div class="flex flex-wrap gap-2">
								{#each Array.from({ length: longitudDelPatron }, (_, i) => i + 1) as posicion (posicion)}
									{@const elegida = elegidas.includes(posicion)}
									{@const silabas = medidasDelPatron?.[posicion - 1]}
									{@const letra = rimaDelFragmento?.[posicion - 1]}
								<button type="button" aria-pressed={elegida}
										aria-label={[`Posición ${posicion}`, silabas == null ? null : `${silabas} sílabas`, letra === '-' ? 'suelto' : letra ? `rima ${letra}` : null].filter(Boolean).join(', ')}
										disabled={!elegida && elegidas.length >= versos}
										class="min-w-14 border border-[color:var(--border)] px-2 py-1.5 text-center text-sm aria-pressed:border-[color:var(--foreground)] aria-pressed:bg-[color:var(--foreground)] aria-pressed:text-[color:var(--background)] disabled:opacity-50"
										onclick={() => alternarPosicionDelPatron(deviation, posicion)}>
										<span class="block text-xs">Pos. {posicion}</span>
										<span class="block font-mono">{silabas ?? ''}{letra === '-' ? '–' : letra ?? ''}</span>
									</button>
								{/each}
							</div>
							{#if elegidas.length > 0 && elegidas.length < versos}
								<p class="form-help" aria-live="polite">{elegidas.length} de {versos} posiciones elegidas.</p>
							{/if}
						</fieldset>
					{/if}
					{#if !rangoPorDelimitar && rimaComun && !deviation.notacion_rima_del_tramo && rimaFragmentariaEnEdicion !== deviation}
						<div class="flex flex-wrap items-baseline gap-x-3 text-sm sm:col-span-2 xl:col-span-6">
							<span>Rima común de las unidades completas <span class="font-mono">{rimaComun}</span></span>
							<button type="button" class="link-action" onclick={() => irARimaDelFragmento(deviation)}>
								Indicar otra rima
							</button>
						</div>
					{:else if !rangoPorDelimitar && admitePosicionesDelPatron(deviation) && (!elPatronDeterminaLaRima(deviation) || deviation.notacion_rima_del_tramo)}
						<MetricFragmentRhymeField
							id={`rima-fragmento-${deviationIndex}`}
							opciones={opcionesDeRimaDelFragmento(deviation)}
							valor={deviation.notacion_rima_del_tramo}
							{rimaComun}
							alCambiar={(valor) => (deviation.notacion_rima_del_tramo = valor)}
							alConfirmar={() => fijarRimaDelTramo(deviation)}
						/>
					{/if}
					{#if esRima}
						<label class="form-field col-span-2">
							<span class="form-label">Esquema de rima del tramo</span>
							<input
								type="text"
								class="h-10 w-full max-w-md border border-[color:var(--border)] px-2 font-mono"
								value={deviation.notacion_rima_observada ?? ''}
								oninput={(event) => {
									const notacion = event.currentTarget.value;
									deviation.notacion_rima_observada = notacion;
									if (notacion.trim()) deviation.esquema_rima_observado_id = null;
								}}
							/>
							<span class="form-help block">Opcional. Escribe una letra por verso rimado y un guion por verso suelto. Usa las letras del esquema de la secuencia o, si el verso pertenece a una forma integrada, las del esquema de esa forma.</span>
						</label>
						<div class="col-span-2">
							<ObservedRhymeGrid
								inicio={draft.v_ini}
								fin={draft.v_fin}
								patronBase={patronDeRimaDeSecuencia}
								desviaciones={desviacionesParaRima}
								tramo={deviation}
							/>
						</div>
					{/if}
					{#snippet notaTecnica(visible = false)}
						<label class="form-field">
							<span class={visible ? 'form-label' : 'sr-only'}>Nota técnica</span>
							<textarea class="min-h-20 w-full border border-[color:var(--border)] p-2"
								aria-describedby={`ayuda-nota-tecnica-${deviationIndex}`}
								bind:value={deviation.observaciones}></textarea>
						</label>
						<p id={`ayuda-nota-tecnica-${deviationIndex}`} class="form-help mt-1">Anota un dato métrico que los campos anteriores no recojan. Para explicar cómo interpretas el pasaje, usa Observación pública.</p>
					{/snippet}
					{#if deviation.relacion_norma === 'otra' && (!esRima || !deviation.notacion_rima_observada?.trim())}
						<div class="col-span-full">{@render notaTecnica(true)}</div>
					{:else}
						<details class="group/plegable-metrico col-span-full" open={Boolean(deviation.observaciones.trim())}>
							<summary class="flex cursor-pointer list-none items-center gap-1.5 text-sm [&::-webkit-details-marker]:hidden">
								<MetricDisclosureIcon class="text-[color:var(--muted-foreground)] group-open/plegable-metrico:rotate-90" />
								<span>{deviation.observaciones.trim() ? 'Nota técnica' : 'Añadir nota técnica'}</span>
							</summary>
							<div class="mt-2">{@render notaTecnica()}</div>
						</details>
					{/if}
					</div>
				</div>
			{/each}
			<!--
				**Añadir va después de lo que hay, no encima.**

				Estaba arriba, junto al rótulo de la sección, así que se ofrecía añadir una segunda
				antes de haber leído la primera. Se añade cuando se ha terminado con la anterior.
			-->
			<button type="button" class="link-action" onclick={addDeviation}>
				Añadir otra desviación
			</button>
		</MetricPanelSection>
	{:else if draft.arquitectura_id && !isEditorialOutput}
		<p><button type="button" class="link-action" onclick={addDeviation}>Registrar una desviación</button></p>
	{/if}
{/snippet}

<!-- La medida común de arquitecturas no cíclicas con varias secciones. -->
{#snippet compositionMeasure()}
	<MetricGridRow
		label="Medida de los versos"
		rango={`las ${measureAnswers.total} secciones con versos`}
		variant="comun"
	>
		<div class="flex flex-wrap items-center gap-3">
			{#if measureMetres.length > 0 && measureMetres.length <= 4}
				<SegmentedChoice
					items={measureMetres}
					value={uniformMetreId}
					onChange={(id) => id && applyMetreToAllSections(id)}
					ariaLabel="Medida de los versos de toda la composición"
					size="sm"
				/>
			{:else}
				<select
					class="h-9 border border-[color:var(--border)] bg-white px-3 text-sm"
					value={uniformMetreId ?? ''}
					aria-label="Medida de los versos de toda la composición"
					onchange={(event) => applyMetreToAllSections(event.currentTarget.value)}
				>
					<option value="">
						{uniformMetreId === null && measureAnswers.answered > 0
							? 'Varían: cada sección conserva la suya'
							: 'Responder todas de una vez'}
					</option>
					{#each measureMetres as metre (metre.id)}
						<option value={metre.id}>{metre.label}</option>
					{/each}
				</select>
			{/if}
			{#if uniformMetreId === null && measureAnswers.answered > 0}
				<span class="text-xs text-[color:var(--muted-foreground)]">
					Varían por sección; cada una conserva la suya
				</span>
			{/if}
		</div>
	</MetricGridRow>
{/snippet}

{#snippet campoDeLaSecuencia(group: MetricCatalogDomainRow)}
	<MetricChoiceField
		{group}
		options={optionsForGroup(String(group.grupo_eleccion_id))}
		selectedIds={selectedChoiceIds(String(group.grupo_eleccion_id), null)}
		onChange={(ids) => setChoices(String(group.grupo_eleccion_id), null, ids)}
		textValue={choiceTextValue(String(group.grupo_eleccion_id), null)}
		onTextChange={(value) => setChoiceText(String(group.grupo_eleccion_id), null, value)}
		normaEsquema={String(group.tipo_control ?? '') === 'serie_medidas'
			? {
					versos: draft.v_fin - draft.v_ini + 1,
					regimen: null,
					catalogados: [],
					regimenes: []
				}
			: undefined}
	/>
{/snippet}

{#snippet camposDeLaSecuencia()}
	{#each preguntasDeSecuencia as group (String(group.grupo_eleccion_id))}
		{@render campoDeLaSecuencia(group)}
	{/each}

{/snippet}

{#snippet licenciasActivasDeLaSecuencia()}
	<div class="space-y-3">
		<!--
			Las condicionadas van primero y **sin «Quitar»**: no se han añadido, las ha traído la
			respuesta de rima, y son obligatorias mientras esa respuesta siga diciendo lo que dice.
			Para hacerlas desaparecer se cambia la rima, que es de donde vienen.
		-->
		{#each [...condicionadasDeSecuencia, ...licenciasActivasDeSecuencia] as group (String(group.grupo_eleccion_id))}
			<div class="flex items-start justify-between gap-3">
				<div class="min-w-0 flex-1">
					{@render campoDeLaSecuencia(group)}
				</div>
				{#if !esCondicionadaPorLaRima(group)}
					<button
						type="button"
						class="link-action shrink-0 text-xs"
						onclick={() => quitarLicenciaDeSecuencia(group)}
					>
						Quitar
					</button>
				{/if}
			</div>
		{/each}
	</div>
{/snippet}

{#snippet licenciasDeLaSecuencia()}
	{#each rasgosQueAdmite as group (String(group.grupo_eleccion_id))}
		<button
			type="button"
			class="border border-[color:var(--border)] bg-white px-2 py-1 text-xs hover:border-[color:var(--primary)]"
			onclick={() => (rasgosPedidos = [...rasgosPedidos, String(group.grupo_eleccion_id)])}
		>
			+ {String(group.nombre ?? group.slug ?? '').toLocaleLowerCase('es')}
		</button>
	{/each}
	{#if admiteFinalPredominante}
		{@render selectorFinalAcentual()}
	{/if}
{/snippet}

{#snippet selectorFinalAcentual()}
	<CheckDropdown
		compact
		portal
		portalScrollBoundary="[data-metric-editor-scroll]"
		multiple={false}
		label="Final acentual predominante"
		placeholder="+ final acentual predominante"
		triggerClass="px-2 py-1 text-xs hover:border-[color:var(--primary)]"
		items={opcionesFinal}
		selectedIds={seleccionFinal ? [seleccionFinal] : []}
		onChange={(ids) => cambiarFinalAcentual(ids[0])}
	/>
{/snippet}
