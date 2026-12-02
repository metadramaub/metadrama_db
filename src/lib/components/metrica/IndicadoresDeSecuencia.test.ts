import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import IndicadoresDeSecuencia from './IndicadoresDeSecuencia.svelte';

describe('IndicadoresDeSecuencia', () => {
	it('marca el campo obligatorio pendiente y distingue la incertidumbre y la ausencia de canto', () => {
		const { body } = render(IndicadoresDeSecuencia, {
			props: {
				datos: {
					inaugura_espacio: true,
					versos_partidos: null,
					generos_intervinientes: ['indeterminado'],
					tiene_pasajes_cantados: false,
					intervencion_figuras_donaire: 'sin_intervencion',
					intervencion_personajes_sobrenaturales: 'sin_intervencion',
					evento_sobrenatural: false
				}
			}
		});

		expect(body).toContain('aria-label="Versos partidos: sin responder (campo obligatorio)"');
		expect(body).toContain('aria-label="Intervención femenina: sin determinar; hay voces de género indeterminado"');
		expect(body).toContain('aria-label="Sin pasajes cantados"');
		expect(body.match(/bg-amber-700/g)).toHaveLength(1);
	});
});
