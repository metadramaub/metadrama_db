import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { canStartComplete, requireEditorProfile } from '$lib/server/auth';
import { modeloEditorialActivo } from '$lib/server/modelo-obras';
import { cargarModoEncargo, getObraOrFail } from '$lib/server/obras';
import { requiereInicioNormal } from '$lib/importador-metrico/tipo-ficha';
import { z } from 'zod';

export const POST: RequestHandler = async ({ locals, params }) => {
	const profile = await requireEditorProfile({ locals });
	if (!modeloEditorialActivo()) throw error(503, 'El nuevo modelo editorial aún no está activado.');
	if (!z.string().uuid().safeParse(params.id).success) throw error(400, 'Obra inválida.');
	const obra = await getObraOrFail(locals.supabase, params.id);
	let respuesta;
	if (obra.importacion_id && requiereInicioNormal(obra)) {
		if (!canStartComplete(profile, obra)) throw error(403, 'Solo el editor responsable o Admin/IP pueden iniciar la edición.');
		const reutilizar = await cargarModoEncargo(locals.supabase, obra.obra_id);
		if (reutilizar === null) {
			return json({
				message: 'El encargo aún está pendiente de preparación.',
				preparar: ['admin', 'ip'].includes(profile.roleTerm) && Boolean(obra.editor_asignado)
			}, { status: 409 });
		}
		respuesta = await locals.supabase.rpc('iniciar_completa_desde_basica', {
			p_obra: obra.obra_id, p_reutilizar: reutilizar, p_edicion: null
		});
	} else {
		respuesta = await locals.supabase.rpc('iniciar_ficha_completa', {
			p_obra: obra.obra_id, p_iniciar: true
		});
	}
	if (respuesta.error) {
		const { code, message } = respuesta.error;
		const status = code === '42501' ? 403 : ['22023', '23514'].includes(code) ? 409 : 500;
		throw error(status, message.replaceAll('la ficha básica', 'la anotación previa'));
	}
	return json({ ok: true });
};
