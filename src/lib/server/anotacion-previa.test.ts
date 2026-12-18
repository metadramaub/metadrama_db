import { expect, it } from 'vitest';
import { analizarEntrada, obtenerPilotos } from './importador-metrico/vista-previa';
import { resumirAnotacion } from './anotacion-previa';

it('conserva la denominación de la edición y la del catálogo sin enviar la procedencia', () => {
	const vista = analizarEntrada(obtenerPilotos()[0].entrada);
	const referencia = resumirAnotacion(vista);
	const filas = referencia.jornadas.flatMap((grupo) => grupo.filas);
	expect(referencia.edicion).toBe(vista.datos?.metadatos.edicion_base);
	expect(filas.map((f) => f.literal)).toEqual(vista.filas.map((f) => f.origen.denominacion_literal));
	expect(filas.some((f) => f.forma)).toBe(true);
	expect(JSON.stringify(referencia)).not.toMatch(/"(procedencia|ejecucion|origen|fuente_id|metadatos)":/);
	expect(resumirAnotacion({ ...vista, jornadas_pendientes: true }).jornadas).toEqual([
		{ numero: null, filas }
	]);
});
