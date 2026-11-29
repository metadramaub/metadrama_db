/**
 * Migra una obra: lee el Excel que devolvió su editor y escribe la anotación nueva.
 *
 *   npm run migracion:aplicar -- --obra dido-y-eneas --simular
 *   npm run migracion:aplicar -- --obra dido-y-eneas
 *
 * **Con `--simular` no se toca la base.** Se hace el plan entero —las correcciones, las
 * anotaciones, lo que queda pendiente y por qué— y se escribe en `backups/migracion/`, que no está
 * versionado. Es lo que hay que leer antes de aplicar de verdad.
 *
 * Con `--simular --ensayar` se ejecuta además la transacción entera **y se deshace**. Es lo único
 * que responde a la pregunta que importa: si `guardar_anotacion_metrica` va a aceptar lo que se le
 * manda. Un plan puede estar bien escrito y que a una pregunta le falte una respuesta que solo la
 * función cuenta, y entonces la migración se cae al aplicarla. Escribe y deshace, así que fuera de
 * un ensayo deliberado no se usa.
 *
 * Sin `--simular`:
 *
 *   1. se comprueba que la obra está como se espera y se toma un snapshot suyo;
 *   2. **en una sola transacción**: las correcciones a las tablas legadas —renumeraciones por una
 *      laguna que no se contó, rangos, fusiones—, la anotación de cada secuencia por
 *      `guardar_anotacion_metrica` y el rastro en `migracion_secuencias`;
 *   3. se cuenta contra la base lo que se dice escrito, porque una transacción puede deshacerse sin
 *      que la CLI lo cuente como error.
 *
 * La identidad que se presta es la del **editor asignado**, no la de quien ejecuta: la anotación
 * queda firmada por quien la hizo en su día. `guardar_anotacion_metrica` pide el permiso sobre la
 * obra con `auth.uid()`, así que sin esa identidad la función niega.
 *
 * **No hay pausa de edición.** Se avisa al editor de que no toque la obra desde que devuelve el
 * Excel hasta que se le confirma la migración; aquí se comprueba, antes de escribir, que la obra
 * sigue teniendo los versos que el informe dijo.
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { query } from './lib/consulta-editorial.mjs';
import { tryQuery } from './lib/consulta.mjs';
import { cargarCatalogo } from './lib/metrica/catalogo.mjs';
import { cargarObras } from './lib/migracion/datos.mjs';
import { planificarObra } from './lib/migracion/aplicador.mjs';
import { conservarSubtipos } from './lib/migracion/conservar-subtipos.mjs';
import { leerRespuestas } from './lib/migracion/respuestas.mjs';
import {
	incorporarRespuestasAdicionales,
	prepararResoluciones
} from './lib/migracion/resoluciones.mjs';

const RAIZ = fileURLToPath(new URL('..', import.meta.url));
const RESPUESTAS = join(RAIZ, 'docs', 'dominio-metrico', 'migracion', 'respuestas');
const SALIDA = join(RAIZ, 'backups', 'migracion');

function argumentos(argv) {
	const opciones = { obra: null, simular: false, ensayar: false, respuestas: null };
	for (let i = 0; i < argv.length; i += 1) {
		if (argv[i] === '--obra') opciones.obra = argv[i + 1] ?? null;
		if (argv[i] === '--simular') opciones.simular = true;
		if (argv[i] === '--ensayar') opciones.ensayar = true;
		if (argv[i] === '--respuestas') opciones.respuestas = argv[i + 1] ?? null;
	}
	return opciones;
}

/**
 * Los motivos, sin repetir: una medida mal escrita se queja una vez por verso y por estrofa, y
 * ciento veintiocho líneas iguales esconden lo que hay debajo.
 */
function agrupados(mensajes) {
	const veces = new Map();
	for (const mensaje of mensajes) veces.set(mensaje, (veces.get(mensaje) ?? 0) + 1);
	return [...veces].map(([mensaje, n]) => (n === 1 ? mensaje : `${mensaje} (×${n})`));
}

const lit = (valor) =>
	valor === null || valor === undefined ? 'null' : `'${String(valor).replaceAll("'", "''")}'`;
const bool = (valor) => (valor === true ? 'true' : valor === false ? 'false' : 'null');
const scalar = (sql) => {
	const filas = query(sql);
	return filas.length === 0 ? null : Object.values(filas[0])[0];
};

