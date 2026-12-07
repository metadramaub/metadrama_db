import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '$lib/types/database-client.types';
import type { EditorCuadroRow } from '$lib/types/editor.types';

export async function loadCuadrosDeObra(supabase: SupabaseClient<Database>, obraId: string) {
	const { data, error } = await supabase
		.from('cuadros_estructura')
		.select('cuadro_id,obra_id,cuadro_num,jornada_id,v_ini,v_fin,created_at,updated_at')
		.eq('obra_id', obraId)
		.order('v_ini')
		.order('v_fin')
		.order('cuadro_id');
	return { cuadros: (data ?? []) as EditorCuadroRow[], error };
}
