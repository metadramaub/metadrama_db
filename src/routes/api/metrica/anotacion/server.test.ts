import { describe, expect, it, vi } from 'vitest';
vi.mock('$lib/server/auth', () => ({ requireEditorProfile: vi.fn().mockResolvedValue({}) }));
import { POST } from './+server';
import type { VersoAdicional } from '$lib/metrica/structural-additions';

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const deviation = {
	realizacion_id: null,
	v_ini: 2666,
	v_fin: 2666,
	dimension: 'estructura',
	relacion_norma: 'sobra',
	metro_observado_id: null as string | null,
	esquema_rima_observado_id: null,
	seccion_observada_id: null,
	repeticion_observada_id: null,
	valor_rasgo_observado_id: null,
	observaciones: null
};

async function save(
	desviaciones: (typeof deviation & {
		notacion_rima_observada?: string;
		posiciones_del_patron?: number[];
		tratamiento_extension?: 'misma_forma' | 'fragmento_patron' | 'otra_forma' | 'continuar_patron';
		arquitectura_del_tramo_id?: string;
		esquema_rima_del_tramo_id?: string;
		notacion_rima_del_tramo?: string;
		rima_del_tramo_heredada?: boolean;
		versos_adicionales?: VersoAdicional[];
	})[],
	realSequence = false,
	end = 2754,
	start = 2622,
	moduleLength = 4
) {
	const rpc = vi.fn().mockResolvedValue({ data: uuid(5), error: null });
	const input = {
		action: 'save_sequence',
		anotacion_id: null,
		escenario_id: realSequence ? null : uuid(1),
		secuencia_id: realSequence ? uuid(2) : null,
		orden: 1,
		v_ini: start,
		v_fin: realSequence ? 2753 : end,
		forma_id: uuid(3),
		arquitectura_id: uuid(4),
		observaciones: null,
		unidades: [],
		elecciones: [],
		desviaciones
	};
	const supabase = {
		rpc,
		from(table: string) {
			const data =
				table === 'secuencias_metricas'
					? { v_ini: 2622, v_fin: 2754 }
					: table === 'anotaciones_metricas'
						? null
						: {
								modulo_versos: moduleLength,
								residuo_versos: 0,
								minimo_versos: moduleLength,
								desplazamientos: [0],
								origen: 'unidad',
								explicacion: 'unidades completas de 4 versos'
							};
			const query = {
				select: () => query,
				eq: () => query,
				maybeSingle: async () => ({ data, error: null })
			};
			return query;
		}
	};
	const response = await POST({
		locals: { supabase },
		request: new Request('http://localhost/api/metrica/anotacion', {
			method: 'POST',
			body: JSON.stringify(input)
		})
	} as unknown as Parameters<typeof POST>[0]);
	return { response, rpc };
}

