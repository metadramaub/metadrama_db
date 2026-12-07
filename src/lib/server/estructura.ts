import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '$lib/types/database-client.types';
import { loadCuadrosDeObra } from './cuadros';

export async function loadEstructuraDeObra(supabase: SupabaseClient<Database>, obraId: string) {
	const [jornadas, cuadros] = await Promise.all([
		supabase.from('jornadas').select('*').eq('obra_id', obraId).order('jornada_num'),
		loadCuadrosDeObra(supabase, obraId)
	]);

	return {
		jornadas: jornadas.data ?? [],
		cuadros: cuadros.cuadros,
		error: jornadas.error ?? cuadros.error
	};
}