// --------------------------------------------------------------------------
// El guion legible
// --------------------------------------------------------------------------

function guionDe(obra, plan, opciones) {
	const l = [];
	const w = (t = '') => l.push(t);
	const anotadas = plan.anotaciones.filter((a) => a.resultado !== 'pendiente');
	const pendientes = plan.anotaciones.filter((a) => a.resultado === 'pendiente');

	w(`# Migración de «${obra.titulo}»`);
	w();
	w(
		`${opciones.simular ? 'Simulación' : 'Aplicación'} del ${new Date().toISOString().slice(0, 19).replace('T', ' ')}.`
	);
	w(
		`${obra.secuencias.length} secuencias legadas · ${anotadas.length} se anotan · ` +
			`${pendientes.length} quedan pendientes · ${plan.correcciones.length} correcciones.`
	);
	w();
	if (resoluciones?.respuestas_adicionales?.length) {
		w('## Respuestas complementarias del IP');
		w();
		for (const fila of resoluciones.respuestas_adicionales) {
			w(`- **${fila.v_ini}–${fila.v_fin}**: ${fila.respuesta}. ${fila.motivo}`);
		}
		w();
	}

	w('## Correcciones a las tablas legadas');
	w();
	if (plan.correcciones.length === 0) w('Ninguna.');
	for (const correccion of plan.correcciones) w(`- ${correccion.descripcion}`);
	w();

	w('## Lo que se anota');
	w();
	for (const anotacion of anotadas) {
		const datos = anotacion.datos;
		const unidades = datos.unidades.filter((u) => u.realizacion_padre_id === null).length;
		w(
			`- **${datos.v_ini}–${datos.v_fin}** · ${anotacion.secuencia.forma_propuesta} · ` +
				`${anotacion.secuencia.arquitectura_propuesta ?? '—'} · ${unidades} estrofas · ` +
				`${datos.elecciones.length} respuestas · ${datos.desviaciones.length} desviaciones` +
				`${anotacion.resultado === 'fundida' ? ' · fundida' : ''}`
		);
		for (const aviso of anotacion.avisos ?? []) w(`  - ${aviso}`);
		for (const traslado of anotacion.traslados ?? []) {
			w(
				`  - Nota vv. ${traslado.origen.v_ini}–${traslado.origen.v_fin}: ${traslado.resolucion.destino}. ${traslado.resolucion.motivo ?? ''}`
			);
		}
	}
	if (anotadas.length === 0) w('Nada.');
	w();

	w('## Lo que queda pendiente');
	w();
	if (pendientes.length === 0 && plan.pendientes.length === 0) w('Nada: la obra se migra entera.');
	for (const anotacion of pendientes) {
		for (const motivo of agrupados(anotacion.motivos)) w(`- ${motivo}`);
	}
	for (const pendiente of plan.pendientes) w(`- ${pendiente}`);
	w();

	w('## El detalle, secuencia a secuencia');
	w();
	w('```json');
	w(
		JSON.stringify(
			anotadas.map((a) => a.datos),
			null,
			'\t'
		)
	);
	w('```');
	return l.join('\n');
}

// --------------------------------------------------------------------------
// Las sentencias
// --------------------------------------------------------------------------

/**
 * Renumerar la obra desde un verso: **cuenta los versos que la laguna no contó**.
 *
 * Un rango que empieza en el salto o después se desplaza entero; uno que lo contiene crece por el
 * final. Se mueven las secuencias, las estrofas anotadas, las caracterizaciones, las jornadas y los
 * cuadros, y el total de versos de la obra.
 */
