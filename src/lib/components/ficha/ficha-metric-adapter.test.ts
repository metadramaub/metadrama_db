import { describe, expect, it } from 'vitest';
import type { PublicFichaEsquemaRima, PublicFichaSecuencia } from '$lib/types/public-ficha.types';
import { secuenciaToSchemeEntry } from './ficha-metric-adapter';

const contexto = {
	eleccion_id: 'rima',
	realizacion_id: null,
	realizacion_padre_id: null,
	realizacion_orden: null,
	realizacion_v_ini: null,
	realizacion_v_fin: null,
	realizacion_seccion_id: null,
	realizacion_seccion_nombre: null,
	realizacion_seccion_tipo: null,
	realizacion_seccion_orden: null,
	realizacion_seccion_repeticiones_min: null,
	realizacion_seccion_repeticiones_max: null,
	realizacion_seccion_arquitectura_referenciada_id: null,
	seccion_id: null,
	seccion_nombre: null,
	seccion_orden: null,
	observaciones: null
};

const quintillas: PublicFichaSecuencia = {
	secuencia_id: 'secuencia',
	v_ini: 1,
	v_fin: 15,
	n_versos: 15,
	forma_nombre: 'Quintilla',
	forma_slug: 'quintilla',
	tipo_forma: null,
	arquitectura_id: 'octosilabica',
	arquitectura_slug: 'octosilabica',
	arquitectura_nombre: 'Octosílaba consonante',
	nivel_estructural: 'estrofa',
	inaugura_espacio: null,
	versos_partidos: null,
	generos_intervinientes: null,
	intervencion_figuras_donaire: null,
	intervencion_personajes_sobrenaturales: null,
	evento_sobrenatural: null,
	sinopsis: null,
	jornada_id: null,
	jornada_num: null,
	cuadro_id: null,
	cuadro_num: null,
	cuadro_continua: null,
	caracterizaciones_rango: [],
	esquemas_rima: [],
	rasgos: [],
	metros: [],
	variedades: [],
	desviaciones: []
};

function esquema(v_ini: number, notacion: string): PublicFichaEsquemaRima {
	return {
		...contexto,
		esquema_rima_id: notacion,
		nombre: notacion,
		notacion,
		posicion_unidad: null,
		realizacion_id: `estrofa-${v_ini}`,
		realizacion_v_ini: v_ini,
		realizacion_v_fin: v_ini + 4
	};
}

describe('secuenciaToSchemeEntry', () => {
	it('muestra la arquitectura si hay varias en el catálogo, incluso si solo consta una en la obra', () => {
		expect(secuenciaToSchemeEntry(quintillas, { quintilla: 3 }).arquitectura)
			.toBe('Octosílaba consonante');
		expect(secuenciaToSchemeEntry(quintillas, { quintilla: 1 }).arquitectura).toBeNull();
	});

	it('mantiene el recuento de un esquema minoritario', () => {
		const entrada = secuenciaToSchemeEntry({
			...quintillas,
			esquemas_rima: [esquema(1, 'ababa'), esquema(6, 'ababa'), esquema(11, 'aabba')]
		});
		expect(entrada.rima).toMatchObject({
			tipo: 'esquemas',
			mostrarCantidades: true,
			patrones: [{ label: 'ababa', cantidad: 2 }, { label: 'aabba', cantidad: 1 }]
		});
	});

	it('omite el recuento del patrón uniforme si cubre toda la secuencia', () => {
		const dosQuintillas = [esquema(1, 'ababa'), esquema(6, 'ababa')];
		expect(secuenciaToSchemeEntry({
			...quintillas, esquemas_rima: dosQuintillas
		}).rima).toMatchObject({ mostrarCantidades: true });
		expect(secuenciaToSchemeEntry({
			...quintillas, esquemas_rima: [...dosQuintillas, esquema(11, 'ababa')]
		}).rima).toMatchObject({ mostrarCantidades: false });
	});

	it('proyecta la asonancia de la tirada y deja las rimas de sección en el detalle', () => {
		const asonancia = {
			...contexto,
			rasgo_slug: 'vocales_asonancia',
			rasgo_nombre: 'Vocales de la asonancia',
			valor_slug: 'e-a',
			valor_nombre: 'e-a'
		};
		expect(secuenciaToSchemeEntry({
			...quintillas,
			nivel_estructural: 'serie',
			rasgos: [asonancia]
		}).rima).toEqual({ tipo: 'asonancia', vocales: 'e-a' });
		expect(secuenciaToSchemeEntry({
			...quintillas,
			nivel_estructural: 'composicion',
			esquemas_rima: [{ ...esquema(1, 'a-a'), seccion_id: 'estribillo' }],
			rasgos: [asonancia]
		}).rima).toBeNull();
		expect(secuenciaToSchemeEntry({
			...quintillas,
			esquemas_rima: [{ ...esquema(1, 'a-a'), seccion_id: 'estribillo' }],
			rasgos: [{ ...asonancia, seccion_id: 'estribillo' }]
		}).rima).toBeNull();
	});
});
