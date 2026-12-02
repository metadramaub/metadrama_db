// Adapta los datos de la ficha pública (PublicFichaSecuencia) a los tipos de
// presentación genéricos de los componentes métricos reutilizables.
import type {
	PublicFichaEsquemaRima,
	PublicFichaRespuestaMetricaSeccion,
	PublicFichaSecuencia
} from '$lib/types/public-ficha.types';
import type {
	MetricBarSegment,
	MetricSchemeEntry,
	RimaDelEsquema
} from '$lib/components/metrica/metric-display.types';
import type { SecuenciaAnalizable } from '$lib/metrica/analisis-ficha';
import { enunciationType } from '$lib/metrica/enunciation';
import { separarRegimen } from '$lib/metrica/esquema-rima-escrito';
import { resolverRimaObservada, resumirRimaObservada } from '$lib/metrica/rima-observada';
import {
	buildSequenceRhymeSchemeOccurrences,
	mostrarNombreDeArquitectura
} from '$lib/components/metrica/metric-distribution';

export function patronDeRimaDeFicha(secuencia: PublicFichaSecuencia): string | null {
	const esquemas = (secuencia.esquemas_rima ?? []).filter(
		(s) => !s.realizacion_id && !s.seccion_id && s.notacion
	);
	return esquemas.length === 1
		? separarRegimen(esquemas[0].notacion!).notacion
		: secuencia.patron_rima_base ?? null;
}

export function unidadesDeRimaDeFicha(secuencia: PublicFichaSecuencia) {
	return (secuencia.unidades_rima ?? []).map((unidad) => {
		const esquemas = (secuencia.esquemas_rima ?? []).filter((esquema) =>
			esquema.realizacion_v_ini === unidad.v_ini && esquema.realizacion_v_fin === unidad.v_fin &&
			!esquema.realizacion_padre_id && !esquema.seccion_id && esquema.notacion);
		return { ...unidad, notacion: esquemas.length === 1 ? separarRegimen(esquemas[0].notacion!).notacion : null };
	});
}

/**
 * De la secuencia de la ficha a lo que el análisis necesita.
 *
 * El análisis no conoce `PublicFichaSecuencia` a propósito: así el mismo módulo servirá al perfil
 * de autor, que tendrá su propio adaptador y no la ficha entera.
 */
export function secuenciaToAnalizable(secuencia: PublicFichaSecuencia): SecuenciaAnalizable {
	const desviaciones = secuencia.desviaciones ?? [];
	const rima = resolverRimaObservada(
		secuencia.v_ini, secuencia.v_fin, patronDeRimaDeFicha(secuencia), desviaciones, unidadesDeRimaDeFicha(secuencia)
	);
	return {
		secuencia_id: secuencia.secuencia_id,
		v_ini: secuencia.v_ini,
		v_fin: secuencia.v_fin,
		n_versos: secuencia.n_versos,
		forma_slug: secuencia.forma_slug,
		forma: secuencia.forma_nombre ?? null,
		arquitectura: secuencia.arquitectura_nombre ?? null,
		tradicion: secuencia.tipo_forma,
		jornada_num: secuencia.jornada_num,
		cuadro_num: secuencia.cuadro_num,
		cuadro_continua: secuencia.cuadro_continua,
		esquemas: (secuencia.esquemas_rima ?? []).map((s) => ({
			nombre: s.notacion ?? s.nombre ?? 'Esquema observado',
			unidades: 1
		})),
		rasgos: (secuencia.rasgos ?? []).map((r) => ({
			rasgo: r.rasgo_nombre,
			valor: r.valor_nombre
		})),
		caracterizaciones: (secuencia.caracterizaciones_rango ?? []).map((c) => ({
			tipo: c.tipo_caracterizacion_rango_term,
			v_ini: c.v_ini,
			v_fin: c.v_fin
		})),
		desviaciones,
		rimaObservada: resumirRimaObservada(rima, secuencia.v_fin),
		versos_partidos: secuencia.versos_partidos,
		inaugura_espacio: secuencia.inaugura_espacio
	};
}

export const secuenciasToAnalizables = (secuencias: PublicFichaSecuencia[]) =>
	secuencias.map(secuenciaToAnalizable);

function esDeTodaLaUnidad(respuesta: PublicFichaRespuestaMetricaSeccion): boolean {
	return !(
		respuesta.realizacion_padre_id || respuesta.realizacion_seccion_id ||
		respuesta.realizacion_seccion_nombre || respuesta.seccion_id || respuesta.seccion_nombre
	);
}