describe('guardado con adiciones estructurales', () => {
	it('envía la medida y la clase de rima dentro de la desviación de extensión', async () => {
		const tramo = { ...deviation, v_ini: 2901, v_fin: 2901, relacion_norma: 'extension_excepcional',
			tratamiento_extension: 'continuar_patron' as const,
			versos_adicionales: [{ verso: 2901, silabas: 5, rima: 'b', unidad_rima: null }] };
		const { response, rpc } = await save([tramo], false, 2901, 2897);
		expect(response.status).toBe(200);
		expect(rpc.mock.calls[0][1].p_datos.desviaciones).toEqual([tramo]);
		const fueraDelTramo = await save([{ ...tramo, versos_adicionales: [{ ...tramo.versos_adicionales[0], verso: 2900 }] }],
			false, 2901, 2897);
		expect(fueraDelTramo.response.status).toBe(422);
	});

	it('guarda el esquema observado normalizado y mantiene las posiciones del romance', async () => {
		const rima = { ...deviation, dimension: 'rima', relacion_norma: 'otra', v_ini: 379, v_fin: 381,
			notacion_rima_observada: 'a – a' };
		const extension = { ...deviation, relacion_norma: 'extension_excepcional', v_ini: 343, v_fin: 381 };
		const { response, rpc } = await save([extension, rima], false, 381, 343);
		expect(response.status).toBe(200);
		expect(rpc.mock.calls[0][1].p_datos).toMatchObject({
			v_ini: 343, v_fin: 381, desviaciones: [extension, { ...rima, notacion_rima_observada: 'a-a' }]
		});
		const mal = await save([extension, { ...rima, notacion_rima_observada: 'aa' }], false, 381, 343);
		expect(mal.response.status).toBe(422);
		expect(mal.rpc).not.toHaveBeenCalled();
	});
	it('conserva la confirmación del tramo excepcional y los dos extremos de la edición', async () => {
		const fragmento = { ...deviation, v_ini: 2622, v_fin: 2623, relacion_norma: 'extension_excepcional' };
		const { response, rpc } = await save([fragmento], false, 2623);
		expect(response.status).toBe(200);
		expect(rpc.mock.calls[0][1].p_datos).toMatchObject({ v_ini: 2622, v_fin: 2623, desviaciones: [fragmento] });
		expect((await save([{ ...fragmento, dimension: 'rima' }], false, 2623)).response.status).toBe(422);
	});
	it('envía las posiciones de un fragmento al guardado y rechaza un reparto invertido', async () => {
		const fragmento = { ...deviation, v_ini: 886, v_fin: 887, relacion_norma: 'extension_excepcional',
			posiciones_del_patron: [3, 4] };
		const { response, rpc } = await save([fragmento], false, 887, 886);
		expect(response.status).toBe(200);
		expect(rpc.mock.calls[0][1].p_datos).toMatchObject({ v_ini: 886, v_fin: 887, desviaciones: [fragmento] });
		const invertido = await save([{ ...fragmento, posiciones_del_patron: [4, 3] }], false, 887, 886);
		expect(invertido.response.status).toBe(422);
		expect(invertido.rpc).not.toHaveBeenCalled();
	});
	it('guarda el esquema de la forma integrada y rechaza posiciones de la forma principal', async () => {
		const tramo = { ...deviation, v_ini: 1349, v_fin: 1353, relacion_norma: 'extension_excepcional',
			tratamiento_extension: 'otra_forma' as const,
			arquitectura_del_tramo_id: uuid(6), esquema_rima_del_tramo_id: uuid(7) };
		const { response, rpc } = await save([tramo], false, 1363, 1339, 10);
		expect(response.status).toBe(200);
		expect(rpc.mock.calls[0][1].p_datos).toMatchObject({ v_ini: 1339, v_fin: 1363, desviaciones: [tramo] });
		const sinForma = await save([{ ...tramo, arquitectura_del_tramo_id: undefined }], false, 1363, 1339, 10);
		expect(sinForma.response.status).toBe(422);
		expect(sinForma.rpc).not.toHaveBeenCalled();
		const conPosiciones = await save([{ ...tramo, posiciones_del_patron: [1, 2, 3, 4, 5] }], false, 1363, 1339, 10);
		expect(conPosiciones.response.status).toBe(422);
	});
	it('normaliza la rima escrita del tramo y valida su número de posiciones', async () => {
		const tramo = { ...deviation, v_ini: 1349, v_fin: 1353, relacion_norma: 'extension_excepcional',
			tratamiento_extension: 'otra_forma' as const, arquitectura_del_tramo_id: uuid(6),
			notacion_rima_del_tramo: 'b-b:aa' };
		const { response, rpc } = await save([tramo], false, 1363, 1339, 10);
		expect(response.status).toBe(200);
		expect(rpc.mock.calls[0][1].p_datos.desviaciones[0].notacion_rima_del_tramo).toBe('a-abb');
		const corta = await save([{ ...tramo, notacion_rima_del_tramo: 'abab' }], false, 1363, 1339, 10);
		expect(corta.response.status).toBe(422);
	});
	it('guarda la rima de un fragmento con sus posiciones y la mantiene como dato de estructura', async () => {
		const tramo = { ...deviation, v_ini: 11, v_fin: 15, relacion_norma: 'extension_excepcional',
			tratamiento_extension: 'fragmento_patron' as const, posiciones_del_patron: [1, 2, 3, 4, 5],
			notacion_rima_del_tramo: 'b a a b a' };
		const { response, rpc } = await save([tramo], false, 25, 1, 10);
		expect(response.status).toBe(200);
		expect(rpc.mock.calls[0][1].p_datos.desviaciones).toEqual([{ ...tramo, notacion_rima_del_tramo: 'abbab' }]);
		expect((await save([{ ...tramo, notacion_rima_del_tramo: 'abba' }], false, 25, 1, 10)).response.status).toBe(422);
		expect((await save([{ ...tramo, tratamiento_extension: 'continuar_patron' }], false, 25, 1, 10)).response.status).toBe(422);
	});
	it('conserva qué rima del fragmento procede del esquema común', async () => {
		const tramo = { ...deviation, v_ini: 11, v_fin: 15, relacion_norma: 'extension_excepcional',
			tratamiento_extension: 'fragmento_patron' as const, posiciones_del_patron: [1, 2, 3, 4, 5],
			notacion_rima_del_tramo: 'abbab', rima_del_tramo_heredada: true };
		const { response, rpc } = await save([tramo], false, 25, 1, 10);
		expect(response.status).toBe(200);
		expect(rpc.mock.calls[0][1].p_datos.desviaciones).toEqual([tramo]);
		expect((await save([{ ...tramo, posiciones_del_patron: undefined }], false, 25, 1, 10)).response.status).toBe(422);
		expect((await save([{ ...tramo, notacion_rima_del_tramo: undefined }], false, 25, 1, 10)).response.status).toBe(422);
	});
	it('envía el metro observado de un solo verso junto con las demás desviaciones', async () => {
		const corta = { ...deviation, v_ini: 4, v_fin: 4, dimension: 'metro',
			relacion_norma: 'menor_que_norma', metro_observado_id: uuid(8) };
		const fragmento = { ...deviation, v_ini: 11, v_fin: 15, relacion_norma: 'extension_excepcional',
			tratamiento_extension: 'fragmento_patron' as const, posiciones_del_patron: [1, 2, 3, 4, 5] };
		const { response, rpc } = await save([fragmento, corta], false, 25, 1, 10);
		expect(response.status).toBe(200);
		expect(rpc.mock.calls[0][1].p_datos.desviaciones).toEqual([fragmento, corta]);
	});
	it('comprueba una estrofa a ambos lados de un verso repetido', async () => {
		const tramo = { ...deviation, v_ini: 3, v_fin: 3, relacion_norma: 'extension_excepcional',
			tratamiento_extension: 'continuar_patron' as const };
		const { response, rpc } = await save([tramo], false, 5, 1);
		expect(response.status).toBe(200);
		expect(rpc.mock.calls[0][1].p_datos).toMatchObject({ v_ini: 1, v_fin: 5, desviaciones: [tramo] });
		expect((await save([{ ...tramo, tratamiento_extension: undefined }], false, 5, 1)).response.status).toBe(422);
	});
	it('pide revisar la confirmación si la secuencia real cambió de rango', async () => {
		const { response, rpc } = await save([{ ...deviation, relacion_norma: 'extension_excepcional' }], true);
		expect(response.status).toBe(422);
		expect((await response.json()).message).toContain('El rango cambió');
		expect(rpc).not.toHaveBeenCalled();
	});
	it('acepta una laguna incluida entre las 132 posiciones de la norma', async () => {
		const missing = { ...deviation, relacion_norma: 'falta' };
		const { response, rpc } = await save([missing], false, 2753);
		expect(response.status).toBe(200);
		expect(rpc.mock.calls[0][1].p_datos.v_fin).toBe(2753);
		const incompatible = await save([missing]);
		expect(incompatible.response.status).toBe(422);
		expect(incompatible.rpc).not.toHaveBeenCalled();
	});
	it('deja pasar 133 versos con una adición declarada y conserva su numeración', async () => {
		const { response, rpc } = await save([deviation]);
		expect(response.status).toBe(200);
		expect(rpc).toHaveBeenCalledWith('guardar_anotacion_metrica', {
			p_datos: expect.objectContaining({ v_ini: 2622, v_fin: 2754, desviaciones: [deviation] })
		});
	});
	it('rechaza los mismos 133 versos sin declaración, o con una desviación de otra dimensión', async () => {
		for (const deviations of [
			[],
			[{ ...deviation, dimension: 'metro', relacion_norma: 'menor_que_norma' }]
		]) {
			const { response, rpc } = await save(deviations);
			expect(response.status).toBe(422);
			expect(rpc).not.toHaveBeenCalled();
		}
	});
	it('comprueba el rango de la secuencia real leído de la base', async () => {
		const { response, rpc } = await save([deviation], true);
		expect(response.status).toBe(200);
		expect(rpc.mock.calls[0][1].p_datos.v_fin).toBe(2754);
	});
	it('rechaza adiciones fuera del rango real', async () => {
		const { response, rpc } = await save([{ ...deviation, v_ini: 2755, v_fin: 2755 }]);
		expect(response.status).toBe(422);
		expect(rpc).not.toHaveBeenCalled();
	});
});
