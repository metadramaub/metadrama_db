import { error } from '@sveltejs/kit';
import { TIPOS_FICHA_NORMAL } from '$lib/importador-metrico/tipo-ficha';
import type { PageServerLoad } from './$types';
import { getAssignedEditorObras, getNotifications, getPublishedAssignedSummary } from '$lib/server/dashboard';
import { getInformesVisibles } from '$lib/server/migracion-informes';
import { relacionObras } from '$lib/server/modelo-obras';
import { loadInternalVocabulario } from '$lib/server/catalogos-internos';
import { getSupabaseAdmin } from '$lib/server/supabase-admin';

export const load: PageServerLoad = async ({ locals, parent, depends }) => {
	depends('dashboard:home');

	const { profile, importador } = await parent();
	const isAdminOrIp = ['admin', 'ip'].includes(profile.roleTerm);

	async function loadOverview() {
		const estados = await loadInternalVocabulario(locals.supabase, ['estado']);
		const listo = estados.find(({ termino }) => termino === 'listo_para_publicar')?.termino_id;
		const contar = () => locals.supabase.from(relacionObras()).select('obra_id', { count: 'exact', head: true });
		const publicado = estados.find(({ termino }) => termino === 'publicado')?.termino_id;
		const [sinFicha, basicas, normales, listas, publicadas] = await Promise.all([
			contar().eq('tipo_ficha', 'sin_ficha'),
			contar().eq('tipo_ficha', 'basica'),
			contar().in('tipo_ficha', TIPOS_FICHA_NORMAL),
			listo ? contar().in('tipo_ficha', TIPOS_FICHA_NORMAL).eq('estado', listo) : null,
			publicado ? contar().in('tipo_ficha', TIPOS_FICHA_NORMAL).eq('estado', publicado).eq('visible_publico', true) : null
		]);
		if ([sinFicha, basicas, normales, listas, publicadas].some((result) => result?.error)) {
			throw error(500, 'No se pudo cargar el resumen de obras.');
		}
		return {
			sinFicha: sinFicha.count ?? 0,
			basicas: basicas.count ?? 0,
			normales: normales.count ?? 0,
			listas: listas?.count ?? 0,
			publicadas: publicadas?.count ?? 0,
			estadoListo: listo
		};
	}

	async function loadProjectProgress() {
		try {
			// La consulta privilegiada devuelve solo recuentos. Las obras conservan su acceso habitual.
			const admin = getSupabaseAdmin();
			const estados = await loadInternalVocabulario(locals.supabase, ['estado']);
			const publicado = estados.find(({ termino }) => termino === 'publicado')?.termino_id;
			if (!publicado) return null;
			const contar = () => admin.from(relacionObras()).select('obra_id', { count: 'exact', head: true });
			const [encargosAbiertos, publicadas, corpus] = await Promise.all([
				contar().in('tipo_ficha', TIPOS_FICHA_NORMAL).not('editor_asignado', 'is', null).neq('estado', publicado),
				contar().in('tipo_ficha', TIPOS_FICHA_NORMAL).eq('estado', publicado).eq('visible_publico', true),
				admin.rpc('contar_obras_con_datos_metricos')
			]);
			if (encargosAbiertos.error || publicadas.error) return null;
			return {
				encargosAbiertos: encargosAbiertos.count ?? 0,
				publicadas: publicadas.count ?? 0,
				obrasConDatos: corpus.data
			};
		} catch {
			return null;
		}
	}

	const [overview, recentActivity, assignedEditorObras, publishedAssignedSummary, informesMigracion, projectProgress] = await Promise.all([
		isAdminOrIp ? loadOverview() : null,
		isAdminOrIp ? getNotifications(locals, profile, 7, 3, importador != null) : [],
		getAssignedEditorObras(locals, profile, true),
		getPublishedAssignedSummary(locals, profile),
		getInformesVisibles(locals.supabase, profile),
		isAdminOrIp ? null : loadProjectProgress()
	]);

	return { profile, overview, recentActivity, assignedEditorObras, publishedAssignedSummary, projectProgress, informesMigracion: informesMigracion.length };
};
