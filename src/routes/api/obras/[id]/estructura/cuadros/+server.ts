import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { cuadroInputSchema } from '$lib/utils/validators';
import { conflictResponse, validationErrorResponse } from '$lib/server/http';
import { getObraContext } from '$lib/server/auth';
import { loadCuadrosDeObra } from '$lib/server/cuadros';
import { stateAllowsRangeEditing } from '$lib/utils/range-consistency';

export const POST: RequestHandler = async ({ locals, params, request }) => {
	const { estadoTerm } = await getObraContext({ locals }, params.id, { requireEdit: true });
	if (!stateAllowsRangeEditing(estadoTerm)) {
		return conflictResponse('Mueve la obra a borrador antes de editar sus rangos.');
	}
	const body = await request.json().catch(() => ({}));
	const parsed = cuadroInputSchema.safeParse(body);
	if (!parsed.success) {
		return validationErrorResponse(parsed.error);
	}

	const { data, error } = await locals.supabase
		.from('cuadros')
		.insert({ ...parsed.data, obra_id: params.id })
		.select('cuadro_id')
		.single();
	if (error || !data) {
		return json(
			{ error: 'db_error', message: error?.message ?? 'No se pudo crear el cuadro' },
			{ status: 500 }
		);
	}

	const estructura = await loadCuadrosDeObra(locals.supabase, params.id);
	if (estructura.error) return json({ error: 'db_error', message: estructura.error.message }, { status: 500 });
	return json({
		cuadro: estructura.cuadros.find((cuadro) => cuadro.cuadro_id === data.cuadro_id),
		cuadros: estructura.cuadros
	}, { status: 201 });
};
