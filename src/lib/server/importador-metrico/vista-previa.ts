/** Reconstruye la vista previa y presenta la copia confirmada sin reaplicar equivalencias. */
import { createHash } from 'node:crypto';
import { completarExtraccion } from './completar-extraccion';
import { aplicarCorrespondencias, type Correspondencia } from './correspondencias';
import { filasDeRevision, jornadasRevisadas, revisarFuente, revisionVacia } from './revision-fuente';
import { aplicarEdiciones } from '$lib/importador-metrico/edicion';
import { comprobarLongitud } from '$lib/importador-metrico/longitud';
import reglasLongitudRaw from '../../../../data/importador-metrico/reglas-longitud.json?raw';
import { ErrorExtraccion, normalizarExtraccion } from '../../../../scripts/lib/importador-metrico/normalizacion.mjs';
import {
	prepararFichaMinima,
	validarFichaMinima,
	resumirFichaMinima,
	serializarCanonico
} from '../../../../scripts/lib/importador-metrico/ficha-minima.mjs';
import catalogoRaw from '../../../../data/importador-metrico/catalogo-referencia.json?raw';
import reglasRaw from '../../../../data/importador-metrico/equivalencias.propuestas.json?raw';
import bibliografiaRaw from '../../../../data/importador-metrico/bibliografia-contraste.json?raw';
import segmentacionRaw from '../../../../data/importador-metrico/segmentacion.propuestas.json?raw';
import auditoriaRaw from '../../../../data/importador-metrico/auditoria-flujo-2026-10-26.json?raw';
import camposRaw from '../../../../data/importador-metrico/auditoria-campos-2026-10-22.json?raw';
import molino from '../../../../docs/importador-metrico/evaluacion/referencias/extracciones/el-molino.json?raw';
import amante from '../../../../docs/importador-metrico/evaluacion/referencias/extracciones/el-verdadero-amante.json?raw';
import donaires from '../../../../docs/importador-metrico/evaluacion/referencias/extracciones/los-donaires-de-matico.json?raw';
import locos from '../../../../docs/importador-metrico/evaluacion/referencias/extracciones/los-locos-de-valencia.json?raw';
import prompt from '../../../../prompts/importador-metrico/extraccion-v0.27.md?raw';
import type {
	FichaMinima,
	BorradorFichaMinima,
	MetadatosEditables,
	ResultadoVistaPrevia
} from '$lib/importador-metrico/types';

type Registro = Record<string, unknown>;
const objeto = (v: unknown): Registro =>
	v !== null && typeof v === 'object' && !Array.isArray(v) ? (v as Registro) : {};
const cadena = (v: unknown) => (typeof v === 'string' || typeof v === 'number' ? String(v) : '');
const sha = (v: string) => createHash('sha256').update(v).digest('hex');

function localizarIncidencia(ruta: string) {
	const [tabla, indice, campo] = ruta.split('.');
	const tablas: Record<string, string> = { tramos: 'Fila de la edición', notas: 'Nota', resumen_fuente: 'Fila del resumen', jornadas: 'Jornada' };
	const campos: Record<string, string> = { pagina: 'página', marca: 'marca', v_ini: 'verso inicial', v_fin: 'verso final', n_versos_fuente: 'número de versos', denominacion_literal: 'denominación', texto_literal: 'texto' };
	if (tablas[tabla] && /^\d+$/.test(indice ?? ''))
		return `${tablas[tabla]} ${Number(indice) + 1}${campo ? ` (${campos[campo] ?? campo})` : ''}`;
	return ruta;
}
const catalogo = JSON.parse(catalogoRaw);
const reglas = JSON.parse(reglasRaw);
const campos = JSON.parse(camposRaw);
const generosPiloto: string[] = JSON.parse(auditoriaRaw)
	.vocabularios.filter((v: { categoria: string; termino: string }) => v.categoria === 'genero' && v.termino !== 'loa')
	.map((v: { termino: string }) => v.termino);
const referencia = {
	...catalogo,
	metros: catalogo.metros.map((m: { slug: string }) => m.slug),
	secciones: [...(catalogo.secciones ?? []), ...campos.secciones_cancion]
};
const pilotos = [molino, amante, donaires, locos].map((entrada) => {
	const datos = JSON.parse(entrada);
	return { id: datos.obra_ref as string, titulo: datos.metadatos.titulo as string, entrada };
});
const huellasPiloto = new Set(pilotos.map((p) => sha(serializarCanonico(JSON.parse(p.entrada)))));

