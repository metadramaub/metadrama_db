import { describe, expect, it } from 'vitest';
import { errorDeRimaObservada, resolverRimaObservada, rimaAplicadaAlTramo, resumirRimaObservada } from './rima-observada';
import { notacionConVersosAdicionales } from './medida-observada';
import { errorDeVersosAdicionales, structuralAdditionCount, type TramoConVersosAdicionales } from './structural-additions';

const cierre = { dimension: 'rima', v_ini: 379, v_fin: 381, notacion_rima_observada: 'a–a' };

it('proyecta abba sobre los cuatro versos del patrón aunque la edición repita el segundo', () => {
	const rima = resolverRimaObservada(1, 5, 'abba', [{
		dimension: 'estructura', relacion_norma: 'extension_excepcional',
		tratamiento_extension: 'continuar_patron', v_ini: 3, v_fin: 3
	}]);
	expect([1, 2, 3, 4, 5].map((posicion) => rima.posicion(posicion).signo)).toEqual(['a', 'b', null, 'b', 'a']);
});

describe('rima observada por tramo', () => {
	it('lee cinco versos en Triunfos y conserva las cuatro posiciones del patrón de seguidilla', () => {
		const adicional: TramoConVersosAdicionales = {
			dimension: 'estructura', relacion_norma: 'extension_excepcional', tratamiento_extension: 'continuar_patron',
			v_ini: 2901, v_fin: 2901, versos_adicionales: [{ verso: 2901, silabas: 5, rima: 'a', unidad_rima: 2897 }]
		};
		const unidad = { v_ini: 2897, v_fin: 2900 };
		const rima = resolverRimaObservada(2897, 2901, '-a-a', [adicional], [unidad]);
		expect(notacionConVersosAdicionales(2897, 2901, [7, 5, 7, 5], [adicional], [], (v) => rima.posicion(v).signo))
			.toBe('7– 5a 7– 5a 5a');
		expect(structuralAdditionCount(2897, 2901, [adicional])).toBe(1);
		expect(resumirRimaObservada(rima, 2901)?.paresConsecutivos).toEqual([2901]);
		expect(errorDeVersosAdicionales([adicional], 2897, 2901, [unidad])).toBeNull();
	});

	it('mantiene la letra elegida sin confundir dos estrofas que usan la misma', () => {
		const unidades = [{ v_ini: 1, v_fin: 4, notacion: 'abba' }, { v_ini: 6, v_fin: 9, notacion: 'abba' }];
		const versos = { verso: 5, silabas: 8, rima: 'a', unidad_rima: 6 };
		const desviacion: TramoConVersosAdicionales = {
			dimension: 'estructura', relacion_norma: 'extension_excepcional', tratamiento_extension: 'continuar_patron',
			v_ini: 5, v_fin: 5, versos_adicionales: [versos]
		};
		const rima = resolverRimaObservada(1, 9, null, [desviacion], unidades);
		expect(resumirRimaObservada(rima, 9)?.paresConsecutivos).toEqual([6]);
		expect(errorDeVersosAdicionales([{ ...desviacion, versos_adicionales: [{ ...versos, unidad_rima: 4 }] }], 1, 9, unidades))
			.toContain('estrofa');
	});

	it('aplica una corrección sobre la forma integrada y conserva sus clases locales', () => {
		const quintilla = {
			dimension: 'estructura', relacion_norma: 'extension_excepcional', v_ini: 11, v_fin: 15,
			tratamiento_extension: 'otra_forma' as const, forma_del_tramo: { esquema: 'abbab' }
		};
		const rima = resolverRimaObservada(9, 17, '[-a]…', [
			quintilla, { dimension: 'rima', v_ini: 11, v_fin: 12, notacion_rima_observada: 'aa' }
		]);
		expect(rimaAplicadaAlTramo(rima, quintilla)).toBe('aabab');
		expect(rima.posicion(10).signo).toBe('a');
		expect(resumirRimaObservada(rima, 17)?.paresConsecutivos).toEqual([12]);
	});

	it('recupera un esquema observado catalogado y respeta una forma integrada sin esquema', () => {
		const tramo = { dimension: 'estructura', relacion_norma: 'extension_excepcional', v_ini: 11, v_fin: 15,
			tratamiento_extension: 'otra_forma' as const };
		const rima = resolverRimaObservada(9, 17, '[-a]…', [
			tramo, { dimension: 'rima', v_ini: 12, v_fin: 12, esquema_rima_observado: { notacion: 'a' } }
		]);
		expect(rimaAplicadaAlTramo(rima, tramo)).toBe('?a???');
		expect(rima.posicion(14).signo).toBeNull();
	});
	it('corrige el cierre del romance y encuentra el par rimado al cruzar el límite del tramo', () => {
		const rima = resolverRimaObservada(343, 381, '[-a]…', [cierre]);
		expect([378, 379, 380, 381].map((verso) => rima.posicion(verso).signo)).toEqual(['a', 'a', '-', 'a']);
		expect(resumirRimaObservada(rima, 381)).toEqual({ paresConsecutivos: [379], ultimoVersoRimado: true });
	});

	it('conserva la identidad de cada letra y desconoce el contexto cuando la norma es indeterminada', () => {
		const rima = resolverRimaObservada(343, 381, null, [{ ...cierre, notacion_rima_observada: 'B-b' }]);
		expect(rima.posicion(378).signo).toBeNull();
		expect(rima.posicion(379).signo).toBe('B');
		expect(resumirRimaObservada(rima, 381)?.paresConsecutivos).toEqual([]);
	});

	it('admite una sola posición, también suelta, y avisa si hay dos observaciones sobre el mismo verso', () => {
		const final = { ...cierre, v_ini: 381, notacion_rima_observada: '-' };
		expect(errorDeRimaObservada([final])).toBeNull();
		expect(errorDeRimaObservada([cierre, final])).toContain('versos distintos');
		expect(errorDeRimaObservada([{ ...cierre, notacion_rima_observada: 'aa' }])).toContain('una posición por verso');
		expect(resumirRimaObservada(resolverRimaObservada(343, 381, '[-a]…', [final]), 381)?.ultimoVersoRimado)
			.toBe(false);
	});

	it('solo proyecta la rima de una estrofa fija cuando se conocen las posiciones del fragmento', () => {
		const fragmento = { dimension: 'estructura', relacion_norma: 'extension_excepcional', v_ini: 886, v_fin: 887 };
		const signos = (rima: ReturnType<typeof resolverRimaObservada>) => [886, 887].map((v) => rima.posicion(v).signo);
		expect(signos(resolverRimaObservada(886, 887, '-a-a', [fragmento]))).toEqual([null, null]);
		expect(signos(resolverRimaObservada(886, 887, '-a-a', [{ ...fragmento, posiciones_del_patron: [3, 4] }]))).toEqual(['-', 'a']);
		expect(signos(resolverRimaObservada(886, 887, '-a-a', [{ ...fragmento, posiciones_del_patron: [2, 4] },
			{ dimension: 'rima', v_ini: 887, v_fin: 887, notacion_rima_observada: '-' }]))).toEqual(['a', '-']);
	});

	it('conserva la alternancia de un romance impar con el inicio identificado', () => {
		const fragmento = { dimension: 'estructura', relacion_norma: 'extension_excepcional', v_ini: 787, v_fin: 885 };
		const rima = resolverRimaObservada(787, 885, '[-a]…', [fragmento]);
		expect([884, 885].map((v) => rima.posicion(v).signo)).toEqual(['a', '-']);
	});
});
