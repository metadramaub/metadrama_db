/** Durante el despliegue, las dos versiones de la vista pueden responder. */
export const TIPOS_FICHA_NORMAL = ['normal', 'completa'] as const;

export function normalizarTipoFicha(tipo: string | null | undefined) {
	if (tipo === 'completa') return 'normal';
	if (tipo === 'minima') return 'basica';
	return tipo;
}

export function esFichaBasica(obra: object): boolean {
	return 'tipo_ficha' in obra && (obra.tipo_ficha === 'basica' || obra.tipo_ficha === 'minima');
}

export function esObraSinFicha(obra: object): boolean {
	return 'tipo_ficha' in obra && obra.tipo_ficha === 'sin_ficha';
}

export function requiereInicioNormal(obra: object): boolean {
	return 'tipo_ficha' in obra && typeof obra.tipo_ficha === 'string'
		&& normalizarTipoFicha(obra.tipo_ficha) === 'normal'
		&& 'procedencia_registro' in obra && obra.procedencia_registro === 'nuevo'
		&& 'inicio_elaboracion' in obra && !obra.inicio_elaboracion;
}