function sentenciasDeRenumeracion(obraId, correccion) {
	const desde = correccion.desde_efectivo ?? correccion.desde;
	const n = Number(correccion.faltan);
	const mover = (tabla, condicion) => `
		update public.${tabla} t
		set v_ini = case when t.v_ini >= ${desde} then t.v_ini + ${n} else t.v_ini end,
			v_fin = case when t.v_fin >= ${desde} then t.v_fin + ${n} else t.v_fin end
		where ${condicion};`;
	return [
		mover('secuencias_metricas', `t.obra_id = ${lit(obraId)}::uuid and t.v_fin >= ${desde}`),
		`update public.secuencias_metricas t set n_versos = t.v_fin - t.v_ini + 1
		 where t.obra_id = ${lit(obraId)}::uuid and t.n_versos <> t.v_fin - t.v_ini + 1;`,
		mover(
			'secuencias_subtipos_estrofa',
			`t.secuencia_id in (select s.secuencia_id from public.secuencias_metricas s where s.obra_id = ${lit(obraId)}::uuid) and t.v_fin >= ${desde}`
		),
		mover(
			'secuencias_caracterizaciones_rango',
			`t.secuencia_id in (select s.secuencia_id from public.secuencias_metricas s where s.obra_id = ${lit(obraId)}::uuid) and t.v_fin >= ${desde}`
		),
		mover('jornadas', `t.obra_id = ${lit(obraId)}::uuid and t.v_fin >= ${desde}`),
		mover(
			'cuadros',
			`t.jornada_id in (select j.jornada_id from public.jornadas j where j.obra_id = ${lit(obraId)}::uuid) and t.v_fin >= ${desde}`
		),
		`update public.obras set total_versos = total_versos + ${n} where obra_id = ${lit(obraId)}::uuid;`
	];
}

function sentenciasDeCorreccion(obraId, correccion) {
	if (correccion.tipo === 'renumerar') return sentenciasDeRenumeracion(obraId, correccion);
	if (correccion.tipo === 'cierre_obra') {
		return [
			`do $cierre$ declare n integer; begin
		 update public.obras set total_versos = ${Number(correccion.v_fin)}
		 where obra_id = ${lit(obraId)}::uuid and total_versos = ${Number(correccion.v_fin_original)};
		 get diagnostics n = row_count;
		 if n <> 1 then raise exception 'Ha cambiado el total de la obra'; end if;
		 update public.jornadas set v_fin = ${Number(correccion.v_fin)}
		 where jornada_id = ${lit(correccion.jornada_id)}::uuid and obra_id = ${lit(obraId)}::uuid
		 and v_fin = ${Number(correccion.v_fin_original)};
		 get diagnostics n = row_count;
		 if n <> 1 then raise exception 'Ha cambiado el final de la jornada'; end if;
		 update public.cuadros set v_fin = ${Number(correccion.v_fin)}
		 where cuadro_id = ${lit(correccion.cuadro_id)}::uuid and jornada_id = ${lit(correccion.jornada_id)}::uuid
		 and v_fin = ${Number(correccion.v_fin_original)};
		 get diagnostics n = row_count;
		 if n <> 1 then raise exception 'Ha cambiado el final del cuadro'; end if;
		 end; $cierre$;`
		];
	}
	if (['subtipo', 'caracterizacion'].includes(correccion.tipo)) {
		const tabla =
			correccion.tipo === 'subtipo'
				? 'secuencias_subtipos_estrofa'
				: 'secuencias_caracterizaciones_rango';
		const clave =
			correccion.tipo === 'subtipo' ? 'subtipo_secuencia_id' : 'caracterizacion_rango_id';
		return [
			`update public.${tabla} set v_ini = ${Number(correccion.v_ini)}, v_fin = ${Number(correccion.v_fin)}
		 where ${clave} = ${lit(correccion.id)}::uuid;`
		];
	}
	if (correccion.tipo === 'texto') {
		const secuencia = correccion.tabla === 'secuencias_metricas';
		if (!secuencia && correccion.tabla !== 'comentarios_internos')
			throw new Error('Tabla de texto no admitida.');
		const columna = secuencia ? 'sinopsis' : 'comentario';
		const clave = secuencia ? 'secuencia_id' : 'comentario_id';
		return [
			`do $texto$ declare n integer; begin
		 update public.${correccion.tabla} set ${columna} = ${lit(correccion.texto)}
		 where ${clave} = ${lit(correccion.id)}::uuid and ${columna} = ${lit(correccion.original)};
		 get diagnostics n = row_count;
		 if n <> 1 then raise exception 'Ha cambiado un texto revisado; se cancela la migración'; end if;
		 end; $texto$;`
		];
	}

	if (correccion.tipo === 'rango') {
		return [
			`update public.secuencias_metricas
			 set v_ini = ${correccion.v_ini}, v_fin = ${correccion.v_fin},
				 n_versos = ${correccion.v_fin - correccion.v_ini + 1}
			 where secuencia_id = ${lit(correccion.secuencia_id)}::uuid;`
		];
	}

	if (correccion.tipo === 'fusion') {
		const superviviente = lit(correccion.secuencia_id);
		const absorbidas = correccion.absorbidas.map((a) => `${lit(a.secuencia_id)}::uuid`).join(', ');
		const i = correccion.indicadores;
		return [
			// Las estrofas y las caracterizaciones de las partes pasan a la secuencia que queda:
			// son lo que alguien miró verso a verso y no se pierde al fundir.
			`update public.secuencias_subtipos_estrofa set secuencia_id = ${superviviente}::uuid
			 where secuencia_id in (${absorbidas});`,
			`update public.secuencias_caracterizaciones_rango set secuencia_id = ${superviviente}::uuid
			 where secuencia_id in (${absorbidas});`,
			`update public.comentarios_internos set secuencia_id = ${superviviente}::uuid
			 where secuencia_id in (${absorbidas});`,
			`update public.secuencias_metricas
			 set v_fin = ${correccion.v_fin},
				 n_versos = ${correccion.v_fin - correccion.v_ini + 1},
				 inaugura_espacio = ${bool(i.inaugura_espacio)},
				 versos_partidos = ${bool(i.versos_partidos)},
				 evento_sobrenatural = ${bool(i.evento_sobrenatural)},
				 generos_intervinientes = ${i.generos_intervinientes ? `array[${i.generos_intervinientes.map(lit).join(', ')}]::text[]` : 'null'},
				 intervencion_figuras_donaire = ${lit(i.intervencion_figuras_donaire)},
				 intervencion_personajes_sobrenaturales = ${lit(i.intervencion_personajes_sobrenaturales)}
				 ${correccion.sinopsis ? `, sinopsis = ${lit(correccion.sinopsis)}` : ''}
			 where secuencia_id = ${superviviente}::uuid;`,
			`delete from public.secuencias_metricas where secuencia_id in (${absorbidas});`
		];
	}

	return [];
}