function cubreLaSecuencia(respuestas: PublicFichaEsquemaRima[], secuencia: PublicFichaSecuencia) {
	let siguiente = secuencia.v_ini;
	const rangos = respuestas
		.flatMap(({ realizacion_v_ini: inicio, realizacion_v_fin: fin }) =>
			inicio == null || fin == null ? [] : [{ inicio, fin }]
		)
		.sort((a, b) => a.inicio - b.inicio);

	for (const { inicio, fin } of rangos) {
		if (inicio > siguiente) break;
		siguiente = Math.max(siguiente, fin + 1);
	}
	return siguiente > secuencia.v_fin;
}

function rimaDelEsquema(secuencia: PublicFichaSecuencia): RimaDelEsquema | null {
	if (secuencia.nivel_estructural === 'composicion') return null;

	const vocales = new Set(
		(secuencia.rasgos ?? [])
			.filter((rasgo) => rasgo.rasgo_slug === 'vocales_asonancia' && !rasgo.realizacion_id && esDeTodaLaUnidad(rasgo))
			.map((rasgo) => rasgo.valor_nombre)
	);
	if (vocales.size === 1) return { tipo: 'asonancia', vocales: [...vocales][0] };

	const esquemas = (secuencia.esquemas_rima ?? []).filter(esDeTodaLaUnidad);
	// Si hay respuestas por estrofa, las cantidades cuentan estrofas como unidad de comparación.
	const porEstrofa = esquemas.filter((esquema) => esquema.realizacion_id);
	const respuestas = porEstrofa.length > 0 ? porEstrofa : esquemas;
	const patrones = buildSequenceRhymeSchemeOccurrences({ ...secuencia, esquemas_rima: respuestas });
	if (patrones.length === 0) return null;

	return {
		tipo: 'esquemas',
		patrones,
		mostrarCantidades: patrones.length > 1 || (porEstrofa.length > 0 && !cubreLaSecuencia(porEstrofa, secuencia))
	};
}

/** Una secuencia como línea del esquema métrico. */
export function secuenciaToSchemeEntry(
	secuencia: PublicFichaSecuencia,
	arquitecturasPorForma: Record<string, number> = {}
): MetricSchemeEntry {
	const forma = secuencia.forma_nombre;
	const colorKey = secuencia.forma_slug ?? forma;
	const arquitectura = secuencia.arquitectura_nombre;

	return {
		id: secuencia.secuencia_id,
		v_ini: secuencia.v_ini,
		v_fin: secuencia.v_fin,
		n_versos: secuencia.n_versos,
		forma,
		colorKey,
		arquitectura: mostrarNombreDeArquitectura(forma, arquitectura, arquitecturasPorForma[colorKey])
			? arquitectura : null,
		rima: rimaDelEsquema(secuencia),
		desviaciones: secuencia.desviaciones?.length ?? 0,
		caracterizaciones: {
			inaugura_espacio: secuencia.inaugura_espacio,
			versos_partidos: secuencia.versos_partidos,
			generos_intervinientes: secuencia.generos_intervinientes,
			tiene_pasajes_cantados: (secuencia.caracterizaciones_rango ?? []).some(
				(rango) => enunciationType(rango.tipo_caracterizacion_rango_term) === 'cantado'
			),
			intervencion_figuras_donaire: secuencia.intervencion_figuras_donaire,
			intervencion_personajes_sobrenaturales: secuencia.intervencion_personajes_sobrenaturales,
			evento_sobrenatural: secuencia.evento_sobrenatural
		},
		jornada: secuencia.jornada_num,
		cuadro: secuencia.cuadro_num,
		cuadroContinua: secuencia.cuadro_continua
	};
}

export const secuenciasToSchemeEntries = (
	secuencias: PublicFichaSecuencia[],
	arquitecturasPorForma: Record<string, number>
) => secuencias.map((secuencia) => secuenciaToSchemeEntry(secuencia, arquitecturasPorForma));

/**
 * Una secuencia es **un tramo de un color y con el nombre de su forma**.
 *
 * Rotulaba la arquitectura —«Octosilábica consonante» donde debía decir «Quintilla»—, que es el
 * detalle y no la identidad; la arquitectura se lee dentro, al abrir la secuencia. Y dibujaba una
 * raya por estrofa, porque el esquema de rima se responde una vez por unidad y llegaban setenta y
 * ocho entradas en una tirada de redondillas: el reparto de esquemas es un dato de la secuencia, no
 * una subdivisión que pintar encima.
 */
export function secuenciaToBarSegment(secuencia: PublicFichaSecuencia): MetricBarSegment {
	return {
		id: secuencia.secuencia_id,
		v_ini: secuencia.v_ini,
		v_fin: secuencia.v_fin,
		forma: secuencia.forma_nombre,
		colorKey: secuencia.forma_slug ?? secuencia.forma_nombre,
		label: secuencia.forma_nombre,
		n_versos: secuencia.n_versos,
		subsegments: []
	};
}

export function secuenciasToBarSegments(
	secuencias: PublicFichaSecuencia[]
): MetricBarSegment[] {
	return secuencias.map(secuenciaToBarSegment);
}
