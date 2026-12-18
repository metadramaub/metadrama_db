import { json } from '@sveltejs/kit';
import { z } from 'zod';
import { requireEditorProfile } from '$lib/server/auth';
import { getSupabaseAdmin } from '$lib/server/supabase-admin';
import type { RelacionesEditoriales } from '$lib/types/relaciones.types';
import { validationErrorResponse } from '$lib/server/http';
import type { RequestHandler } from './$types';

const uuid = z.string().uuid();
const enteroPositivo = z.number().int().positive().max(2147483647).nullable();
const revision = { relacion_id: uuid, actualizado_en: z.string().datetime({ offset: true }) };
const guardar = z.object({
	accion: z.literal('guardar'),
	obra_origen_id: uuid,
	relacion_id: uuid.optional(),
	actualizado_en: revision.actualizado_en.optional(),
	otra_obra_id: uuid.nullable(),
	referencia_obra: z.string().trim().max(2000).nullable(),
	origen_acompana: z.boolean(),
	posicion: z.enum(['antes', 'entre_jornadas', 'al_final']),
	jornada: enteroPositivo,
	orden: enteroPositivo,
	fuente: z.string().max(20000).refine((value) => Boolean(value.trim()), 'Indica la fuente de la relación.')
}).superRefine((datos, ctx) => {
	if (!datos.otra_obra_id && !datos.referencia_obra)
		ctx.addIssue({ code: 'custom', path: ['referencia_obra'], message: 'Selecciona la otra obra o escribe su título.' });
	if (datos.otra_obra_id === datos.obra_origen_id)
		ctx.addIssue({ code: 'custom', path: ['otra_obra_id'], message: 'Selecciona una obra distinta.' });
	if ((datos.posicion === 'entre_jornadas') !== (datos.jornada !== null))
		ctx.addIssue({ code: 'custom', path: ['jornada'], message: 'Indica el número de jornada si la posición es entre jornadas.' });
	if (datos.relacion_id && !datos.actualizado_en)
		ctx.addIssue({ code: 'custom', path: ['actualizado_en'], message: 'Vuelve a abrir el aviso antes de editarlo.' });
});
const accion = z.union([
	guardar,
	z.object({ accion: z.enum(['aprobar', 'retirar', 'eliminar']), ...revision })
]);

function falloSql(error: { code: string; message: string }) {
	const estados: Record<string, number> = {
		'42501': 403, P0002: 404, PT409: 409, '40001': 409, '23505': 409, '23514': 422,
		'23503': 409, '23502': 422, '22023': 400, '22P02': 400
	};
	const status = estados[error.code] ?? 500;
	return json({
		message: status === 500 ? 'No se pudieron gestionar las relaciones.' : error.message
	}, { status });
}

async function responderPanel(panel: RelacionesEditoriales, rol: string) {
	// Solo se consultan los avisos que la RPC ya autorizó en esta sesión.
	if (panel.gestor && (rol === 'admin' || rol === 'ip') && panel.relaciones.length) {
		const { data, error } = await getSupabaseAdmin()
			.from('relaciones_obras')
			.select('relacion_id, editor:editores!relaciones_obras_registrado_por_fkey(nombre_completo), gestor:editores!relaciones_obras_aprobado_por_fkey(nombre_completo)')
			.in('relacion_id', panel.relaciones.map((r) => r.relacion_id));
		if (error) return falloSql(error);
		const responsables = new Map(data.map((r) => [r.relacion_id, r]));
		for (const r of panel.relaciones) {
			const registro = responsables.get(r.relacion_id);
			r.registrado_por_nombre = registro?.editor?.nombre_completo ?? null;
			r.aprobado_por_nombre = registro?.gestor?.nombre_completo ?? null;
		}
	}
	return json(panel, { headers: { 'Cache-Control': 'private, no-store' } });
}

export const GET: RequestHandler = async ({ locals, url }) => {
	const profile = await requireEditorProfile({ locals });
	const obra = uuid.nullable().safeParse(url.searchParams.get('obra'));
	if (!obra.success) return json({ message: 'Obra inválida.' }, { status: 400 });
	const aviso = url.searchParams.get('aviso');
	if (aviso !== null) {
		if (!uuid.safeParse(aviso).success) return json({ message: 'Aviso inválido.' }, { status: 400 });
		const { data, error } = await locals.supabase.rpc('gestionar_listado_relaciones', {
			p_vista: 'aviso', p_id: aviso
		});
		return error ? falloSql(error) : responderPanel({
			gestor: true, puede_proponer: false, relaciones: [data as RelacionesEditoriales['relaciones'][number]]
		}, profile.roleTerm);
	}
	const texto = url.searchParams.get('buscar');
	if (texto !== null) {
		if (!obra.data || texto.length > 200) return json({ message: 'Búsqueda inválida.' }, { status: 400 });
		const { data, error } = await locals.supabase.rpc('buscar_obras_para_relacion', {
			p_obra: obra.data, p_texto: texto
		});
		return error ? falloSql(error) : json(data);
	}
	if (!obra.data) return json({ message: 'Indica la obra que quieres consultar.' }, { status: 400 });
	const { data, error } = await locals.supabase.rpc('listar_relaciones_editoriales', { p_obra: obra.data });
	return error ? falloSql(error) : responderPanel(data as RelacionesEditoriales, profile.roleTerm);
};

export const POST: RequestHandler = async ({ locals, request }) => {
	await requireEditorProfile({ locals });
	const parsed = accion.safeParse(await request.json().catch(() => null));
	if (!parsed.success) return validationErrorResponse(parsed.error);
	const { accion: p_accion, ...p_datos } = parsed.data;
	const { data, error } = await locals.supabase.rpc('mutar_relacion_obra', { p_accion, p_datos });
	return error ? falloSql(error) : json(data);
};