/** El rastro de una secuencia migrada, que se reescribe si la obra se vuelve a migrar. */
function sentenciaDeRastro(obraId, anotacion, correcciones, editorId) {
	const secuencia = anotacion.secuencia;
	const suyas = correcciones.filter((c) => c.secuencia_id === secuencia.secuencia_id);
	const respuestas = {
		via: secuencia.via,
		forma: secuencia.forma_propuesta,
		arquitectura: secuencia.arquitectura_propuesta,
		anotadas: secuencia.anotadas,
		derivadas: secuencia.derivadas,
		fuentes,
		decision_secuencia: resoluciones?.secuencias?.[secuencia.secuencia_id] ?? null,
		excel_y_complementos: [...respuestasLeidas.values()].filter((fila) => {
			const ids = fila.clave.split('|');
			return (
				ids.includes(secuencia.secuencia_id) ||
				(anotacion.traslados ?? []).some((t) => ids.includes(t.origen.caracterizacion_rango_id))
			);
		}),
		traslados: anotacion.traslados ?? []
	};
	return `
		insert into public.migracion_secuencias (
			secuencia_id, obra_id, anotacion_id, termino_legado, origen_termino_id, resultado,
			respuestas, correcciones, notas, migrada_por
		)
		values (
			${lit(secuencia.secuencia_id)}::uuid,
			${lit(obraId)}::uuid,
			(select anotacion_id from public.anotaciones_metricas
			 where secuencia_id = ${lit(secuencia.secuencia_id)}::uuid),
			${lit(secuencia.termino_legado)},
			-- El término legado por su identificador, mientras estrofa_tipo_id siga ahí: el rastro
			-- tiene que sobrevivir al día en que esa columna se retire.
			(select estrofa_tipo_id from public.secuencias_metricas
			 where secuencia_id = ${lit(secuencia.secuencia_id)}::uuid),
			${lit(anotacion.resultado)},
			${lit(JSON.stringify(respuestas))}::jsonb,
			${lit(JSON.stringify(suyas))}::jsonb,
			${lit((anotacion.motivos ?? anotacion.avisos ?? []).join(' ') || null)},
			${lit(editorId)}::uuid
		)
		on conflict (secuencia_id) do update set
			anotacion_id = excluded.anotacion_id,
			origen_termino_id = excluded.origen_termino_id,
			resultado = excluded.resultado,
			respuestas = excluded.respuestas,
			correcciones = excluded.correcciones,
			notas = excluded.notas,
			migrada_en = now(),
			migrada_por = excluded.migrada_por;`;
}

