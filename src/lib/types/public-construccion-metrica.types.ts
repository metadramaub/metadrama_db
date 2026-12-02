/** El padre es un índice (desde cero) en esta secuencia. El id enlaza respuestas ya publicadas. */
export type PublicUnidadMetrica = [
	inicio: number,
	fin: number,
	padre: number | null,
	seccion: string | null,
	arquitectura: string | null,
	id: string | null
];

interface PublicEleccionConstruccion {
	unidad?: string;
	seccion?: string;
	posicion?: number;
	patron?: string;
	texto?: string;
}

export interface PublicMedidaConstruccion extends PublicEleccionConstruccion {
	silabas?: number;
}

export interface PublicConstruccionMetrica {
	unidades?: PublicUnidadMetrica[];
	medidas?: PublicMedidaConstruccion[];
	repeticiones?: PublicEleccionConstruccion[];
}

interface PublicBaseConstruccion {
	nombre: string;
	metro?: string;
	rima?: string;
	base_silabas?: number;
}

export interface PublicPatronMetro {
	tipo_secuencia: string;
	posiciones?: (number | null)[];
	medidas_admitidas?: number[];
}

export interface PublicPatronRima {
	tipo_secuencia: string;
	notacion?: string;
	enlaces?: [origen: number, destino: number, desplazamiento: number][];
	encadenamiento_interior?: boolean;
}

export interface PublicPatronRepeticion {
	nombre: string;
	tipo: string;
	materializa_seccion_id?: string;
	extension_desde_seccion_id?: string;
	posiciones?: {
		bloque: number;
		posicion: number;
		bloque_origen?: number;
		posicion_origen?: number;
		etiqueta?: string;
		condicion?: string;
	}[];
}

export interface PublicPatronesConstruccion {
	arquitecturas?: Record<string, PublicBaseConstruccion & {
		forma: string;
		slug: string;
		forma_slug: string;
		longitud?: number;
		remate_versos?: number;
		repeticiones?: string[];
	}>;
	secciones?: Record<string, PublicBaseConstruccion & {
		tipo: string;
		padre?: string;
		arquitectura?: string;
	}>;
	metros?: Record<string, PublicPatronMetro>;
	rimas?: Record<string, PublicPatronRima>;
	variedades?: Record<string, PublicBaseConstruccion>;
	repeticiones?: Record<string, PublicPatronRepeticion>;
}
