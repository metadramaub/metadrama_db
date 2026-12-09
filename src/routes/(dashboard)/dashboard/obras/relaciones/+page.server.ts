import { error } from '@sveltejs/kit';
import { z } from 'zod';
import { requireEditorProfile } from '$lib/server/auth';
import type { ListadoRelacionGestion } from '$lib/types/relaciones.types';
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
	const aviso = params.get('aviso');
	const q = (params.get(obra ? 'pieza' : 'q') ?? '').trim().slice(0, 200);
	if (obra !== null && !uuid.safeParse(obra).success) throw error(400, 'Identificador de obra inválido.');
	if (aviso !== null && !uuid.safeParse(aviso).success) throw error(400, 'Identificador de relación inválido.');

	let listado: ListadoRelacionGestion | null = null;
	if (!aviso) {
		const pagina = Number(params.get(obra ? 'paginaPiezas' : 'pagina') ?? 1);
		const { data, error: fallo } = await locals.supabase.rpc('gestionar_listado_relaciones', {
			p_vista: obra ? 'piezas' : vista,
			p_id: obra ?? undefined,
			p_texto: q,
			p_estado: estado,
			p_pagina: Number.isSafeInteger(pagina) && pagina > 0 && pagina <= 2147483647 ? pagina : 1
		});
		if (fallo || !data) {
			if (fallo) console.error('Error en el listado de relaciones', fallo.code, fallo.message);
			throw error(500, 'No se pudieron cargar las relaciones.');
		}
		listado = data as unknown as ListadoRelacionGestion;
		if (obra && !listado.titulo) throw error(404, 'No se encontró la obra.');
	}

	return { vista, q, estado, obra, aviso, listado, vincular: params.get('vincular') === '1' };
};