// --------------------------------------------------------------------------

const opciones = argumentos(process.argv.slice(2));
if (!opciones.obra) {
	console.error(
		'Falta --obra <slug>. Por ejemplo: npm run migracion:aplicar -- --obra dido-y-eneas --simular'
	);
	process.exit(1);
}

const ruta = opciones.respuestas ?? join(RESPUESTAS, `${opciones.obra}.xlsx`);
if (!existsSync(ruta)) {
	console.error(`No hay Excel devuelto en ${ruta}.`);
	process.exit(1);
}

console.log('Leyendo la base…');
const obras = cargarObras();
const obra = obras.find((o) => o.slug === opciones.obra);
if (!obra) {
	const completada = scalar(`select count(*) > 0 from public.anotaciones_metricas a
		join public.secuencias_metricas s using(secuencia_id) join public.obras o using(obra_id)
		where o.slug = ${lit(opciones.obra)}`);
	if (completada) {
		console.log(
			'La obra ya está anotada en V2 y no tiene secuencias legadas pendientes. No se modifica nada.'
		);
		process.exit(0);
	}
	console.error(
		`«${opciones.obra}» no tiene secuencias legadas que migrar. Las que hay: ${obras.map((o) => o.slug).join(', ')}`
	);
	process.exit(1);
}

const { porId: catalogo } = cargarCatalogo();
const metros = query('select metro_id, nombre, silabas from public.metros where activo');

console.log(`Leyendo ${ruta}…`);
const { respuestas, avisos } = await leerRespuestas(ruta);
const respuestasLeidas = respuestas;
for (const aviso of avisos) console.warn(`  ${aviso}`);
if (avisos.length > 0) throw new Error('Resolver los avisos del Excel antes de migrar.');
console.log(`  ${respuestas.size} respuestas con clave.`);

const rutaResoluciones = join(RESPUESTAS, `${opciones.obra}.resoluciones.json`);
const resoluciones = existsSync(rutaResoluciones)
	? JSON.parse(readFileSync(rutaResoluciones, 'utf8'))
	: null;
if (resoluciones && resoluciones.obra !== obra.slug)
	throw new Error('Las resoluciones son de otra obra.');
incorporarRespuestasAdicionales(respuestas, resoluciones?.respuestas_adicionales ?? []);
const huella = (fichero) => createHash('sha256').update(readFileSync(fichero)).digest('hex');
const fuentes = {
	excel: { archivo: ruta, sha256: huella(ruta) },
	resoluciones: resoluciones
		? { archivo: rutaResoluciones, sha256: huella(rutaResoluciones) }
		: null
};

// Una segunda pasada completa solo lo pendiente; nunca sobrescribe lo ya revisado en V2.
const existentes = query(`select a.secuencia_id from public.anotaciones_metricas a
	join public.secuencias_metricas s using (secuencia_id) where s.obra_id = ${lit(obra.obra_id)}::uuid`);
const idsExistentes = new Set(existentes.map((a) => a.secuencia_id));
const yaAnotadas = idsExistentes.size;
const notasEnSecuenciasV2 = Object.entries(resoluciones?.caracterizaciones ?? {})
	.filter(([, nota]) => nota.destino !== 'conservar' && idsExistentes.has(nota.origen.secuencia_id))
	.map(([id, nota]) => ({ id, ...nota.origen }));
const notasPorConciliar = notasEnSecuenciasV2.length === 0
	? []
	: query(`
	select c.v_ini, c.v_fin
	from jsonb_to_recordset(${lit(JSON.stringify(notasEnSecuenciasV2))}::jsonb)
		as nota(id uuid, secuencia_id uuid, v_ini int, v_fin int, observaciones text)
	join public.secuencias_caracterizaciones_rango c
		on c.caracterizacion_rango_id = nota.id and c.secuencia_id = nota.secuencia_id
	where c.observaciones is not distinct from nota.observaciones
	order by c.v_ini, c.v_fin`);
const rangosPorConciliar = notasPorConciliar
	.map(({ v_ini, v_fin }) => (v_ini === v_fin ? v_ini : `${v_ini}–${v_fin}`))
	.join(', ');
