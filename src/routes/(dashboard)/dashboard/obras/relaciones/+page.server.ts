import { error } from '@sveltejs/kit';
import { z } from 'zod';
import { requireEditorProfile } from '$lib/server/auth';
import type { ConjuntoRelacionGestion, FilaRelacionGestion, ListadoRelacionGestion } from '$lib/types/relaciones.types';
import type { PageServerLoad } from './$types';

const uuid = z.string().uuid();

export const load: PageServerLoad = async ({ locals, url }) => {
	const profile = await requireEditorProfile({ locals });
	if (!['admin', 'ip'].includes(profile.roleTerm)) throw error(403, 'Acceso reservado a Admin e IP.');

	const params = url.searchParams;
	const vista = params.get('vista') === 'conjuntos' ? 'conjuntos' : 'avisos';
	const filtro = params.get('estado');
	const estado = vista === 'avisos' && (filtro === 'sin_ficha' || filtro === 'identificada') ? filtro : '';
	const obra = vista === 'conjuntos' ? params.get('obra') : null;
	const q = (params.get('pieza') || params.get('q') || '').trim().slice(0, 200);
	if (obra !== null && !uuid.safeParse(obra).success) throw error(400, 'Identificador de obra inválido.');

	async function consultar(pagina: number, principal?: string) {
		const { data, error: fallo } = await locals.supabase.rpc('gestionar_listado_relaciones', {
			p_vista: principal ? 'piezas' : vista,
			p_id: principal,
			p_texto: principal ? '' : q,
			p_estado: estado,
			p_pagina: pagina
		});
		if (fallo || !data) {
			if (fallo) console.error('Error en el listado de relaciones', fallo.code, fallo.message);
			throw error(500, 'No se pudieron cargar las relaciones.');
		}
		return data as unknown as ListadoRelacionGestion;
	}

	const pagina = Number(params.get('pagina') ?? 1);
	const listado = await consultar(Number.isSafeInteger(pagina) && pagina > 0 && pagina <= 2147483647 ? pagina : 1);
	// La búsqueda selecciona conjuntos. Conservamos todas sus piezas y el orden de la fuente.
	const conjuntos = vista === 'conjuntos' ? await Promise.all(
		(listado.filas as ConjuntoRelacionGestion[]).map(async (grupo) => {
			const piezas: FilaRelacionGestion[] = [];
			for (let n = 1; ; n++) {
				const bloque = await consultar(n, grupo.principal_id);
				if (bloque.pagina !== n) break;
				piezas.push(...bloque.filas as FilaRelacionGestion[]);
				if (n * bloque.tamano >= bloque.total) break;
			}
			return { ...grupo, filas: piezas };
		})
	) : [];

	return { vista, q, estado, obra, listado, conjuntos };
};
