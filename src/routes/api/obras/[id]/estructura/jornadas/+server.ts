import { loadEstructuraDeObra } from '$lib/server/estructura';
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { jornadaInputSchema } from '$lib/utils/validators';
import { validationErrorResponse, conflictResponse } from '$lib/server/http';
import { getObraContext } from '$lib/server/auth';
import { stateAllowsRangeEditing } from '$lib/utils/range-consistency';

export const POST: RequestHandler = async ({ locals, params, request }) => {
	const { estadoTerm } = await getObraContext({ locals }, params.id, { requireEdit: true });
	if (!stateAllowsRangeEditing(estadoTerm)) {
		return conflictResponse('Mueve la obra a borrador antes de editar sus rangos.');
	}
	const body = await request.json().catch(() => ({}));
	const parsed = jornadaInputSchema.safeParse(body);
	if (!parsed.success) {
		return validationErrorResponse(parsed.error);
	}

	const { data, error } = await locals.supabase
		.from('jornadas')
		.insert({ ...parsed.data, obra_id: params.id })
		.select('jornada_id')
		.single();

	if (error || !data) {
		return json(
			{ error: 'db_error', message: error?.message ?? 'No se pudo crear la jornada' },
			{ status: 500 }
		);
	}

	const { jornadas, cuadros, error: loadError } = await loadEstructuraDeObra(locals.supabase, params.id);
	if (loadError) return json({ error: 'db_error', message: loadError.message }, { status: 500 });

	const jornada = jornadas.find((fila) => fila.jornada_id === data.jornada_id);
	return json({ jornada, jornadas, cuadros }, { status: 201 });
};