const avisoNotasV2 = rangosPorConciliar
	? `Queda por conciliar con las anotaciones V2 existentes el traslado de las marcas legadas de los vv. ${rangosPorConciliar}.`
	: null;
if (obra.fundibles.some((tramo) => tramo.some((s) => idsExistentes.has(s.secuencia_id)))) {
	throw new Error('Una fusión toca secuencias ya anotadas en V2; resolverla por separado.');
}
obra.secuencias = obra.secuencias.filter((s) => !idsExistentes.has(s.secuencia_id));
if (obra.secuencias.length === 0) {
	console.log('Todas las secuencias ya están anotadas en V2. No se modifica nada.');
	if (avisoNotasV2) console.log(avisoNotasV2);
	process.exit(0);
}
const preparada = prepararResoluciones(obra, respuestas, resoluciones, catalogo);
const plan = planificarObra(
	preparada.obra,
	preparada.respuestas,
	catalogo,
	metros,
	resoluciones?.caracterizaciones ?? {},
	resoluciones?.correcciones ?? []
);
if (avisoNotasV2) plan.pendientes.push(avisoNotasV2);
const anotadas = plan.anotaciones.filter((a) => a.resultado !== 'pendiente');
const pendientes = plan.anotaciones.filter((a) => a.resultado === 'pendiente');

mkdirSync(SALIDA, { recursive: true });
const guion = join(SALIDA, `${obra.slug}-${new Date().toISOString().slice(0, 10)}.md`);
writeFileSync(guion, `${guionDe(obra, plan, opciones)}\n`, 'utf-8');

console.log('');
console.log(`  ${plan.correcciones.length} correcciones a las tablas legadas`);
console.log(`  ${anotadas.length} secuencias se anotan`);
console.log(`  ${pendientes.length} secuencias quedan pendientes`);
for (const anotacion of pendientes) {
	for (const motivo of agrupados(anotacion.motivos)) console.log(`      ${motivo}`);
}
for (const pendiente of plan.pendientes) console.log(`      ${pendiente}`);
console.log('');
console.log(`El guion completo está en ${guion}`);

if (anotadas.length === 0) {
	console.error('No hay nada que escribir. Se deja la obra como está.');
	process.exit(1);
}

// --- Antes de escribir: que la obra siga siendo la que el informe leyó.
const editorId = scalar(
	`select editor_asignado from public.obras where obra_id = ${lit(obra.obra_id)}::uuid`
);
if (!editorId) {
	console.error('La obra no tiene editor asignado: sin identidad no se puede anotar.');
	process.exit(1);
}
if (yaAnotadas > 0 && plan.correcciones.some((c) => c.tipo === 'renumerar')) {
	console.error(
		`La obra tiene ${yaAnotadas} secuencias ya anotadas y el plan renumera la obra: una renumeración las desplazaría sin que nadie las revise. Hay que resolverlo a mano.`
	);
	process.exit(1);
}

// **La identidad prestada acompaña a toda la transacción.** `set_config(..., true)` vive hasta que
// la transacción acaba, y sin `auth.uid()` la función niega el permiso sobre la obra.
const identidad = `select set_config('request.jwt.claims', json_build_object('sub', ${lit(editorId)})::text, true);`;

if (opciones.simular) {
	if (!opciones.ensayar) {
		console.log('Simulación: no se ha tocado la base.');
		process.exit(0);
	}
	const ensayo = tryQuery(
		['begin;', ...sentenciasDeLaObra(), 'set constraints all immediate;', 'rollback;'].join('\n')
	);
	if (ensayo.error) {
		console.error(`El ensayo falló y se deshizo entero: ${ensayo.error}`);
		process.exit(1);
	}
	console.log('Ensayo: la transacción entera se ejecutó y se deshizo. La base queda como estaba.');
	process.exit(0);
}

console.log('Snapshot de las obras antes de tocar nada…');
const snapshot = spawnSync(process.execPath, [join(RAIZ, 'scripts', 'snapshot-obras.mjs')], {
	stdio: 'inherit'
});
if (snapshot.status !== 0) {
	console.error('El snapshot falló: no se migra sin copia.');
	process.exit(1);
}

