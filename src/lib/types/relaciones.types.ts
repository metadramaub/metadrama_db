export type PosicionRelacion = 'antes' | 'entre_jornadas' | 'al_final';

export type RelacionEditorial = {
	relacion_id: string;
	obra_origen_id: string | null;
	obra_origen_titulo: string | null;
	otra_obra_id: string | null;
	otra_obra_titulo: string | null;
	referencia_obra: string | null;
	origen_acompana: boolean;
	posicion: PosicionRelacion;
	jornada: number | null;
	orden: number | null;
	fuente: string;
	creado_en: string;
	registrado_por_nombre?: string | null;
	aprobado_por_nombre?: string | null;
	aprobado_en: string | null;
	actualizado_en: string;
	puede_editar: boolean;
};

export type RelacionesEditoriales = {
	gestor: boolean;
	puede_proponer: boolean;
	relaciones: RelacionEditorial[];
};

export type ObraCandidataRelacion = {
	obra_id: string;
	titulo: string;
	autores: string[];
	genero: string | null;
};

export type RelacionPublica = Pick<RelacionEditorial, 'posicion' | 'jornada' | 'orden' | 'fuente'> & {
	titulo: string;
	slug: string;
	es_obra_principal: boolean;
};

export const RELACIONES_OBRAS_PATH = '/dashboard/obras/relaciones';

export type FilaRelacionGestion = Pick<RelacionEditorial, 'relacion_id' | 'posicion' | 'jornada' | 'orden'> & {
	principal_id: string | null;
	principal: string;
	pieza_id: string | null;
	pieza: string;
	identificada: boolean;
};

export type ConjuntoRelacionGestion = {
	principal_id: string;
	principal: string;
	piezas: number;
	encontradas: number;
};

export type ListadoRelacionGestion = {
	total: number;
	pagina: number;
	tamano: number;
	titulo: string | null;
	filas: (FilaRelacionGestion | ConjuntoRelacionGestion)[];
};

export function etiquetaPosicion(posicion: PosicionRelacion, jornada: number | null) {
	if (posicion === 'entre_jornadas') return `Después de la jornada ${jornada}`;
	return posicion === 'antes' ? 'Antes' : 'Al final';
}

export function frasePosicionRelacion({ posicion, jornada }: Pick<RelacionEditorial, 'posicion' | 'jornada'>) {
	if (posicion === 'antes') return 'antes de';
	if (posicion === 'al_final') return 'al final de';
	return jornada === null ? 'entre jornadas de' : `entre las jornadas ${jornada} y ${jornada + 1} de`;
}

export function compararPosiciones(
	a: Pick<RelacionEditorial, 'posicion' | 'jornada' | 'orden'>,
	b: Pick<RelacionEditorial, 'posicion' | 'jornada' | 'orden'>
) {
	const posiciones = ['antes', 'entre_jornadas', 'al_final'];
	return posiciones.indexOf(a.posicion) - posiciones.indexOf(b.posicion)
		|| (a.jornada ?? 0) - (b.jornada ?? 0)
		|| (a.orden ?? Infinity) - (b.orden ?? Infinity)
		|| 0;
}
