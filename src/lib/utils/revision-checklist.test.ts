import { describe, expect, it } from 'vitest';
import { buildRevisionChecklist, type RevisionChecklistInput } from './revision-checklist';

function completeInput(): RevisionChecklistInput {
	return {
		obra: {
			titulo: 'La obra',
			genero_id: 'genero',
			edicion: 'Edición base',
			observaciones: 'Observaciones',
			bibliografia: 'Referencia',
			editor_asignado: 'editor',
			fecha_inicio_trad: 1612,
			fecha_fin_trad: null,
			fuente_fecha: 'Morley y Bruerton'
		},
		jornadas: [{ jornada_id: 'j1', jornada_num: 1, v_ini: 1, v_fin: 100 }],
		cuadros: [
			{
				cuadro_id: 'c1',
				cuadro_num: 1,
				jornada_id: 'j1',
				v_ini: 1,
				v_fin: 100
			}
		],
		secuencias: [
			{
				secuencia_id: 's1',
				v_ini: 1,
				v_fin: 100,
				tiene_anotacion_metrica: true,
				inaugura_espacio: true,
				versos_partidos: false,
				generos_intervinientes: ['masculino'],
				intervencion_figuras_donaire: 'sin_intervencion',
				intervencion_personajes_sobrenaturales: 'sin_intervencion',
				evento_sobrenatural: false,
				sinopsis: 'Sinopsis'
			}
		],
		autoriaGroupCount: 1
	};
}

describe('revision checklist', () => {
	it('indeterminado es una respuesta y null sigue bloqueando la revisión', () => {
		const input = completeInput();
		input.secuencias[0].generos_intervinientes = ['indeterminado'];
		expect(buildRevisionChecklist(input).pendingSequenceCount).toBe(0);
		input.secuencias[0].generos_intervinientes = null;
		expect(buildRevisionChecklist(input).pendingSequenceCount).toBe(1);
	});
	it('marks a complete work as ready', () => {
		const summary = buildRevisionChecklist(completeInput());

		expect(summary.required.every((item) => item.done)).toBe(true);
		expect(summary.recommendations.every((item) => item.done)).toBe(true);
	});

	it('counts sequences with any pending editorial field', () => {
		const input = completeInput();
		input.secuencias[0].versos_partidos = null;
		input.secuencias.push({
			...input.secuencias[0],
			secuencia_id: 's2',
			v_ini: 101,
			v_fin: 120,
			versos_partidos: false,
			intervencion_figuras_donaire: null
		});

		const summary = buildRevisionChecklist(input);
		const item = summary.required.find((candidate) => candidate.id === 'sequence-fields');

		expect(summary.pendingSequenceCount).toBe(2);
		expect(item).toMatchObject({ done: false, detail: '2 secuencias pendientes' });
	});

	it('cuenta pendiente la secuencia que no dice si hay evento sobrenatural', () => {
		const input = completeInput();
		input.secuencias[0].evento_sobrenatural = null;

		const summary = buildRevisionChecklist(input);

		expect(summary.pendingSequenceCount).toBe(1);
	});

	it('detects jornadas without cuadros and duplicated numbering', () => {
		const input = completeInput();
		input.jornadas.push({ jornada_id: 'j2', jornada_num: 1, v_ini: 101, v_fin: 200 });

		const summary = buildRevisionChecklist(input);

		expect(summary.required.find((item) => item.id === 'structure')).toMatchObject({
			done: false,
			detail: '1 jornada sin cuadros'
		});
		expect(summary.required.find((item) => item.id === 'structure-numbering')?.done).toBe(
			false
		);
	});

	it('uses cuadros for structure and sequence coverage without jornadas', () => {
		const input = completeInput();
		input.jornadas = [];
		input.cuadros[0].jornada_id = null;
		const checks = () => buildRevisionChecklist(input).required;

		expect(checks().find((item) => item.id === 'structure')?.done).toBe(true);
		expect(checks().find((item) => item.id === 'sequence-coverage')?.done).toBe(true);
		input.cuadros[0].v_fin = 120;
		expect(checks().find((item) => item.id === 'sequence-coverage')).toMatchObject({
			done: false,
			detail: expect.stringContaining('101-120')
		});
	});

	it('accepts a documented authorship group regardless of ambiguity', () => {
		const input = completeInput();
		input.autoriaGroupCount = 2;

		expect(
			buildRevisionChecklist(input).required.find((item) => item.id === 'authorship')
		).toMatchObject({ done: true, detail: '2 grupos de autoría' });
	});

	it('bloquea el desbordamiento de una secuencia aunque la cobertura esté completa', () => {
		const input = completeInput();
		input.jornadas = [];
		input.cuadros[0].jornada_id = null;
		input.secuencias[0].v_fin = 105;
		const summary = buildRevisionChecklist(input);

		expect(summary.required.find((item) => item.id === 'sequence-coverage')?.done).toBe(true);
		expect(summary.required.find((item) => item.id === 'ranges')).toMatchObject({
			done: false,
			detail: '1 secuencia rebasa el final registrado (vv. 1-105)',
			targetTab: 'secuencias'
		});
		expect(summary.recommendations.find((item) => item.id === 'sequence-jornada-boundaries')).toBeUndefined();
	});

	it('muestra el cruce de jornada como recomendación y permite avanzar la revisión', () => {
		const input = completeInput();
		input.jornadas[0].v_fin = 50;
		input.cuadros[0].v_fin = 50;
		input.jornadas.push({ jornada_id: 'j2', jornada_num: 2, v_ini: 51, v_fin: 100 });
		input.cuadros.push({ cuadro_id: 'c2', cuadro_num: 1, jornada_id: 'j2', v_ini: 51, v_fin: 100 });
		const summary = buildRevisionChecklist(input);

		expect(summary.required.every((item) => item.done)).toBe(true);
		expect(summary.recommendations.find((item) => item.id === 'sequence-jornada-boundaries')).toMatchObject({
			done: false,
			detail: '1 secuencia atraviesa un límite de jornada (vv. 1-100)',
			targetTab: 'secuencias'
		});
	});
});