function sentenciasDeLaObra() {
	const subtipos = conservarSubtipos(obra.secuencias, plan.subtipos);
	const traslados = anotadas.flatMap((a) => a.traslados ?? []);
	const origenes = traslados.map((t) => t.origen);
	const ids = anotadas.map((a) => `${lit(a.secuencia.secuencia_id)}::uuid`).join(', ');
	const comentarios = traslados.filter((t) => t.comentario);
	const actor = resoluciones?.responsable;
	if (comentarios.length && !actor)
		throw new Error('Falta el responsable del traslado a comentarios públicos.');
	return [
		identidad,
		// La transacción bloquea la tabla de obras, no la vista editorial con joins externos.
		`select 1 from public.obras where obra_id = ${lit(obra.obra_id)}::uuid for update;`,
		`select 1 from public.secuencias_metricas where obra_id = ${lit(obra.obra_id)}::uuid for update;`,
		`select 1 from public.secuencias_caracterizaciones_rango r
		 join public.secuencias_metricas s using(secuencia_id)
		 where s.obra_id = ${lit(obra.obra_id)}::uuid for update of r;`,
		`do $guardas$ begin
		 if ${resoluciones?.total_versos_original != null ? `(select total_versos from public.obras where obra_id = ${lit(obra.obra_id)}::uuid) <> ${Number(resoluciones.total_versos_original)}` : 'false'} then
		   raise exception 'Ha cambiado el total original de versos de la obra'; end if;
		 if exists (select 1 from jsonb_array_elements(${lit(
				JSON.stringify(
					obra.secuencias.map((s) => ({
						secuencia_id: s.secuencia_id,
						v_ini: s.v_ini,
						v_fin: s.v_fin,
						n_versos: s.n_versos,
						sinopsis: s.sinopsis,
						generos_intervinientes: s.generos_intervinientes,
						inaugura_espacio: s.inaugura_espacio,
						versos_partidos: s.versos_partidos,
						evento_sobrenatural: s.evento_sobrenatural
					}))
				)
			)}::jsonb) e left join public.secuencias_metricas s
		   on s.secuencia_id = (e->>'secuencia_id')::uuid
		   where s.secuencia_id is null or not (to_jsonb(s) @> e)) then
		   raise exception 'Ha cambiado una secuencia desde la lectura; no se migra'; end if;
		 if exists (select 1 from public.anotaciones_metricas where secuencia_id in (${ids})) then
		   raise exception 'Alguna secuencia se ha anotado desde que se leyó la obra'; end if;
		 if exists (select 1 from jsonb_array_elements(${lit(JSON.stringify(origenes))}::jsonb) e
		   left join public.secuencias_caracterizaciones_rango r
		     on r.caracterizacion_rango_id = (e->>'caracterizacion_rango_id')::uuid
		   where to_jsonb(r) is distinct from (e->'origen_original')) then
		   raise exception 'Ha cambiado una caracterización revisada; no se migra'; end if;
		 end; $guardas$;`,
		...plan.correcciones
			.filter((c) => ['subtipo', 'caracterizacion'].includes(c.tipo))
			.map((c) => {
				const tabla =
					c.tipo === 'subtipo'
						? 'secuencias_subtipos_estrofa'
						: 'secuencias_caracterizaciones_rango';
				const clave = c.tipo === 'subtipo' ? 'subtipo_secuencia_id' : 'caracterizacion_rango_id';
				return `do $origen$ begin if not exists(select 1 from public.${tabla} r
			 where ${clave} = ${lit(c.id)}::uuid and to_jsonb(r) @> ${lit(JSON.stringify(c.origen))}::jsonb)
			 then raise exception 'Ha cambiado un rango revisado'; end if; end; $origen$;`;
			}),
		...subtipos.antes,
		...plan.correcciones.flatMap((correccion) => sentenciasDeCorreccion(obra.obra_id, correccion)),
		...subtipos.despues,
		...anotadas.map(
			(anotacion) =>
				`select public.guardar_anotacion_metrica(${lit(JSON.stringify(anotacion.datos))}::jsonb);`
		),
		...plan.anotaciones.map((anotacion) =>
			sentenciaDeRastro(obra.obra_id, anotacion, plan.correcciones, editorId)
		),
		...(comentarios.length
			? [
					`do $actor$ begin if not exists(select 1 from public.editores e
		 join public.vocabularios v on v.termino_id = e.role
		 where e.user_id = ${lit(actor)}::uuid and v.termino in ('admin','ip'))
		 then raise exception 'El responsable del traslado no es admin o IP'; end if; end; $actor$;`
				]
			: []),
		...comentarios.map(
			(t) => `insert into public.comentarios_internos
		 (comentario_id, obra_id, secuencia_id, user_id, comentario, tipo_comentario_id,
		  visible_publico, publicado_por, publicado_at)
		 values (${lit(t.comentario.comentario_id)}::uuid, ${lit(obra.obra_id)}::uuid,
		 ${lit(t.origen.secuencia_id)}::uuid, ${lit(editorId)}::uuid, ${lit(t.comentario.comentario)},
		 (select termino_id from public.vocabularios where categoria='tipo_comentario' and termino='observacion_publica'),
		 true, ${lit(actor)}::uuid, now());`
		),
		// El origen completo ya está en el rastro. Solo se retiran filas convertidas;
		// el canto se mantiene y pierde únicamente la nota ya trasladada a desviación.
		...traslados.flatMap((t) =>
			t.retirar_caracterizacion
				? [
						`delete from public.secuencias_caracterizaciones_rango
			    where caracterizacion_rango_id = ${lit(t.origen.caracterizacion_rango_id)}::uuid;`
					]
				: t.limpiar_observaciones
					? [
							`update public.secuencias_caracterizaciones_rango set observaciones = null
				    where caracterizacion_rango_id = ${lit(t.origen.caracterizacion_rango_id)}::uuid;`
						]
					: []
		),
		`do $guardas$ begin
		 if exists(select 1 from jsonb_array_elements(${lit(JSON.stringify(comentarios.map((t) => t.comentario)))}::jsonb) e
		 left join public.comentarios_internos c on c.comentario_id = (e->>'comentario_id')::uuid
		 where c.comentario_id is null or c.comentario is distinct from e->>'comentario'
		   or not c.visible_publico or c.user_id <> ${lit(editorId)}::uuid) then
		   raise exception 'Falla el comentario público trasladado o su autoría'; end if;
		 if exists (select 1 from jsonb_array_elements(${lit(JSON.stringify(traslados))}::jsonb) e
		   where not exists (select 1 from public.migracion_secuencias m,
		     jsonb_array_elements(m.respuestas->'traslados') t
		     where m.obra_id = ${lit(obra.obra_id)}::uuid and t = e)) then
		   raise exception 'Falta el origen o la decisión en el rastro de las notas'; end if;
		 if (select count(*) from public.anotaciones_metricas a join public.secuencias_metricas s using(secuencia_id)
		   where s.obra_id = ${lit(obra.obra_id)}::uuid) <> ${yaAnotadas + anotadas.length} then
		   raise exception 'El recuento final no coincide con el plan'; end if;
		 end; $guardas$;`
	];
}

