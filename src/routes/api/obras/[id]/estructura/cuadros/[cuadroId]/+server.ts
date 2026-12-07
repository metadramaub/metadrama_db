import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { cuadroInputSchema } from '$lib/utils/validators';
import { conflictResponse, validationErrorResponse } from '$lib/server/http';
import { getObraContext } from '$lib/server/auth';
import { loadCuadrosDeObra } from '$lib/server/cuadros';
import { stateAllowsRangeEditing } from '$lib/utils/range-consistency';

export const PATCH: RequestHandler = async ({ locals, params, request }) => {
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
		.update(parsed.data)
		.eq('obra_id', params.id)
		.eq('cuadro_id', params.cuadroId)
		.select('cuadro_id')
		.maybeSingle();

	if (error) {
		return json(
			{ error: 'db_error', message: error.message },
			{ status: 500 }
		);
	}

	if (!data) return json({ error: 'not_found', message: 'Cuadro no encontrado' }, { status: 404 });

	const estructura = await loadCuadrosDeObra(locals.supabase, params.id);
	if (estructura.error) return json({ error: 'db_error', message: estructura.error.message }, { status: 500 });
	return json({
		cuadro: estructura.cuadros.find((cuadro) => cuadro.cuadro_id === data.cuadro_id),
		cuadros: estructura.cuadros
	});
};

export const DELETE: RequestHandler = async ({ locals, params }) => {
	const { estadoTerm } = await getObraContext({ locals }, params.id, { requireEdit: true });
	if (!stateAllowsRangeEditing(estadoTerm)) {
		return conflictResponse('Mueve la obra a borrador antes de editar sus rangos.');
	}
	const { data, error } = await locals.supabase
		.from('cuadros')
		.delete()
		.eq('obra_id', params.id)
		.eq('cuadro_id', params.cuadroId)
		.select('cuadro_id')
		.maybeSingle();
	if (error) {
		return json(
			{ error: 'db_error', message: error.message ?? 'No se pudo eliminar el cuadro' },
			{ status: 500 }
		);
	}

	if (!data) return json({ error: 'not_found', message: 'Cuadro no encontrado' }, { status: 404 });

	const estructura = await loadCuadrosDeObra(locals.supabase, params.id);
	if (estructura.error) return json({ error: 'db_error', message: estructura.error.message }, { status: 500 });
	return json({ ok: true, cuadros: estructura.cuadros });
};
