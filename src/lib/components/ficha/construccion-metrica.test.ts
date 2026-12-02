import { describe, expect, it } from 'vitest';
import type { PublicFichaSecuencia, PublicFichaEsquemaRima } from '$lib/types/public-ficha.types';
import type { PublicPatronesConstruccion, PublicUnidadMetrica } from '$lib/types/public-construccion-metrica.types';
import { construirSecuenciaPublica } from './construccion-metrica';

function secuencia(p: Partial<PublicFichaSecuencia> = {}): PublicFichaSecuencia {
	return {
		secuencia_id: 's', v_ini: 1, v_fin: 5, n_versos: 5,
		forma_nombre: 'Quintilla', forma_slug: 'quintilla', tipo_forma: 'forma_espanola',
		arquitectura_id: 'a', arquitectura_slug: 'octosilabica', arquitectura_nombre: 'Octosílaba',
		nivel_estructural: 'estrofa', inaugura_espacio: null, versos_partidos: null,
		generos_intervinientes: null, intervencion_figuras_donaire: null,
		intervencion_personajes_sobrenaturales: null, evento_sobrenatural: null, sinopsis: null,
		jornada_id: null, jornada_num: null, cuadro_id: null, cuadro_num: null, cuadro_continua: null,
		construccion: {}, caracterizaciones_rango: [],
		esquemas_rima: [], rasgos: [], metros: [], variedades: [], desviaciones: [],
		...p
	};
}

function rima(notacion: string, unidad: string | null = null, seccion: string | null = null): PublicFichaEsquemaRima {
	return {
		notacion, realizacion_id: unidad, seccion_id: seccion,
		posicion_unidad: null, realizacion_seccion_id: null, seccion_nombre: null
	} as PublicFichaEsquemaRima;
}

function unidad(inicio: number, fin: number, id: string | null = null, padre: number | null = null,
	seccion: string | null = null): PublicUnidadMetrica {
	return [inicio, fin, padre, seccion, null, id];
}

const base: PublicPatronesConstruccion = {
	arquitecturas: {
		a: { forma: 'Quintilla', forma_slug: 'quintilla', nombre: 'Octosílaba', slug: 'octosilabica',
			longitud: 5, base_silabas: 8 }
	}
};