const sentencias = sentenciasDeLaObra();
console.log(`Escribiendo la obra en una transacción (${sentencias.length} sentencias)…`);
const escrita = tryQuery(`begin;\n${sentencias.join('\n')}\ncommit;`);
if (escrita.error) {
	console.error(`La transacción se deshizo entera: ${escrita.error}`);
	console.error('La obra se queda como estaba. El guion dice lo que se intentó escribir.');
	process.exit(1);
}

// **Lo que se dice escrito se cuenta contra la base.**
const escritas = Number(
	scalar(`select count(*)
		from public.anotaciones_metricas a
		join public.secuencias_metricas s using (secuencia_id)
		where s.obra_id = ${lit(obra.obra_id)}::uuid`)
);
const legadas = Number(
	scalar(
		`select count(*) from public.secuencias_metricas where obra_id = ${lit(obra.obra_id)}::uuid`
	)
);
console.log('');
console.log(`  ${escritas} secuencias anotadas de las ${legadas} que tiene la obra.`);
if (escritas !== anotadas.length + yaAnotadas) {
	console.log(`  DESCUADRE: se esperaban ${anotadas.length + yaAnotadas}.`);
}
if (pendientes.length > 0) {
	console.log(
		`  ${pendientes.length} secuencias siguen sin anotación: están en el guion, con su motivo.`
	);
}
console.log('');
console.log('Recalculando los datos públicos…');
query('select public.recompute_all();');
console.log('Hecho. Queda decirle al editor que ya puede revisar su obra en el dashboard.');
