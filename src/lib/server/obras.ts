import type { ObraEditorial } from '$lib/types/obra-editorial.types';
import { relacionObras } from '$lib/server/modelo-obras';
import { error } from '@sveltejs/kit';
import type { SupabaseClient } from '@supabase/supabase-js';
import { countAutoriaGroupsWithProposals } from '$lib/server/autoria';
import { loadInternalVocabulario } from '$lib/server/catalogos-internos';
import type { Database } from '$lib/types/database-client.types';

export async function getEstadoTerm(
	supabase: SupabaseClient<Database>,
	estadoId: string
): Promise<string> {
	const estados = await loadInternalVocabulario(supabase, ['estado']);
	const estado = estados.find((item) => item.termino_id === estadoId);

	return (estado?.termino ?? 'borrador').trim().toLowerCase();
}

export async function getObraOrFail(
	supabase: SupabaseClient<Database>,
	obraId: string
): Promise<ObraEditorial> {
	const { data, error: obraError } = await supabase
		.from(relacionObras())
		.select('*')
		.eq('obra_id', obraId)
		.single();
	const obra = (data ?? null) as ObraEditorial | null;
	if (obraError || !obra) {
		throw error(404, 'Obra no encontrada');
	}
	return obra;
}

export async function cargarModoEncargo(supabase: SupabaseClient<Database>, obraId: string) {
	const { data, error: encargoError } = await supabase
		.from('fichas_completas')
		.select('reutilizar_anotacion_previa')
		.eq('obra_id', obraId)
		.single();
	if (encargoError) throw error(503, 'No se pudo consultar el punto de partida del encargo.');
	return data.reutilizar_anotacion_previa;
}

export async function computeObraProgress(
	supabase: SupabaseClient<Database>,
	obra: ObraEditorial
) {
	const flags = {
		datos: Boolean(obra.titulo?.trim() && obra.genero_id && obra.edicion?.trim()),
		estructura: false,
		secuencias: false,
		autoria: false,
		observaciones: Boolean((obra.observaciones ?? '').trim().length > 100),
		bibliografia: Boolean((obra.bibliografia ?? '').trim().length > 0)
	};

	const jornadasResp = await supabase
		.from('jornadas')
		.select('jornada_id')
		.eq('obra_id', obra.obra_id);
	const secuenciasResp = await supabase
		.from('secuencias_metricas')
		.select('secuencia_id', { count: 'exact', head: true })
		.eq('obra_id', obra.obra_id);
	const jornadaIds = (jornadasResp.data ?? []).map((row) => row.jornada_id);
	const autoriaGroupCount = await countAutoriaGroupsWithProposals(
		supabase,
		obra.obra_id,
		jornadaIds
	);

	flags.estructura = jornadaIds.length > 0;
	flags.secuencias = (secuenciasResp.count ?? 0) > 0;
	flags.autoria = autoriaGroupCount > 0;

	const values = Object.values(flags);
	const completed = values.filter(Boolean).length;
	return Math.round((completed / values.length) * 100);
}