/**
 * La forma solo puede venir del catálogo nuevo: `estrofa_tipo_id` dejó de contar el 7 de septiembre
 * de 2026, y una secuencia que solo lo tenga sigue sin forma.
 */
describe('la forma viene del catálogo nuevo', () => {
	it('da por completa la secuencia anotada', () => {
		const input = completeInput();
		input.secuencias[0].tiene_anotacion_metrica = true;

		const summary = buildRevisionChecklist(input);
		expect(summary.pendingSequenceCount).toBe(0);
	});

	it('reclama la forma cuando no está anotada', () => {
		const input = completeInput();
		input.secuencias[0].tiene_anotacion_metrica = false;

		const summary = buildRevisionChecklist(input);
		expect(summary.pendingSequenceCount).toBe(1);
	});
});

describe('inauguración de espacio', () => {
	function item(input: RevisionChecklistInput, id: string) {
		return [...buildRevisionChecklist(input).required, ...buildRevisionChecklist(input).recommendations].find(
			(candidate) => candidate.id === id
		);
	}

	it('exige que alguna secuencia inaugure espacio', () => {
		const input = completeInput();
		input.secuencias[0].inaugura_espacio = false;

		expect(item(input, 'space-inauguration')).toMatchObject({ done: false });
		expect(item(input, 'space-inauguration')?.detail).toBe('Ninguna secuencia inaugura espacio, ni siquiera la que abre la obra');
	});

	it('exige que la primera secuencia de la obra lo haga aunque otras lo hagan', () => {
		const input = completeInput();
		input.jornadas[0].v_fin = 200;
		input.cuadros[0].v_fin = 200;
		input.secuencias[0].inaugura_espacio = false;
		input.secuencias.push({ ...input.secuencias[0], secuencia_id: 's2', v_ini: 101, v_fin: 200, inaugura_espacio: true });

		expect(item(input, 'space-inauguration')).toMatchObject({ done: false });
		expect(item(input, 'space-inauguration')?.detail).toMatch(/primera secuencia \(vv\. 1-100\)/);
	});

	it('no reclama nada cuando la primera lo inaugura y da por bueno el resto', () => {
		const input = completeInput();
		input.secuencias[0].inaugura_espacio = null;
		// Sin responder cuenta como campo pendiente, no como inauguración fallida.
		expect(item(input, 'space-inauguration')).toMatchObject({ done: false });
		input.secuencias[0].inaugura_espacio = true;
		expect(item(input, 'space-inauguration')).toMatchObject({
			done: true,
			detail: 'La primera secuencia de la obra inaugura espacio'
		});
	});
});

describe('cobertura de las secuencias', () => {
	function coverage(input: RevisionChecklistInput) {
		return buildRevisionChecklist(input).required.find((candidate) => candidate.id === 'sequence-coverage');
	}

	it('está completa cuando las secuencias van del primer verso al último', () => {
		expect(coverage(completeInput())).toMatchObject({ done: true });
	});

	it('señala los huecos entre secuencias y el final sin anotar', () => {
		const input = completeInput();
		input.jornadas[0].v_fin = 300;
		input.cuadros[0].v_fin = 300;
		input.secuencias[0].v_fin = 80;
		input.secuencias.push({ ...input.secuencias[0], secuencia_id: 's2', v_ini: 101, v_fin: 250 });

		expect(coverage(input)).toMatchObject({
			done: false,
			detail: 'Sin anotar 70 versos: vv. 81-100, vv. 251-300'
		});
	});

	it('señala el arranque sin anotar', () => {
		const input = completeInput();
		input.secuencias[0].v_ini = 5;

		expect(coverage(input)?.detail).toBe('Sin anotar 4 versos: vv. 1-4');
	});
});

describe('fecha tradicional', () => {
	function dating(input: RevisionChecklistInput) {
		return buildRevisionChecklist(input).recommendations.find((candidate) => candidate.id === 'dating');
	}

	it('pide la fuente cuando hay fecha sin ella', () => {
		const input = completeInput();
		input.obra.fuente_fecha = '  ';
		expect(dating(input)).toMatchObject({ done: false, detail: 'Hay fecha pero no dice de dónde sale' });
	});

	it('pide la fecha cuando no hay ninguna', () => {
		const input = completeInput();
		input.obra.fecha_inicio_trad = null;
		expect(dating(input)).toMatchObject({ done: false, detail: 'Hay fuente pero no fecha' });
	});

	it('vale con solo la fecha final', () => {
		const input = completeInput();
		input.obra.fecha_inicio_trad = null;
		input.obra.fecha_fin_trad = 1620;
		expect(dating(input)).toMatchObject({ done: true });
	});
});
