import { describe, expect, it } from 'vitest';
import { errorDePosicionesDelPatron, proyectarPatronDelFragmento, rimaDelPatron } from './fragmentos';

const extension = { dimension: 'estructura', relacion_norma: 'extension_excepcional', v_ini: 886, v_fin: 887 };

describe('posiciones del patrón', () => {
	it('recorta la medida y la rima a las posiciones declaradas', () => {
		const tramo = { ...extension, posiciones_del_patron: [3, 4] };
		expect(proyectarPatronDelFragmento(tramo, [7, 5, 7, 5], rimaDelPatron('-a | -a')))
			.toEqual([{ silabas: 7, signo: '-' }, { silabas: 5, signo: 'a' }]);
		expect(proyectarPatronDelFragmento(tramo, [7, 5, 7, 5], null))
			.toEqual([{ silabas: 7, signo: null }, { silabas: 5, signo: null }]);
		expect(proyectarPatronDelFragmento(extension, [7, 5, 7, 5], '-a-a')).toBeNull();
	});

	it('permite guardar sin posiciones y admite saltos', () => {
		expect(errorDePosicionesDelPatron([extension], 4)).toBeNull();
		expect(errorDePosicionesDelPatron([{ ...extension, posiciones_del_patron: [1, 4] }], 4)).toBeNull();
	});

	it('rechaza longitudes y posiciones incoherentes', () => {
		for (const posiciones of [[4], [4, 3], [3, 3], [3, 5]]) {
			expect(errorDePosicionesDelPatron([{ ...extension, posiciones_del_patron: posiciones }], 4)).not.toBeNull();
		}
		expect(errorDePosicionesDelPatron([{ ...extension, posiciones_del_patron: [3, 4] }], null)).not.toBeNull();
	});

	it('impide dos correspondencias para un mismo verso', () => {
		const tramo = { ...extension, posiciones_del_patron: [3, 4] };
		expect(errorDePosicionesDelPatron([tramo, { ...tramo, v_ini: 887, v_fin: 888 }], 4)).not.toBeNull();
	});
});
