import { describe, expect, it } from 'vitest';
import { errorDeRimaObservada, resolverRimaObservada, resumirRimaObservada } from './rima-observada';

const cierre = { dimension: 'rima', v_ini: 379, v_fin: 381, notacion_rima_observada: 'a–a' };

describe('rima observada por tramo', () => {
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