describe('construcción métrica en la ficha', () => {
	it('lee las quintillas de Adonis y Venus por unidades, con su elección y la medida común', () => {
		const resultado = construirSecuenciaPublica(secuencia({
			v_fin: 10,
			construccion: { unidades: [unidad(1, 5, '1'), unidad(6, 10, '2')] },
			esquemas_rima: [rima('aabba', '2'), rima('ababa', '1')]
		}), base);
		expect(resultado?.filas.map((f) => [f.nombre, f.notacion])).toEqual([
			['Quintilla 1', '8a 8b 8a 8b 8a'], ['Quintilla 2', '8a 8a 8b 8b 8a']
		]);
	});

	it('conserva estancias de patrón fijo sin respuestas y las partes que contienen', () => {
		const arquitectura = {
			forma: 'Canción petrarquista', forma_slug: 'cancion', nombre: 'Regular', slug: 'regular', metro: 'm'
		};
		const resultado = construirSecuenciaPublica(secuencia({
			v_ini: 86, v_fin: 111,
			construccion: { unidades: [
				unidad(86, 111), unidad(86, 98, null, 0, 'estancia'), unidad(86, 91, null, 1, 'fronte'),
				unidad(99, 111, null, 0, 'estancia'), unidad(99, 104, null, 3, 'fronte')
			] }
		}), {
			arquitecturas: { a: arquitectura },
			secciones: { estancia: { nombre: 'Estancia', tipo: 'estancia', metro: 'm', rima: 'r' },
				fronte: { nombre: 'Fronte', tipo: 'fronte' } },
			metros: { m: { tipo_secuencia: 'secuencia', posiciones: [7, 7, 11, 7, 7, 11, 7, 7, 7, 7, 11, 7, 11] } },
			rimas: { r: { tipo_secuencia: 'secuencia', notacion: 'abCabC:cdeeDfF' } }
		});
		expect(resultado?.filas.map((f) => [f.v_ini, f.v_fin, f.partes[0].nombre])).toEqual([
			[86, 98, 'Fronte'], [99, 111, 'Fronte']
		]);
		expect(resultado?.patrones).toEqual([{
			notacion: '7a 7b 11C 7a 7b 11C | 7c 7d 7e 7e 11D 7f 11F', cantidad: 2, datos: []
		}]);
		expect(resultado?.unidadContada).toBe('estancia');
	});

	it('resume una serie de quintillas por sus patrones y conserva el orden de cada estrofa', () => {
		const esquemas = ['ababa', 'aabba', 'ababa', 'ababa', 'aabba', 'ababa', 'aabba', 'aabba', 'ababa'];
		const resultado = construirSecuenciaPublica(secuencia({
			v_fin: 45,
			construccion: { unidades: esquemas.map((_, i) => unidad(i * 5 + 1, i * 5 + 5, String(i))) },
			esquemas_rima: esquemas.map((notacion, i) => rima(notacion, String(i)))
		}), base);
		expect(resultado?.patrones.map((p) => [p.notacion, p.cantidad])).toEqual([
			['8a 8b 8a 8b 8a', 5], ['8a 8a 8b 8b 8a', 4]
		]);
		expect(resultado?.filas.map((f) => f.notacion?.replace(/[\d ]/gu, ''))).toEqual(esquemas);
	});

	it('presenta una sola asonancia y un ciclo breve para una tirada regular', () => {
		const romance: PublicPatronesConstruccion = {
			arquitecturas: { a: { forma: 'Romance', forma_slug: 'romance', nombre: 'Octosílabo',
				slug: 'octosilabo', base_silabas: 8, rima: 'r' } },
			rimas: { r: { tipo_secuencia: 'ciclo', notacion: '[-a]…' } }
		};
		const resultado = construirSecuenciaPublica(secuencia({
			v_fin: 40,
			esquemas_rima: [rima('[-a]… · asonante')],
			rasgos: [{ eleccion_id: 'asonancia-romance', realizacion_id: null, rasgo_slug: 'vocales_asonancia',
				valor_nombre: 'e-a' } as PublicFichaSecuencia['rasgos'][number]]
		}), romance);
		expect(resultado?.datos).toEqual(['8 sílabas por verso', 'Asonancia e-a']);
		expect(resultado?.asonanciasMostradas.has('asonancia-romance')).toBe(true);
		expect(resultado?.cicloTirada).toBe('– a');
		expect(resultado?.notacionTirada).toBeNull();
	});

	it('reparte una elección de sección entre los cuartetos del soneto correspondiente', () => {
		const resultado = construirSecuenciaPublica(secuencia({
			forma_nombre: 'Soneto', v_fin: 14,
			construccion: { unidades: [
				unidad(1, 14, 's1'), unidad(1, 4, null, 0, 'c'), unidad(5, 8, null, 0, 'c'),
				unidad(9, 11, null, 0, 't'), unidad(12, 14, null, 0, 't')
			] },
			esquemas_rima: [rima('ABBA ABBA', 's1', 'c'), rima('CDE CDE', 's1', 't')]
		}), { arquitecturas: { a: { forma: 'Soneto', forma_slug: 'soneto', nombre: 'Endecasílabo',
			slug: 'endecaslabico', longitud: 14, metro: 'm' } },
			secciones: { c: { nombre: 'Cuartetos', tipo: 'cuarteto' }, t: { nombre: 'Tercetos', tipo: 'terceto' } },
			metros: { m: { tipo_secuencia: 'ciclo', posiciones: [11] } }
		});
		expect(resultado?.filas[0].partes.map((f) => f.notacion)).toEqual([
			'11A 11B 11B 11A', '11A 11B 11B 11A', '11C 11D 11E', '11C 11D 11E'
		]);
	});

	it('une la medida escrita y la rima de un tramo irregular', () => {
		const resultado = construirSecuenciaPublica(secuencia({
			v_fin: 2, construccion: { medidas: [{ texto: '8 7' }] }, esquemas_rima: [rima('aa')]
		}), {});
		expect(resultado?.notacionTirada).toBe('8a 7a');
	});

	const seguidilla: PublicPatronesConstruccion = {
		arquitecturas: { a: { forma: 'Seguidilla', forma_slug: 'seguidilla', nombre: 'Simple', slug: 'simple',
			longitud: 4, metro: 'm', rima: 'r' } },
		metros: { m: { tipo_secuencia: 'ciclo', posiciones: [7, 5] } },
		rimas: { r: { tipo_secuencia: 'secuencia', notacion: '-a-a' } }
	};

	it('distingue cuatro posiciones del patrón de los cinco versos del pasaje de Triunfos', () => {
		const resultado = construirSecuenciaPublica(secuencia({
			v_ini: 2897, v_fin: 2901,
			construccion: { unidades: [unidad(2897, 2900)] },
			desviaciones: [{
				v_ini: 2901, v_fin: 2901, dimension: 'estructura', relacion_norma: 'sobra', observaciones: null,
				versos_adicionales: [{ verso: 2901, silabas: 5, rima: 'a', unidad_rima: 2897 }]
			}],
			caracterizaciones_rango: [{ v_ini: 2901, v_fin: 2901, tipo_caracterizacion_rango_term: 'repeticion',
				observaciones: null } as PublicFichaSecuencia['caracterizaciones_rango'][number]]
		}), seguidilla);
		expect(resultado?.filas[0]).toMatchObject({
			v_fin: 2901, notacion: '7– 5a 7– 5a 5a',
			marcas: [{ v_ini: 2901, v_fin: 2901, texto: 'Verso adicional' },
				{ v_ini: 2901, v_fin: 2901, texto: 'Repetición textual' }]
		});
	});

	it('aplica las posiciones registradas de la media seguidilla', () => {
		const resultado = construirSecuenciaPublica(secuencia({
			v_ini: 886, v_fin: 887,
			desviaciones: [{ v_ini: 886, v_fin: 887, dimension: 'estructura', relacion_norma: 'extension_excepcional',
				tratamiento_extension: 'fragmento_patron', posiciones_del_patron: [3, 4], observaciones: null }]
		}), seguidilla);
		expect(resultado?.filas[0]).toMatchObject({ notacion: '7– 5a', datos: ['Posiciones del patrón: 3, 4'] });
	});

	it('recupera la medida elegida de un pareado y la medida anotada del verso adicional', () => {
		const resultado = construirSecuenciaPublica(secuencia({
			v_ini: 2902, v_fin: 2904,
			construccion: { unidades: [unidad(2902, 2903, 'p')], medidas: [{ unidad: 'p', silabas: 6 }] },
			esquemas_rima: [rima('aa', 'p')],
			desviaciones: [{
				v_ini: 2904, v_fin: 2904, dimension: 'estructura', relacion_norma: 'extension_excepcional',
				tratamiento_extension: 'continuar_patron', observaciones: null,
				versos_adicionales: [{ verso: 2904, silabas: 6, rima: 'a', unidad_rima: 2902 }]
			}]
		}), {
			arquitecturas: { a: { forma: 'Pareado', forma_slug: 'pareado', nombre: 'Libre',
				slug: 'libre', longitud: 2 } }
		});
		expect(resultado?.filas[0]).toMatchObject({ notacion: '6a 6a 6a', v_fin: 2904 });
	});

	it('conserva la rima observada y los sueltos en el contexto de la norma', () => {
		const resultado = construirSecuenciaPublica(secuencia({
			v_fin: 4, construccion: { unidades: [unidad(1, 4)] },
			desviaciones: [{ v_ini: 2, v_fin: 3, dimension: 'rima', relacion_norma: 'otra',
				notacion_rima_observada: 'b-', observaciones: null }]
		}), seguidilla);
		expect(resultado?.filas[0].notacion).toBe('7– 5b 7– 5a');
	});
});