export const metadatosIniciales = (): MetadatosEditables => ({
	titulo: '',
	autor_nombre: '',
	genero: 'comedia_o_tragicomedia',
	genero_literal: '',
	edicion_base: '',
	fecha_inicio: '',
	fecha_fin: '',
	fuente_fecha: '',
	fundamento_autoria: ''
});
function leerEjecucion(raw: unknown) {
	const e = objeto(raw);
	return { ia_generador: cadena(e.generador), ia_modelo: cadena(e.modelo),
		ia_modo: cadena(e.modo), ia_plan: cadena(e.plan), ia_parametros: cadena(e.parametros) };
}
export function obtenerPilotos() {
	return pilotos.map((p) => ({ ...p }));
}
export function obtenerReferenciaImportador(generos: readonly string[] = generosPiloto) {
	return {
		prompt,
		prompt_version: prompt.match(/"prompt_version":\s*"extraccion\/([^"\s]+)"/)?.[1] ?? null,
		reglas_version: reglas.version as string,
		catalogo_revision: catalogo.estado.revision as number,
		fecha_consulta: catalogo.fecha_consulta as string,
		generos: [...generos],
		formas: catalogo.formas.map(
			(f: { slug: string; nombre: string; arquitecturas: { slug: string; nombre: string }[] }) => ({
				slug: f.slug,
				nombre: f.nombre,
				secciones: referencia.secciones.filter((s: { forma: string }) => s.forma === f.slug),
				arquitecturas: f.arquitecturas.map((a) => ({ slug: a.slug, nombre: a.nombre }))
			})
		)
	};
}
function leerMetadatos(raw: unknown, generos: readonly string[] = generosPiloto): MetadatosEditables {
	const m = objeto(raw);
	const literalGenero = cadena(m.genero_literal);
	const normalizarGenero = (v: string) => v.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replaceAll('_', ' ').trim();
	const generoLiteral = ['comedia', 'tragicomedia'].includes(normalizarGenero(literalGenero))
		? 'comedia_o_tragicomedia'
		: generos.find((g) => normalizarGenero(g) === normalizarGenero(literalGenero));
	return {
		titulo: cadena(m.titulo),
		autor_nombre: cadena(m.autor_nombre ?? m.autoria),
		genero: cadena(m.genero) || (literalGenero ? generoLiteral ?? '' : 'comedia_o_tragicomedia'),
		genero_literal: literalGenero,
		edicion_base: cadena(m.edicion_base),
		fecha_inicio: cadena(m.fecha_inicio),
		fecha_fin: cadena(m.fecha_fin),
		...(typeof m.inicio_inclusivo === 'boolean' ? { inicio_inclusivo: String(m.inicio_inclusivo) } : {}),
		...(typeof m.fin_inclusivo === 'boolean' ? { fin_inclusivo: String(m.fin_inclusivo) } : {}),
		...(typeof m.fecha_aproximada === 'boolean' ? { fecha_aproximada: String(m.fecha_aproximada) } : {}),
		fuente_fecha: cadena(m.fuente_fecha),
		fundamento_autoria: cadena(m.fundamento_autoria)
	};
}
const nombres = new Map<string, string>(
	catalogo.formas.map((f: { slug: string; nombre: string }) => [f.slug, f.nombre])
);
const nombresArquitectura = new Map<string, string>(
	catalogo.formas.flatMap(
		(f: { slug: string; arquitecturas: { slug: string; nombre: string }[] }) =>
			f.arquitecturas.map((a) => [`${f.slug}/${a.slug}`, a.nombre])
	)
);
function nombreDestino(destino: { forma_slug: string; arquitectura_slug: string | null }) {
	const forma = nombres.get(destino.forma_slug) ?? destino.forma_slug;
	if (!destino.arquitectura_slug) return forma;
	const arquitectura =
		nombresArquitectura.get(`${destino.forma_slug}/${destino.arquitectura_slug}`) ??
		destino.arquitectura_slug;
	return `${forma} — ${arquitectura}`;
}

