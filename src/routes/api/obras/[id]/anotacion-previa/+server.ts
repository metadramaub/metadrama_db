import { error, json } from '@sveltejs/kit';
import { getObraContext } from '$lib/server/auth';
import { cargarFichaBasica } from '$lib/server/importador-metrico/ficha-basica';
import { resumirAnotacion } from '$lib/server/anotacion-previa';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ locals, params }) => {
	const { obra } = await getObraContext({ locals }, params.id, { requireEdit: false });
	if (!obra.importacion_id) throw error(404, 'Anotación previa no disponible.');
	const ficha = await cargarFichaBasica({ locals }, obra.importacion_id);
	return json(resumirAnotacion(ficha.vista), { headers: { 'Cache-Control': 'private, no-store' } });
};
