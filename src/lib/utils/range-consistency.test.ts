import { describe, expect, it } from 'vitest';
import {
	analyzeSequenceRangeConsistency,
	analyzeSequenceStructureRange,
	analyzeStructureRangeConsistency,
	collectRangeConsistencyIds,
	lastStructureVerse,
	stateAllowsRangeEditing,
	stateRequiresCompletedReview
} from './range-consistency';

describe('range consistency', () => {
	it('detects inclusive overlaps but accepts consecutive ranges', () => {
		const issues = analyzeSequenceRangeConsistency([
			{ secuencia_id: 'a', v_ini: 1, v_fin: 10 },
			{ secuencia_id: 'b', v_ini: 10, v_fin: 20 },
			{ secuencia_id: 'c', v_ini: 21, v_fin: 30 }
		]);

		expect(issues).toHaveLength(1);
		expect(issues[0]).toMatchObject({ scope: 'secuencias', leftId: 'a', rightId: 'b' });
	});

	it('detects an overlap within a jornada and accepts consecutive cuadros in another', () => {
		const issues = analyzeStructureRangeConsistency(
			[
				{ jornada_id: 'j1', jornada_num: 1, v_ini: 1, v_fin: 100 },
				{ jornada_id: 'j2', jornada_num: 2, v_ini: 101, v_fin: 200 }
			],
			[
				{ cuadro_id: 'c1', cuadro_num: 1, jornada_id: 'j1', v_ini: 1, v_fin: 60 },
				{ cuadro_id: 'c2', cuadro_num: 2, jornada_id: 'j1', v_ini: 60, v_fin: 100 },
				{ cuadro_id: 'c3', cuadro_num: 1, jornada_id: 'j2', v_ini: 101, v_fin: 140 }
			]
		);

		expect(issues).toHaveLength(1);
		expect(issues[0]).toMatchObject({ scope: 'cuadros', leftId: 'c1', rightId: 'c2' });
		expect(collectRangeConsistencyIds(issues)).toEqual(new Set(['c1', 'c2']));
	});

	it('allows cuadros without jornadas and detects overlaps across derived groups', () => {
		const cuadros = [
			{ cuadro_id: 'c1', cuadro_num: 1, jornada_id: 'j1', v_ini: 1, v_fin: 50 },
			{ cuadro_id: 'c2', cuadro_num: 1, jornada_id: null, v_ini: 50, v_fin: 60 },
			{ cuadro_id: 'c3', cuadro_num: 2, jornada_id: null, v_ini: 61, v_fin: 61 }
		];
		expect(analyzeStructureRangeConsistency([], cuadros.slice(1))).toEqual([]);
		expect(analyzeStructureRangeConsistency(
			[{ jornada_id: 'j1', jornada_num: 1, v_ini: 1, v_fin: 50 }], cuadros
		)).toMatchObject([
			{ kind: 'overlap', leftId: 'c1', rightId: 'c2' },
			{ kind: 'out_of_bounds', leftId: 'j1', rightId: 'c2' }
		]);
	});

	it('detects cuadros crossing a boundary after editing a jornada', () => {
		const issues = analyzeStructureRangeConsistency(
			[{ jornada_id: 'j1', jornada_num: 1, v_ini: 1, v_fin: 50 }],
			[{ cuadro_id: 'c1', cuadro_num: 1, jornada_id: null, v_ini: 1, v_fin: 60 }]
		);

		expect(issues).toHaveLength(1);
		expect(issues[0]).toMatchObject({
			kind: 'out_of_bounds',
			leftId: 'j1',
			rightId: 'c1'
		});
	});

	it('reports every overlapping pair in nested ranges', () => {
		const issues = analyzeSequenceRangeConsistency([
			{ secuencia_id: 'a', v_ini: 1, v_fin: 30 },
			{ secuencia_id: 'b', v_ini: 5, v_fin: 10 },
			{ secuencia_id: 'c', v_ini: 8, v_fin: 20 }
		]);

		expect(issues).toHaveLength(3);
	});

	it('requires consistency only for editorial exit states', () => {
		expect(stateRequiresCompletedReview('borrador')).toBe(false);
		expect(stateRequiresCompletedReview('vista_previa')).toBe(true);
		expect(stateRequiresCompletedReview('listo_para_publicar')).toBe(true);
		expect(stateRequiresCompletedReview('Publicado')).toBe(true);
	});

	it('allows range editing only in draft state', () => {
		expect(stateAllowsRangeEditing('Borrador')).toBe(true);
		expect(stateAllowsRangeEditing('vista_previa')).toBe(false);
		expect(stateAllowsRangeEditing('publicado')).toBe(false);
	});

	it('does not treat gaps between sequences as errors', () => {
		expect(
			analyzeSequenceRangeConsistency([
				{ secuencia_id: 'a', v_ini: 1, v_fin: 10 },
				{ secuencia_id: 'b', v_ini: 12, v_fin: 20 }
			])
		).toEqual([]);
	});
});

