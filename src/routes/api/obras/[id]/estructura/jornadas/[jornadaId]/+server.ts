import { loadCuadrosDeObra } from '$lib/server/cuadros';
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { jornadaInputSchema } from '$lib/utils/validators';
import { validationErrorResponse, conflictResponse } from '$lib/server/http';
import { getObraContext } from '$lib/server/auth';
import { stateAllowsRangeEditing } from '$lib/utils/range-consistency';

export const PATCH: RequestHandler = async ({ locals, params, request }) => {
	const { estadoTerm } = await getObraContext({ locals }, params.id, { requireEdit: true });
	if (!stateAllowsRangeEditing(estadoTerm)) {
		return conflictResponse('Mueve la obra a borrador antes de editar sus rangos.');
	}
	const body = await request.json().catch(() => ({}));
	const parsed = jornadaInputSchema.safeParse(body);
	if (!parsed.success) {
		return validationErrorResponse(parsed.error);
	}

	const { data: current } = await locals.supabase
		.from('jornadas')
		.select('*')
		.eq('jornada_id', params.jornadaId)
		.eq('obra_id', params.id)
		.single();

	if (!current) {
		return json({ error: 'not_found', message: 'Jornada no encontrada' }, { status: 404 });
	}

	const { data, error } = await locals.supabase
		.from('jornadas')
		.update(parsed.data)
		.eq('jornada_id', params.jornadaId)
		.eq('obra_id', params.id)
		.select('*')
		.single();

	if (error || !data) {
		return json(
			{ error: 'db_error', message: error?.message ?? 'No se pudo actualizar la jornada' },
			{ status: 500 }
		);
	}

	const estructura = await loadCuadrosDeObra(locals.supabase, params.id);
	if (estructura.error) return json({ error: 'db_error', message: estructura.error.message }, { status: 500 });

	return json({ jornada: data, cuadros: estructura.cuadros });
};

export const DELETE: RequestHandler = async ({ locals, params }) => {
	const { estadoTerm } = await getObraContext({ locals }, params.id, { requireEdit: true });
	if (!stateAllowsRangeEditing(estadoTerm)) {
		return conflictResponse('Mueve la obra a borrador antes de editar sus rangos.');
	}

	const { data: jornada } = await locals.supabase
		.from('jornadas')
		.select('jornada_id')
		.eq('jornada_id', params.jornadaId)
		.eq('obra_id', params.id)
		.single();

	if (!jornada) {
		return json({ error: 'not_found', message: 'Jornada no encontrada' }, { status: 404 });
	}

	const { error } = await locals.supabase
		.from('jornadas')
		.delete()
		.eq('jornada_id', params.jornadaId)
		.eq('obra_id', params.id);

	if (error) {
		return json(
			{ error: 'db_error', message: error.message ?? 'No se pudo eliminar la jornada' },
			{ status: 500 }
		);
	}

	const estructura = await loadCuadrosDeObra(locals.supabase, params.id);
	if (estructura.error) return json({ error: 'db_error', message: estructura.error.message }, { status: 500 });

	return json({ ok: true, cuadros: estructura.cuadros });
};
