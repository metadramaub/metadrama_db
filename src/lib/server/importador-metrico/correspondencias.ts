import type { SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';
import type { Database } from '$lib/types/database-client.types';
import type { BorradorFichaMinima, IncidenciaImportador } from '$lib/importador-metrico/types';
import { formasImportador } from '$lib/importador-metrico/catalogo';

/**
 * Correspondencias registradas por quien importa: un término de la edición que llegó sin
 * identificar y se resolvió a mano. Solo completan filas pendientes; nunca pisan una regla
 * de equivalencias ni eligen entre registros que se contradicen.
 */
const correspondenciaSchema = z.object({
	id: z.string().uuid(),
	literal: z.string(),
	forma: z.string(),
	arquitectura: z.string().nullable()
});
export type Correspondencia = z.infer<typeof correspondenciaSchema>;

const LIMITE_LECTURA = 1000;

/** Misma comparación que el informe de equivalencias: espacios y mayúsculas no cuentan. */
export const claveDenominacion = (s: string) =>
	s.normalize('NFC').replace(/\s+/gu, ' ').trim().toLocaleLowerCase('es');

export async function cargarCorrespondencias(cliente: SupabaseClient<Database>): Promise<Correspondencia[]> {
	const r = await cliente
		.from('correspondencias_importador')
		.select('id, literal, forma, arquitectura')
		.limit(LIMITE_LECTURA + 1);
	if (r.error) throw new Error('No se pudieron consultar las correspondencias registradas.');
	const filas = z.array(correspondenciaSchema).parse(r.data);
	if (filas.length > LIMITE_LECTURA)
		throw new Error('El registro de correspondencias supera el límite de lectura: hay que paginarlo.');
	return filas;
}

const destinoEnCatalogo = (r: Correspondencia) =>
	formasImportador.some(
		(f) => f.slug === r.forma && (!r.arquitectura || f.arquitecturas.some((a) => a.slug === r.arquitectura))
	);

export function aplicarCorrespondencias(
	datos: BorradorFichaMinima,
	registros: Correspondencia[],
	avisos: IncidenciaImportador[]
) {
	for (const s of datos.segmentos) {
		const literal = s.origen.denominacion_literal;
		if (s.identificacion || !literal) continue;
		const compatibles = registros.filter(
			(r) => claveDenominacion(r.literal) === claveDenominacion(literal) && destinoEnCatalogo(r)
		);
		if (!compatibles.length) continue;
		// Una arquitectura ausente deja abierta la precisión de la misma forma.
		const r = compatibles.find(c => c.arquitectura) ?? compatibles[0];
		if (compatibles.some(c => c.forma !== r.forma ||
			(c.arquitectura !== null && c.arquitectura !== r.arquitectura))) {
			avisos.push({
				codigo: 'correspondencias_conflicto',
				ruta: s.ref,
				mensaje: `«${literal}» tiene varias identificaciones registradas que no coinciden; revisa la fila.`
			});
			continue;
		}
		s.identificacion = { forma_slug: r.forma, arquitectura_slug: r.arquitectura };
		s.candidatas = [];
		s.regla_id = 'registro:' + r.id;
		s.nota = [s.nota, 'Identificación tomada del registro de correspondencias del importador.']
			.filter(Boolean)
			.join(' ');
	}
}