describe('límites de la estructura en las secuencias', () => {
	const jornadas = [
		{ jornada_id: 'j1', jornada_num: 1, v_ini: 1, v_fin: 50 },
		{ jornada_id: 'j2', jornada_num: 2, v_ini: 51, v_fin: 100 }
	];

	it('avisa una sola vez si el final de una jornada y el inicio de otra coinciden', () => {
		expect(analyzeSequenceStructureRange({ v_ini: 48, v_fin: 52 }, jornadas, 100)).toEqual([
			{ kind: 'jornada_boundary', message: 'Cruza el final de la jornada 1 (v. 50).' }
		]);
		expect(analyzeSequenceStructureRange({ v_ini: 48, v_fin: 50 }, jornadas, 100)).toEqual([]);
		expect(analyzeSequenceStructureRange({ v_ini: 51, v_fin: 60 }, jornadas, 100)).toEqual([]);
	});

	it('señala el límite de la última jornada cuando quedan cuadros después', () => {
		const final = lastStructureVerse([...jornadas, { v_fin: 120 }]);
		expect(analyzeSequenceStructureRange({ v_ini: 98, v_fin: 105 }, jornadas, final)).toEqual([
			{ kind: 'jornada_boundary', message: 'Cruza el final de la jornada 2 (v. 100).' }
		]);
		expect(analyzeSequenceStructureRange({ v_ini: 98, v_fin: 105 }, jornadas, 100)).toEqual([
			{ kind: 'out_of_bounds', message: 'Rebasa el final registrado de la obra (v. 100).' }
		]);
	});

	it('detecta el inicio de una jornada desde un tramo exterior', () => {
		expect(analyzeSequenceStructureRange({ v_ini: 45, v_fin: 52 }, jornadas.slice(1), 100)).toEqual([
			{ kind: 'jornada_boundary', message: 'Cruza el inicio de la jornada 2 (v. 51).' }
		]);
	});

	it('usa el último verso del único cuadro aunque no haya jornadas', () => {
		const final = lastStructureVerse([{ v_fin: 20 }]);
		expect(analyzeSequenceStructureRange({ v_ini: 18, v_fin: 22 }, [], final)).toEqual([
			{ kind: 'out_of_bounds', message: 'Rebasa el final registrado de la obra (v. 20).' }
		]);
		expect(analyzeSequenceStructureRange({ v_ini: 18, v_fin: 20 }, [], final)).toEqual([]);
		expect(analyzeSequenceStructureRange({ v_ini: 18, v_fin: 22 }, [], lastStructureVerse([]))).toEqual([]);
	});

	it('admite una secuencia entre cuadros que queda dentro de la obra', () => {
		const final = lastStructureVerse([{ v_fin: 20 }, { v_fin: 35 }]);
		expect(analyzeSequenceStructureRange({ v_ini: 18, v_fin: 22 }, [], final)).toEqual([]);
	});
});