function filasDeFicha(ficha: BorradorFichaMinima, notasOriginales: Registro[] | null = null) {
	return ficha.segmentos.map((s) => ({
		...s,
		longitud: comprobarLongitud(s),
		...(notasOriginales ? {notas_fuente:notasOriginales.filter(n=>s.origen.notas_ref.includes(n.id as string))
			.map(n=>({id:n.id as string,texto_literal:n.texto_literal as string,
				v_ini:n.v_ini as number | null,v_fin:n.v_fin as number | null,tramos_ref:n.tramos_ref as string[]}))} : {}),
		jornada: ficha.jornadas.find(j=>s.v_ini>=j.v_ini && s.v_fin<=j.v_fin)?.numero ?? null,
		extension:s.v_fin-s.v_ini+1,
		forma_nombre:s.identificacion?nombreDestino(s.identificacion):null,
		candidatas_nombres:s.candidatas.map(nombreDestino)
	}));
}

/** Lee la copia sin reinterpretar equivalencias. Los avisos de longitud usan la referencia
 * actual y no modifican los datos confirmados ni certifican el catálogo histórico. */
export function vistaDeFichaGuardada(ficha: FichaMinima, original: Registro,
	confirmacion: NonNullable<ResultadoVistaPrevia['confirmacion']>): ResultadoVistaPrevia {
	const notas=Array.isArray(original.notas)?original.notas.map(objeto)
		.filter(n=>typeof n.id==='string' && typeof n.texto_literal==='string'):null;
	const originales = new Map(filasDeRevision(original.tramos).map(fila => [fila.id, fila]));
	const filas = filasDeFicha(ficha, notas).map(fila => ({
		...fila,
		cifras_originales: (fila.origen.correcciones ?? []).flatMap(c => originales.get(c.tramo_ref) ?? [])
	}));
	return {persistido:true,confirmacion,formato:ficha.esquema,metadatos:{...leerMetadatos(ficha.metadatos),
		...leerEjecucion(ficha.procedencia.ejecucion ?? original.procedencia)},
		datos:ficha,resumen:{...resumirFichaMinima(ficha),segmentacion_confirmada:true},filas,errores:[],avisos:[]};
}

export function corregirFichaGuardada(ficha: FichaMinima, original: Registro, cambio: unknown) {
	const notas = Array.isArray(original.notas) ? original.notas.map(objeto).flatMap((nota) =>
		typeof nota.id === 'string' && typeof nota.texto_literal === 'string'
			? [{ id: nota.id, texto_literal: nota.texto_literal }] : []
	) : [];
	const corregida = aplicarEdiciones(ficha, [cambio], notas);
	for (const segmento of corregida.segmentos) segmento.segmentacion = 'confirmada';
	// La corrección métrica conserva el género de la importación ya confirmada.
	const validacion = validarFichaMinima(corregida, { catalogo: referencia });
	if (validacion.errores.length) {
		throw new Error(validacion.errores.map((e) => e.mensaje).join(' '));
	}
	corregida.comprobacion = {
		avisos_longitud: filasDeFicha(corregida, notas).flatMap((fila) =>
			fila.longitud?.estado === 'revisar'
				? [{ segmento_ref: fila.ref, v_ini: fila.v_ini, v_fin: fila.v_fin, mensaje: fila.longitud.mensaje! }]
				: []
		)
	};
	return corregida;
}

type EntradaLeida =
	| { entrada: Registro; limpio: string; mensaje: null }
	| { entrada: null; limpio: null; mensaje: string };

export function leerEntradaImportador(texto: string): EntradaLeida {
	if (texto.length > 2_000_000) {
		return { entrada: null, limpio: null, mensaje: 'El JSON supera el límite de 2 MB de texto.' };
	}
	const limpio = texto.trim().replace(/^```(?:json)?\s*\n([\s\S]*?)\n```$/i, '$1');
	if (!limpio) {
		return { entrada: null, limpio: null, mensaje: 'Pega el JSON de la extracción o carga una obra del piloto.' };
	}
	try {
		return { entrada: objeto(JSON.parse(limpio)), limpio, mensaje: null };
	} catch {
		return { entrada: null, limpio: null, mensaje: 'El texto no es JSON válido. Comprueba que has copiado el bloque completo.' };
	}
}

