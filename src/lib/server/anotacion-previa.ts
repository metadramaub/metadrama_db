import { formasImportador } from '$lib/importador-metrico/catalogo';
import { datosMetricos, notasMetricas } from '$lib/importador-metrico/presentacion';
import type { ResultadoVistaPrevia } from '$lib/importador-metrico/types';

export function resumirAnotacion(vista: ResultadoVistaPrevia) {
	const filas = vista.filas.map((fila) => {
		const forma = formasImportador.find((f) => f.slug === fila.identificacion?.forma_slug);
		const arquitectura = forma?.arquitecturas.find((a) => a.slug === fila.identificacion?.arquitectura_slug);
		return {
			jornada: fila.jornada,
			inicio: fila.v_ini,
			fin: fila.v_fin,
			extension: fila.extension,
			literal: fila.origen.denominacion_literal,
			forma: forma?.nombre ?? null,
			arquitectura: arquitectura?.nombre ?? null,
			posibilidades: fila.identificacion ? [] : fila.candidatas_nombres,
			datos: datosMetricos(fila),
			notas: notasMetricas(fila)
		};
	});
	const jornadas = vista.jornadas_pendientes || !vista.datos?.jornadas.length
		? [{ numero: null, filas }]
		: vista.datos.jornadas.map(({ numero }) => ({
			numero, filas: filas.filter((fila) => fila.jornada === numero)
		}));
	return { edicion: vista.datos?.metadatos.edicion_base, jornadas };
}

export type AnotacionPrevia = ReturnType<typeof resumirAnotacion>;
