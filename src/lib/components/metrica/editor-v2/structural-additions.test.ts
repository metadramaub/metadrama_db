import { describe, expect, it } from 'vitest';
import type { MetricCatalogForEditor } from '$lib/metrica/catalogo';
import { normalizeStructuredUnits, planDeExtensionExcepcional, type MetricSequenceDraft } from './sequence-draft';
import { metricStructureCoverage } from './structure-coverage';
import { metricLengthError, normativeMetricLength } from '$lib/metrica/metric-length';
import type { MetricLengthRule } from '$lib/metrica/catalogo';

const catalog = {
	forms: [{ forma_id: 'redondilla', nivel_estructural: 'estrofa' }],
	configurations: [
		{
			arquitectura_id: 'octosilaba',
			forma_id: 'redondilla',
			unidad_versos_min: 4,
			unidad_versos_max: 4
		}
	],
	domain: { sections: [], choiceGroups: [], choiceOptions: [] }
} as unknown as MetricCatalogForEditor;
const addition = (start: number, end = start) => ({
	v_ini: start,
	v_fin: end,
	dimension: 'estructura',
	relacion_norma: 'sobra'
});

describe('extensión excepcional de un tramo atestiguado', () => {
	const exception = (start: number, end: number) => ({
		...addition(start, end), relacion_norma: 'extension_excepcional'
	});
	const rule = (size: number) => ({
		minimo_versos: size, modulo_versos: size, residuo_versos: 0,
		explicacion: `unidades completas de ${size} versos`
	} as MetricLengthRule);

	it.each([[787, 885, 2], [886, 887, 4], [1, 13, 14]])(
		'conserva el rango %i–%i aunque la regla tenga módulo %i', (start, end, size) => {
			const deviations = [exception(start, end)];
			expect(metricLengthError(rule(size), start, end)).not.toBeNull();
			expect(metricLengthError(rule(size), start, end, '', '', false, deviations)).toBeNull();
			expect(normativeMetricLength(start, end, deviations)).toBe(end - start + 1);
			expect(normalizeStructuredUnits(catalog, [], [], 'octosilaba', start, end, deviations)).toEqual([]);
		});

	it('mantiene las dos coplas a los lados de una quintilla, también al reabrir', () => {
		const coplas = structuredClone(catalog);
		Object.assign(coplas.configurations[0], { unidad_versos_min: 10, unidad_versos_max: 10 });
		const deviations = [exception(11, 15)];
		const units = normalizeStructuredUnits(coplas, [], [], 'octosilaba', 1, 25, deviations);
		expect(units.map(({ v_ini, v_fin }) => [v_ini, v_fin])).toEqual([[1, 10], [16, 25]]);
		expect(metricStructureCoverage(1, 25, units, deviations)).toMatchObject({ state: 'complete', coveredVerses: 25 });
		expect(normalizeStructuredUnits(coplas, units, [], 'octosilaba', 1, 25, deviations)).toEqual(units);
		expect(metricLengthError(rule(10), 1, 25, '', '', false, [exception(9, 13)])).not.toBeNull();
	});

	it.each(['fragmento_patron', 'otra_forma'] as const)(
		'conserva las coplas y sus respuestas al recolocar el tramo como %s', (tratamiento) => {
			const coplas = structuredClone(catalog);
			Object.assign(coplas.configurations[0], { unidad_versos_min: 10, unidad_versos_max: 10 });
			coplas.domain.sections = ['primera', 'segunda'].map((parte, indice) => ({
				arquitectura_id: 'octosilaba', seccion_id: parte, nombre: parte,
				orden: indice + 1, versos_min: 5, versos_max: 5, repeticiones_min: 1, repeticiones_max: 1
			}));
			const inicio = 1299;
			const fin = 1403;
			const iniciales = normalizeStructuredUnits(coplas, [], [], 'octosilaba', inicio, fin, [exception(1399, 1403)]);
			const respuestas = iniciales.filter((u) => !u.realizacion_padre_id).map((u) => ({
				realizacion_id: u.realizacion_id, grupo_eleccion_id: 'rima', opcion_eleccion_id: null,
				valor_texto: 'abbab|ccddc', observaciones: null
			}));
			const desviaciones = [{ ...exception(1349, 1353), tratamiento_extension: tratamiento }];
			const unidades = normalizeStructuredUnits(coplas, iniciales, respuestas, 'octosilaba', inicio, fin, desviaciones);
			const raices = unidades.filter((u) => !u.realizacion_padre_id);
			expect(raices.map((u) => u.realizacion_id)).toEqual(respuestas.map((r) => r.realizacion_id));
			expect(unidades.filter((u) => u.realizacion_padre_id)).toHaveLength(20);
			expect(raices[4]).toMatchObject({ v_ini: 1339, v_fin: 1348 });
			expect(raices[5]).toMatchObject({ v_ini: 1354, v_fin: 1363 });
			expect(metricStructureCoverage(inicio, fin, unidades, desviaciones).state).toBe('complete');
			expect(normalizeStructuredUnits(coplas, unidades, respuestas, 'octosilaba', inicio, fin, desviaciones)).toEqual(unidades);
		}
	);

	it.each([[17, 4, 17], [15, 3, 13]])(
		'conserva las unidades completas ya anotadas al cambiar el final a %i', (end, completas, inicioExcepcion) => {
			const unidades = normalizeStructuredUnits(catalog, [], [], 'octosilaba', 1, 16);
			unidades[0].observaciones = 'Cotejada';
			const elecciones = unidades.map((u) => ({
				realizacion_id: u.realizacion_id, grupo_eleccion_id: 'rima',
				opcion_eleccion_id: 'abba', valor_texto: null, observaciones: null
			}));
			const draft: MetricSequenceDraft = {
				anotacion_id: null, escenario_id: null, secuencia_id: null, orden: 1,
				forma_id: 'redondilla', arquitectura_id: 'octosilaba', v_ini: 1, v_fin: end,
				observaciones: '', unidades, elecciones, desviaciones: []
			};
			const plan = planDeExtensionExcepcional(catalog, draft, rule(4));
			expect(plan).toEqual({ unidades: unidades.slice(0, completas), completas, tramos: [{ v_ini: inicioExcepcion, v_fin: end }] });
			expect(normalizeStructuredUnits(catalog, plan!.unidades, elecciones, 'octosilaba', 1, end, [exception(inicioExcepcion, end)])).toEqual(plan!.unidades);
			expect(planDeExtensionExcepcional(catalog, { ...draft, elecciones: [] }, rule(4))).toBeNull();
		});
});