/** Los valores vacíos aportados expresamente sustituyen al original para poder borrar una fuente opcional. */
export function analizarEntrada(
	texto: string | EntradaLeida,
	cambios: Partial<MetadatosEditables> = {},
	ediciones: unknown = [],
	correspondencias: Correspondencia[] = [],
	revisionFuente: unknown = revisionVacia,
	generos: readonly string[] = generosPiloto
): ResultadoVistaPrevia {
	const catalogoImportacion = { ...referencia, generos };
	const resultado: ResultadoVistaPrevia = {
		persistido: false,
		confirmacion: null,
		formato: null,
		metadatos: { ...metadatosIniciales(), ...cambios },
		datos: null,
		resumen: null,
		filas: [],
		errores: [],
		avisos: []
	};
	try {
		const { entrada, limpio, mensaje } = typeof texto === 'string' ? leerEntradaImportador(texto) : texto;
		if (!entrada) throw new Error(mensaje);
		resultado.formato = cadena(entrada.esquema) || null;
		const minima =
			entrada.esquema === 'versologia-vista-previa-minima/0.2' ? objeto(entrada.datos) : entrada;
		const ejecucionOriginal = entrada.esquema === 'versologia-extraccion/0.1'
			? objeto(entrada.procedencia) : objeto(objeto(minima.procedencia).ejecucion);
		resultado.metadatos = { ...leerMetadatos(minima.metadatos, generos), ...leerEjecucion(ejecucionOriginal), ...cambios };
		const { ia_generador, ia_modelo, ia_modo, ia_plan, ia_parametros,
			inicio_inclusivo, fin_inclusivo, fecha_aproximada, genero_literal, ...datosObra } = resultado.metadatos;
		const metadatos = {
			...datosObra,
			fecha_inicio: resultado.metadatos.fecha_inicio.trim() ? Number(resultado.metadatos.fecha_inicio) : null,
			fecha_fin: resultado.metadatos.fecha_fin.trim() ? Number(resultado.metadatos.fecha_fin) : null,
			...(inicio_inclusivo === undefined ? {} : { inicio_inclusivo: inicio_inclusivo !== 'false' }),
			...(fin_inclusivo === undefined ? {} : { fin_inclusivo: fin_inclusivo !== 'false' }),
			...(fecha_aproximada === undefined ? {} : { fecha_aproximada: fecha_aproximada === 'true' }),
			fuente_fecha: resultado.metadatos.fuente_fecha.trim() || null,
			fundamento_autoria: resultado.metadatos.fundamento_autoria.trim() || null
		};
		let datos: BorradorFichaMinima;
		let finales = '';
		if (entrada.esquema === 'versologia-extraccion/0.1') {
			const esPiloto = huellasPiloto.has(sha(serializarCanonico(entrada)));
			const segmentacion = JSON.parse(segmentacionRaw);
			const decisiones = esPiloto
				? [
						...segmentacion.propuestas.filter(
							(p: Registro) => p.estado === 'resuelta_como_desviacion'
						),
						...segmentacion.observaciones.filter(
							(p: Registro) => p.accion === 'registrar_desviacion_de_metro'
						)
					].map((p: Registro) => ({ ...p, estado: 'acordada', fundamento: p.motivo }))
				: [];
			// Un obra_ref escrito a mano no basta para heredar una decisión particular del piloto.
			const reglasAplicables = {
				...reglas,
				reglas: reglas.reglas.filter((r: Registro) => esPiloto || !r.ambito)
			};
			// El original identifica la fuente y las decisiones particulares. Los metadatos
			// editables se corrigen en una copia antes de validar también la extracción.
			const completa = completarExtraccion(entrada);
			const filas = filasDeRevision(completa.tramos);
			const sin_jornadas = Array.isArray(completa.jornadas) && completa.jornadas.length === 0;
			resultado.revision_fuente = { filas, sin_jornadas };
			const revision = revisarFuente(completa, revisionFuente, filas);
			finales = revision.finales;
			if (finales && !sin_jornadas)
				throw new Error('Los finales manuales se usan cuando la tabla no trae jornadas.');
			const entradaCorregida = {
				...revision.fuente,
				metadatos: {
					genero_literal: null,
					observaciones: [],
					fuente_id: null,
					...objeto(completa.metadatos),
					titulo: metadatos.titulo.trim() || null,
					autoria: metadatos.autor_nombre.trim() || null,
					edicion_base: metadatos.edicion_base.trim() || null,
					fecha_inicio: resultado.metadatos.fecha_inicio.trim() ? metadatos.fecha_inicio : null,
					fecha_fin: resultado.metadatos.fecha_fin.trim() ? metadatos.fecha_fin : null,
					fuente_fecha: metadatos.fuente_fecha
				}
			};
			const normalizada = normalizarExtraccion(entradaCorregida, {
				reglas: reglasAplicables,
				catalogo,
				bibliografia: JSON.parse(bibliografiaRaw),
				decisiones
			});
			resultado.avisos.push(...normalizada.avisos_fuente.map(i => i.codigo === 'porcentaje_total_impreso'
				? { ...i, mensaje: localizarIncidencia(i.ruta) + ': ' + i.mensaje } : i));
			normalizada.revision_transcripcion = { sha256: sha(limpio) };
			normalizada.entradas_sha256 = {
				'equivalencias.propuestas.json': sha(reglasRaw),
				'reglas-longitud.json': sha(reglasLongitudRaw),
				'catalogo-referencia.json': sha(catalogoRaw),
				'bibliografia-contraste.json': sha(bibliografiaRaw),
				...(esPiloto ? { 'segmentacion.propuestas.json': sha(segmentacionRaw) } : {})
			};
			datos = prepararFichaMinima(normalizada, { genero: metadatos.genero, metadatos });
			for (const s of datos.segmentos) {
				const correcciones = (s.origen.tramos_ref ?? [s.origen.tramo_ref])
					.flatMap(ref => revision.porRef.get(ref) ?? []);
				if (correcciones.length) s.origen.correcciones = correcciones;
			}
			// Las correspondencias registradas completan lo que las reglas dejaron pendiente.
			aplicarCorrespondencias(datos, correspondencias, resultado.avisos);
			if (correspondencias.length)
				datos.procedencia.entradas_sha256['correspondencias_registradas'] = sha(serializarCanonico(correspondencias));
		} else if (minima.esquema === 'versologia-ficha-minima/0.2') {
			datos = {
				...minima,
				metadatos: { ...objeto(minima.metadatos), ...metadatos }
			} as FichaMinima;
		} else
			throw new Error(
				'Formato no admitido. Se acepta extracción 0.1, ficha mínima 0.2 o importación preparada 0.2.'
			);
		const rotulo = genero_literal?.trim();
		if (rotulo) datos.metadatos.genero_literal = rotulo;
		else delete datos.metadatos.genero_literal;
		if (entrada.esquema === 'versologia-extraccion/0.1' || Object.keys(ejecucionOriginal).length ||
			[ia_generador, ia_modelo, ia_modo, ia_plan, ia_parametros].some(Boolean)) {
			datos.procedencia.ejecucion = {
				generador: ia_generador?.trim() || null, modelo: ia_modelo?.trim() || null,
				modo: ia_modo?.trim() || null, plan: ia_plan?.trim() || null,
				parametros: ia_parametros?.trim() || null,
				prompt_version: cadena(ejecucionOriginal.prompt_version) || null
			};
		}
		let validacion = validarFichaMinima(datos, { catalogo: catalogoImportacion, vistaPrevia: true });
		if (!validacion.errores.length) try {
			const notas = entrada.esquema === 'versologia-extraccion/0.1' && Array.isArray(entrada.notas)
				? entrada.notas.map(objeto).filter((n) => typeof n.id === 'string' && typeof n.texto_literal === 'string')
					.map((n) => ({id: n.id as string, texto_literal: n.texto_literal as string})) : [];
			const editados = aplicarEdiciones(datos, ediciones, notas);
			// La confirmación pertenece al acto de guardar, no a la entrada de una IA.
			for (const s of editados.segmentos) s.segmentacion = 'provisional';
			const comprobacion = validarFichaMinima(editados, { catalogo: catalogoImportacion, vistaPrevia: true });
			if (comprobacion.errores.length)
				throw new Error(comprobacion.errores.map((e) => e.mensaje).join(' '));
			const pendientes = new Set(editados.segmentos
				.filter(s => !s.identificacion).map(s => s.origen.tramo_ref));
			const conflictosPendientes = new Set(datos.segmentos
				.filter(s => pendientes.has(s.origen.tramo_ref)).map(s => s.ref));
			resultado.avisos = resultado.avisos.filter(a =>
				a.codigo !== 'correspondencias_conflicto' || conflictosPendientes.has(a.ruta));
			datos = editados;
			validacion = comprobacion;
		} catch (error) {
			resultado.errores.push({
				codigo: 'edicion',
				ruta: 'segmentos',
				mensaje: error instanceof Error ? error.message : 'No se pudieron aplicar los cambios.'
			});
		}
		const completa = validarFichaMinima(datos, { catalogo: catalogoImportacion });
		if (!datos.jornadas.length && finales && !resultado.errores.length && !validacion.errores.length) {
			try {
				datos.jornadas = jornadasRevisadas(datos, finales);
				validacion = validarFichaMinima(datos, { catalogo: catalogoImportacion, vistaPrevia: true });
				resultado.avisos.push({
					codigo: 'jornadas_indicadas', ruta: 'jornadas',
					mensaje: 'Los límites de jornada proceden de la revisión editorial de esta importación.'
				});
			} catch (error) {
				resultado.errores.push({ codigo: 'limites_jornadas', ruta: 'jornadas',
					mensaje: error instanceof Error ? error.message : 'Revisa los límites de jornada.' });
			}
		}
		resultado.jornadas_pendientes = datos.jornadas.length === 0;
		if (resultado.jornadas_pendientes)
			resultado.avisos.push({ codigo: 'jornadas_pendientes', ruta: 'jornadas',
				mensaje: 'La tabla se puede revisar. Indica dónde termina cada jornada para poder guardarla.' });
		resultado.pendientes_metadatos = completa.errores.filter(e => e.ruta.startsWith('metadatos'));
		resultado.errores.push(...validacion.errores);
		resultado.avisos.push(...validacion.avisos);
		if (validacion.datos && !validacion.errores.length) {
			const ficha = validacion.datos;
			const notasOriginales =
				entrada.esquema === 'versologia-extraccion/0.1' && Array.isArray(entrada.notas)
					? entrada.notas
							.map(objeto)
							.filter((n) => typeof n.id === 'string' && typeof n.texto_literal === 'string')
					: null;
			resultado.datos = ficha;
			resultado.resumen = resumirFichaMinima(ficha, {vistaPrevia:true});
			resultado.filas = filasDeFicha(ficha,notasOriginales);
			ficha.comprobacion = { avisos_longitud: resultado.filas
				.filter((fila) => fila.longitud?.estado === 'revisar')
				.map((fila) => ({ segmento_ref: fila.ref, v_ini: fila.v_ini, v_fin: fila.v_fin, mensaje: fila.longitud!.mensaje! })) };
			for (const fila of resultado.filas) if (fila.longitud?.estado === 'revisar') {
				resultado.avisos.push({ codigo: 'longitud_metrica', ruta: `segmentos.${fila.ref}`,
					mensaje: `vv. ${fila.v_ini}–${fila.v_fin}: ${fila.longitud.mensaje}` });
			}
		}
	} catch (error) {
		if (error instanceof ErrorExtraccion) {
			resultado.errores.push(...error.incidencias.map(i => ({ ...i,
				mensaje: `${localizarIncidencia(i.ruta)}: ${i.mensaje}` })));
		} else resultado.errores.push({
			codigo: 'entrada',
			ruta: '',
			mensaje: error instanceof Error ? error.message : 'No se pudo interpretar la entrada.'
		});
	}
	resultado.avisos.push(
		{
			codigo: 'referencia_local',
			ruta: '',
			mensaje: `Ensayo con catálogo local de referencia (revisión ${catalogo.estado.revision}) y reglas ${reglas.version}. No comprueba el catálogo vivo ni crea una ficha.`
		},
		{
			codigo: 'cotejo_pendiente',
			ruta: '',
			mensaje:
				'Revisa los datos con las fotografías antes de guardar la importación.'
		}
	);
	return resultado;
}
