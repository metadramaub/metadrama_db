import { loadCuadrosDeObra } from '$lib/server/cuadros';
import type { Actions, PageServerLoad } from './$types';
import { error as httpError, fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import { esFichaBasica, esObraSinFicha, requiereInicioNormal } from '$lib/importador-metrico/tipo-ficha';
import { cargarFichaBasica, guardarMetricaBasica } from '$lib/server/importador-metrico/ficha-basica';
import { enunciationType } from '$lib/metrica/enunciation';
import { countAutoriaGroupsWithProposals } from '$lib/server/autoria';
import { getObraContext } from '$lib/server/auth';
import { loadInternalVocabulario } from '$lib/server/catalogos-internos';
import { loadMetricCatalog } from '$lib/server/catalogo-metrico';
import type { Tables } from '$lib/types/database.types';
import type { EditorJornadaRow, EditorSecuenciaRow } from '$lib/types/editor.types';

const JORNADAS_EDITOR_SELECT = 'jornada_id,jornada_num,obra_id,v_ini,v_fin';
const SECUENCIAS_EDITOR_SELECT =
	'secuencia_id,obra_id,v_ini,v_fin,n_versos,estrofa_tipo_id,inaugura_espacio,versos_partidos,generos_intervinientes,intervencion_figuras_donaire,intervencion_personajes_sobrenaturales,evento_sobrenatural,sinopsis';

export const load: PageServerLoad = async ({ locals, params, depends, url }) => {
	depends(`dashboard:obra:${params.id}`);

	const { obra, profile, estadoTerm, assignedReviewer, capabilities } = await getObraContext(
		{ locals },
		params.id,
		{
			requireEdit: false
		}
	);

	const gestor = ['admin', 'ip'].includes(profile.roleTerm);
	const pestaña = url.searchParams.get('tab');
	if (esObraSinFicha(obra)) {
		if (gestor && pestaña === 'relaciones')
			throw redirect(303, `/dashboard/obras/${obra.obra_id}/metadatos?tab=relaciones`);
		throw redirect(303, '/dashboard/obras?scope=all');
	}
	if (esFichaBasica(obra) || pestaña === 'basica') {
		if (!obra.importacion_id) throw httpError(404, 'Ficha básica no disponible.');
		const basica = await cargarFichaBasica({ locals }, obra.importacion_id);
		if (!esFichaBasica(obra)) return { pantalla: 'referencia' as const, obra, basica: { ...basica, puedeEditarMetrica: false } };
		const [generoOptions, editores] = await Promise.all([
			gestor ? loadInternalVocabulario(locals.supabase, ['genero']) : [],
			gestor ? locals.supabase.from('editores').select('user_id,nombre_completo')
				.or('activo.eq.true,activo.is.null').order('nombre_completo') : { data: [] }
		]);
		return { pantalla: 'basica' as const, obra, basica, generoOptions, roleTerm: profile.roleTerm,
			editores: editores.data ?? [], pestaña };
	}
	if (requiereInicioNormal(obra)) {
		if (!obra.importacion_id && pestaña !== 'relaciones')
			throw redirect(303, `/dashboard/obras/${obra.obra_id}/iniciar`);
		return { pantalla: 'encargada' as const, obra, pestaña,
			puedeIniciar: Boolean(obra.importacion_id) && (gestor || obra.editor_asignado === profile.userId) };
	}

	const [jornadasResp, secuenciasResp, vocabularios] = await Promise.all([
		locals.supabase
			.from('jornadas')
			.select(JORNADAS_EDITOR_SELECT)
			.eq('obra_id', obra.obra_id)
			.order('v_ini'),
		locals.supabase
			.from('secuencias_metricas')
			.select(SECUENCIAS_EDITOR_SELECT)
			.eq('obra_id', obra.obra_id)
			.order('v_ini'),
		loadInternalVocabulario(locals.supabase, [
			'genero',
			'estado',
			'estrofa_tipo',
			'caracterizacion_rango',
			'personajes_donaire',
			'personajes_sobrenatural'
		])
	]);

	const jornadas = (jornadasResp.data ?? []) as EditorJornadaRow[];
	const jornadaIds = jornadas.map((jornada) => jornada.jornada_id);
	const { cuadros, error: cuadrosError } = await loadCuadrosDeObra(locals.supabase, obra.obra_id);
	if (cuadrosError) throw httpError(500, 'No se pudieron cargar los cuadros de la obra.');
	const secuencias = (secuenciasResp.data ?? []) as EditorSecuenciaRow[];
	const autoriaGroupCount = await countAutoriaGroupsWithProposals(
		locals.supabase,
		obra.obra_id,
		jornadaIds
	);

	// Estado de los datos públicos precomputados (Fase 2 del plan de precomputación).
	// Si no hay fila, la obra nunca ha publicado datos (resumenExiste = false).
	const resumenResp = await locals.supabase
		.from('obras_resumen')
		.select('metrica_sucia,actualizado_en')
		.eq('obra_id', obra.obra_id)
		.maybeSingle();
	const resumenRow = resumenResp.data as Pick<
		Tables<'obras_resumen'>,
		'metrica_sucia' | 'actualizado_en'
	> | null;
	const resumenPublico = {
		existe: Boolean(resumenRow),
		metricaSucia: resumenRow?.metrica_sucia ?? false,
		actualizadoEn: resumenRow?.actualizado_en ?? null
	};

	/**
	 * El catálogo métrico, que **toda obra necesita**: desde el 27 de agosto de 2026 todas se anotan
	 * con él. Hubo un interruptor por obra mientras la anotación en sombra iba a ser el camino de la
	 * migración; dejó de tener sentido cuando el IP decidió migrar a mano, con el informe delante.
	 *
	 * *Se manda solo lo que el editor consume* —formas, arquitecturas, reglas de longitud y el
	 * dominio—, no el laboratorio de pruebas que `loadMetricCatalog` trae además. Leerlo sale barato
	 * desde que se guarda en memoria del servidor mientras su revisión no cambia; lo que cuesta es
	 * serializarlo, y por eso no viaja entero.
	 *
	 * **Hoy esto solo llega a admin o IP**, porque leer la revisión del catálogo lo exige su RLS. Un
	 * editor recibe `null` y la pestaña le enseña el panel de siempre en vez de una pantalla en
	 * blanco. Abrir la RLS es el paso siguiente del camino a develop.
	 */
	const catalogoMetrico = await loadMetricCatalog(locals.supabase, { incluirSandbox: false }).then((catalogo) =>
		catalogo.migrationPending
			? null
			: {
					forms: catalogo.forms,
					configurations: catalogo.configurations,
					lengthRules: catalogo.lengthRules,
					rhymeTypes: catalogo.options.rhymeTypes,
					domain: catalogo.domain
				}
	);

	/**
	 * Lo que esta obra ya tiene anotado con el catálogo nuevo.
	 *
	 * Sin esto, reabrir una secuencia anotada arrancaría en blanco y guardar intentaría **crear una
	 * segunda anotación** de la misma secuencia. Lo impediría el índice único, pero con un error
	 * crudo en vez de con lo que el editor tenía escrito delante.
	 *
	 * Son tablas pequeñas y se filtran por las secuencias de esta obra, no por todas.
	 */
	const idsDeSecuencias = secuencias.map((fila) => fila.secuencia_id);
	const cantadoId = vocabularios.find(
		(v) => v.categoria === 'caracterizacion_rango' && enunciationType(v.termino) === 'cantado'
	)?.termino_id;
	const [anotacionesResp, cantadosResp] = await Promise.all([
		idsDeSecuencias.length
			? locals.supabase
				.from('anotaciones_metricas')
				.select('*')
				.in('secuencia_id', idsDeSecuencias)
			: { data: [] },
		idsDeSecuencias.length && cantadoId
			? locals.supabase
				.from('secuencias_caracterizaciones_rango')
				.select('secuencia_id')
				.eq('tipo_caracterizacion_rango_id', cantadoId)
				.in('secuencia_id', idsDeSecuencias)
			: { data: [], error: null }
	]);
	if (cantadosResp.error) throw httpError(500, 'No se pudieron cargar los pasajes cantados.');
	const secuenciasCantadas = new Set((cantadosResp.data ?? []).map((fila) => fila.secuencia_id));
	const idsDeAnotaciones = (anotacionesResp.data ?? []).map(
		(fila: { anotacion_id: string }) => fila.anotacion_id
	);
	const [realizacionesResp, eleccionesResp, desviacionesResp] = idsDeAnotaciones.length
		? await Promise.all([
				locals.supabase
					.from('anotacion_realizaciones')
					.select('*')
					.in('anotacion_id', idsDeAnotaciones)
					.order('orden'),
				locals.supabase.from('anotacion_elecciones_resueltas').select('*').in('anotacion_id', idsDeAnotaciones),
				locals.supabase
					.from('anotacion_desviaciones')
					.select('*')
					.in('anotacion_id', idsDeAnotaciones)
					.order('v_ini')
			])
		: [{ data: [] }, { data: [] }, { data: [] }];

	const anotacionMetrica = {
		secuencias: anotacionesResp.data ?? [],
		unidades: realizacionesResp.data ?? [],
		elecciones: eleccionesResp.data ?? [],
		desviaciones: desviacionesResp.data ?? []
	};

	const editorAsignadoResp = obra.editor_asignado
		? await locals.supabase
				.from('editores')
				.select('nombre_completo')
				.eq('user_id', obra.editor_asignado)
				.maybeSingle()
		: { data: null };

	const propuestasBasica = obra.importacion_id
		? await locals.supabase.rpc('propuestas_metricas_de_basica' as never, { p_obra: obra.obra_id } as never)
		: null;

	return {
		pantalla: 'normal' as const,
		propuestasBasica: (propuestasBasica?.data ?? []) as { secuencia_id: string; forma: string; arquitectura: string | null }[],
		profile,
		obra,
		estadoTerm,
		assignedReviewer,
		capabilities,
		editorAsignadoNombre: editorAsignadoResp.data?.nombre_completo ?? null,
		jornadas,
		cuadros,
		/**
		 * Cada secuencia dice si está anotada con el catálogo nuevo.
		 *
		 * Lo mira la checklist de revisión, que se calcula en el cliente: una secuencia anotada así
		 * deja `estrofa_tipo_id` vacío a propósito, y sin esta marca la daría por incompleta y
		 * ninguna obra podría cerrarse.
		 */
		secuencias: secuencias.map((fila) => ({
			...fila,
			tiene_pasajes_cantados: secuenciasCantadas.has(fila.secuencia_id),
			tiene_anotacion_metrica: anotacionMetrica.secuencias.some(
				(anotacion: { secuencia_id: string | null }) =>
					anotacion.secuencia_id === fila.secuencia_id
			)
		})),
		autoriaGroupCount,
		resumenPublico,
		vocabularios,
		catalogoMetrico,
		anotacionMetrica
	};
};

export const actions: Actions = {
	guardarMetrica: async (event) => {
		const { obra } = await getObraContext(event, event.params.id);
		if (!esFichaBasica(obra) || !obra.importacion_id) return fail(409, { mensaje: 'La básica ya no está en edición.' });
		return guardarMetricaBasica(event, obra.importacion_id);
	},
	encargarNormal: async (event) => {
		const { obra, profile } = await getObraContext(event, event.params.id);
		if (!['admin', 'ip'].includes(profile.roleTerm)) return fail(403, { mensaje: 'Solo admin o IP pueden encargar la ficha.' });
		const formulario = await event.request.formData();
		const editor = z.string().uuid().safeParse(formulario.get('editor'));
		if (!editor.success) return fail(400, { mensaje: 'Selecciona un editor.' });
		const respuesta = await event.locals.supabase.rpc('encargar_completa_desde_basica' as never,
			{ p_obra: obra.obra_id, p_editor: editor.data } as never);
		if (respuesta.error) return fail(respuesta.error.code === '42501' ? 403 : 409, { mensaje: respuesta.error.message });
		throw redirect(303, `/dashboard/obras/${obra.obra_id}`);
	},
	iniciarDesdeBasica: async (event) => {
		const { obra } = await getObraContext(event, event.params.id);
		const formulario = await event.request.formData();
		const modo = formulario.get('modo');
		const edicion = formulario.get('edicion');
		if (modo !== 'reutilizar' && modo !== 'desde_cero') return fail(400, { mensaje: 'Elige cómo iniciar la ficha.' });
		const respuesta = await event.locals.supabase.rpc('iniciar_completa_desde_basica' as never,
			{ p_obra: obra.obra_id, p_reutilizar: modo === 'reutilizar', p_edicion: typeof edicion === 'string' ? edicion : null } as never);
		if (respuesta.error) return fail(respuesta.error.code === '42501' ? 403 : 409, { mensaje: respuesta.error.message });
		throw redirect(303, `/dashboard/obras/${obra.obra_id}?tab=secuencias`);
	}
};