describe('reparto de unidades con adiciones estructurales', () => {
	it('mantiene la posición de una laguna dentro de su estrofa', () => {
		const deviations = [{ ...addition(3), relacion_norma: 'falta' }];
		const units = normalizeStructuredUnits(catalog, [], [], 'octosilaba', 1, 8, deviations);
		expect(units.map(({ v_ini, v_fin }) => [v_ini, v_fin])).toEqual([
			[1, 4],
			[5, 8]
		]);
		expect(metricStructureCoverage(1, 8, units, deviations).state).toBe('complete');
	});
	it('sitúa 11 y 22 redondillas a ambos lados del verso 2666 y cubre los 133 versos', () => {
		const deviations = [addition(2666)];
		const units = normalizeStructuredUnits(catalog, [], [], 'octosilaba', 2622, 2754, deviations);
		expect(units).toHaveLength(33);
		expect(units[10]).toMatchObject({ v_ini: 2662, v_fin: 2665 });
		expect(units[11]).toMatchObject({ v_ini: 2667, v_fin: 2670 });
		expect(units.at(-1)?.v_fin).toBe(2754);
		expect(metricStructureCoverage(2622, 2754, units, deviations).state).toBe('complete');
		expect(
			normalizeStructuredUnits(catalog, units, [], 'octosilaba', 2622, 2754, deviations)
		).toEqual(units);
	});
	it.each([1, 3, 5, 9])('conserva una adición en v. %s sin inventar otra unidad', (position) => {
		const deviations = [addition(position)];
		const units = normalizeStructuredUnits(catalog, [], [], 'octosilaba', 1, 9, deviations);
		expect(units).toHaveLength(2);
		for (const unit of units)
			expect(normativeMetricLength(unit.v_ini, unit.v_fin, deviations)).toBe(4);
		expect(metricStructureCoverage(1, 9, units, deviations)).toMatchObject({
			state: 'complete',
			coveredVerses: 9
		});
		expect(normalizeStructuredUnits(catalog, units, [], 'octosilaba', 1, 9, deviations)).toEqual(
			units
		);
	});
	it('conserva identificadores y notas al añadir, desplazar o retirar la desviación', () => {
		const original = normalizeStructuredUnits(catalog, [], [], 'octosilaba', 1, 8);
		original[0].observaciones = 'Revisada';
		const first = normalizeStructuredUnits(catalog, original, [], 'octosilaba', 1, 9, [
			addition(3)
		]);
		const moved = normalizeStructuredUnits(catalog, first, [], 'octosilaba', 1, 9, [addition(5)]);
		const removed = normalizeStructuredUnits(catalog, moved, [], 'octosilaba', 1, 8);
		expect(removed).toEqual(original);
	});
	it('no cuenta dos veces una adición dentro de una estrofa, ni tapa otros huecos', () => {
		const deviations = [addition(3)];
		const units = normalizeStructuredUnits(catalog, [], [], 'octosilaba', 1, 9, deviations);
		expect(metricStructureCoverage(1, 9, units.slice(0, 1), deviations)).toMatchObject({
			state: 'missing',
			coveredVerses: 5,
			difference: -4
		});
	});
});
