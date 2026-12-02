import { separarRegimen } from '$lib/metrica/esquema-rima-escrito';
import { resolverCicloDeRima } from '$lib/metrica/ciclo-de-rima';
import { esExtensionExcepcional, rimaDelPatron } from '$lib/metrica/fragmentos';
import { medidaObservadaEn } from '$lib/metrica/medida-observada';
import { resolverRimaObservada } from '$lib/metrica/rima-observada';
import { normalizeRhymeSymbol, repartirNotacion } from '$lib/metrica/rhyme-notation';
import {
	continuaElPatron,
	detalleDeVersosAdicionales,
	leerMedidaYRima,
	structuralAdditionRanges,
	unidadesParaRimaAdicional
} from '$lib/metrica/structural-additions';
import type {
	PublicPatronMetro,
	PublicPatronRima,
	PublicPatronesConstruccion
} from '$lib/types/public-construccion-metrica.types';
import type { PublicFichaSecuencia } from '$lib/types/public-ficha.types';

type Tramo = { v_ini: number; v_fin: number };
type Celda = { silabas: number | null; rima: string | null; local?: string; corte?: boolean; laguna?: boolean };
type Anotacion = Tramo & { texto: string };
type Unidad = Tramo & { id: string; padre?: string; seccion?: string; arquitectura?: string };

export type FilaConstruccion = Tramo & {
	id: string;
	nombre: string;
	rotulo?: string;
	posiciones?: number[];
	palabrasFinales?: string[];
	notacion: string | null;
	datos: string[];
	marcas: Anotacion[];
	partes: FilaConstruccion[];
};

export function agruparUnidadesContiguas(filas: FilaConstruccion[]): FilaConstruccion[][] {
	const tramos: FilaConstruccion[][] = [];
	const agrupable = (f: FilaConstruccion) =>
		f.notacion && !f.rotulo && !f.marcas.length && !f.partes.length && !f.palabrasFinales?.length;
	for (const fila of filas) {
		const tramo = tramos.at(-1);
		const anterior = tramo?.at(-1);
		if (filas.length > 8 && tramo && anterior && agrupable(fila) && agrupable(anterior) &&
			anterior.v_fin + 1 === fila.v_ini && anterior.notacion === fila.notacion &&
			JSON.stringify(anterior.datos) === JSON.stringify(fila.datos)) {
			tramo.push(fila);
		} else {
			tramos.push([fila]);
		}
	}
	return tramos;
}

const rango = ({ v_ini, v_fin }: Tramo) =>
	Array.from({ length: v_fin - v_ini + 1 }, (_, indice) => v_ini + indice);
const dentro = (verso: number, tramo: Tramo) => verso >= tramo.v_ini && verso <= tramo.v_fin;

function medidaDelPatron(patron: PublicPatronMetro | undefined, posicion: number, longitud: number) {
	const serie = patron?.posiciones;
	if (!serie?.length || patron?.tipo_secuencia === 'abierta') return null;
	if (patron?.tipo_secuencia === 'ciclo') return serie[(posicion - 1) % serie.length] ?? null;
	return serie.length === longitud ? serie[posicion - 1] ?? null : null;
}

function signosDelCiclo(notacion: string | null | undefined) {
	return /^\[([A-Za-z–-]+)\]…$/u.exec((notacion ?? '').replace(/\s/gu, ''))?.[1]?.replaceAll('–', '-');
}

function signosDeRima(texto: string | null | undefined, longitud: number) {
	const { notacion } = separarRegimen(texto ?? '');
	const ciclo = signosDelCiclo(notacion);
	if (ciclo) return Array.from({ length: longitud }, (_, i) => ciclo[i % ciclo.length]).join('');
	const serie = rimaDelPatron(notacion);
	return serie?.length === longitud ? serie : null;
}

function lectura(celdas: Celda[]) {
	const conMedida = celdas.some((c) => c.silabas !== null);
	const conRima = celdas.some((c) => c.rima !== null);
	if (!conMedida && !conRima && !celdas.some((c) => c.laguna)) return null;
	const ambitos = new Set(celdas.filter((c) => c.rima && c.rima !== '-').map((c) => c.local));
	const usadas = new Set(celdas.filter((c) => !c.local).map((c) => c.rima?.toLowerCase()));
	const letras = new Map<string, string>();
	return celdas.map(({ silabas, rima, local, corte, laguna }, i) => {
		if (local && rima && rima !== '-' && ambitos.size > 1) {
			const clave = `${local}:${rima.toLowerCase()}`;
			if (!letras.has(clave)) {
				const libre = [...'abcdefghijklmnopqrstuvwxyz'].find((s) => !usadas.has(s)) ?? '?';
				letras.set(clave, libre);
				usadas.add(libre);
			}
			rima = letras.get(clave) ?? rima;
		}
		const letra = rima && rima !== '?' && rima.length === 1 ? normalizeRhymeSymbol(rima, silabas)
			: rima && silabas != null ? (silabas >= 9 ? rima.toUpperCase() : rima.toLowerCase()) : rima;
		const verso = laguna ? '□' : silabas == null && letra == null ? '?'
			: conMedida && conRima ? leerMedidaYRima(silabas, letra)
			: conMedida ? silabas ?? '?' : letra === '-' ? '–' : letra ?? '?';
		return i && corte ? `| ${verso}` : verso;
	}).join(' ');
}

export function construirSecuenciaPublica(secuencia: PublicFichaSecuencia, catalogo: PublicPatronesConstruccion | undefined) {
	if (!secuencia.construccion || !catalogo) return null;
	const { unidades: guardadas = [], medidas = [], repeticiones = [] } = secuencia.construccion;
	const identificadores = guardadas.map((u, indice) => u[5] ?? `#${indice}`);
	const unidades: Unidad[] = guardadas.map(([v_ini, v_fin, padre, seccion, propia], linea) => ({
		v_ini, v_fin, id: identificadores[linea], padre: padre === null ? undefined : identificadores[padre],
		seccion: seccion ?? undefined, arquitectura: propia ?? undefined
	}));
	const { arquitecturas = {}, secciones = {}, metros = {}, rimas = {}, variedades = {} } = catalogo;
	const arquitectura = arquitecturas[secuencia.arquitectura_id ?? ''];
	const rimaBase = rimas[arquitectura?.rima ?? ''];
	const cicloBase = signosDelCiclo(rimaBase?.notacion);
	const enlaces = rimaBase?.enlaces ?? [];
	const repeticionDePalabras = arquitectura?.repeticiones?.some((id) => catalogo.repeticiones?.[id]?.tipo === 'palabra_final');
	const cadenaDeRima = secuencia.nivel_estructural === 'serie' && cicloBase && enlaces.some(([a, b]) => a !== b);
	const nodos = new Map(unidades.map((unidad) => [unidad.id, unidad]));
	const ramas = new Map<string | undefined, Unidad[]>();
	for (const unidad of unidades) {
		const familia = ramas.get(unidad.padre) ?? [];
		familia.push(unidad);
		ramas.set(unidad.padre, familia);
	}
	const raices = ramas.get(undefined) ?? [];
	// El contenedor de una composición o de una tirada ocupa toda la secuencia. Las
	// unidades que contiene se leen directamente, aunque siga siendo el dueño de respuestas.
	const contenedor = raices.length === 1 && (!arquitectura?.longitud || (repeticionDePalabras && ramas.has(raices[0].id))) &&
		raices[0].v_ini === secuencia.v_ini && raices[0].v_fin === secuencia.v_fin ? raices[0] : undefined;
	const principales = contenedor ? ramas.get(contenedor.id) ?? [] : raices;
	const desviaciones = secuencia.desviaciones;
	const fragmentos = desviaciones.filter((d) => esExtensionExcepcional(d) && !continuaElPatron(d));
	const adicionales = structuralAdditionRanges(secuencia.v_ini, secuencia.v_fin, desviaciones);
	const lagunas = desviaciones.filter((d) => d.dimension === 'estructura' && d.relacion_norma === 'falta');
	const cambiaEstructura = desviaciones.some((d) => d.dimension === 'estructura' && d.relacion_norma !== 'falta');
	const sinPatron = [...adicionales, ...fragmentos];
	const versosDelPatron = (tramo: Tramo) => rango(tramo).filter((v) => !sinPatron.some((d) => dentro(v, d)));
	const celdas = new Map(rango(secuencia).map((v): [number, Celda] => [v, { silabas: null, rima: null }]));
	const datoPorUnidad = new Map<string | undefined, Set<string>>();
	const palabrasPorUnidad = new Map<string, string[]>();

	function agregarDato(unidad: string | undefined, texto: string | null | undefined) {
		if (!texto) return;
		const datos = datoPorUnidad.get(unidad) ?? new Set<string>();
		datos.add(texto);
		datoPorUnidad.set(unidad, datos);
	}

	// Una sección tratada puede cubrir varios nodos materiales. En un soneto, una sola
	// respuesta de cuartetos se reparte sobre ambos, dentro de ese soneto.
	function ambito(unidad: string | undefined, seccion: string | undefined, posicion?: number | null) {
		const base = nodos.get(unidad ?? '') ?? secuencia;
		const partes = seccion && nodos.get(unidad ?? '')?.seccion !== seccion
			? unidades.filter((p) => p.seccion === seccion && dentro(p.v_ini, base) && dentro(p.v_fin, base))
			: [];
		const destinos = partes.length > 0 ? partes : [base];
		const versos = [...new Set(destinos.flatMap(versosDelPatron))];
		return posicion ? versos.slice(posicion - 1, posicion) : versos;
	}

	function aplicarMetro(versos: number[], patron: string | undefined, base?: number | null) {
		versos.forEach((v, i) => {
			const medida = medidaDelPatron(metros[patron ?? ''], i + 1, versos.length) ?? base;
			const celda = celdas.get(v);
			if (medida != null && celda) celda.silabas = medida;
		});
	}

	function aplicarRima(versos: number[], texto: string | null | undefined, local?: string, patron?: PublicPatronRima) {
		const ciclo = signosDelCiclo(texto);
		const signos = ciclo && patron?.enlaces?.length
			? resolverCicloDeRima(ciclo, versos.length, patron.enlaces)
			: signosDeRima(texto, versos.length);
		if (!signos) return false;
		const cortes = texto && !texto.includes('…') ? repartirNotacion(texto, versos)?.cortes ?? [] : [];
		versos.forEach((v, i) => {
			const celda = celdas.get(v);
			if (celda) {
				celda.rima = signos[i] === '–' ? '-' : signos[i];
				celda.local = local;
				if (cortes.includes(v)) celda.corte = true;
			}
		});
		return true;
	}

	function aplicarBase(tramo: Tramo, base: typeof arquitectura | (typeof secciones)[string] | undefined) {
		const versos = versosDelPatron(tramo);
		aplicarMetro(versos, base?.metro, base?.base_silabas);
		const rima = rimas[base?.rima ?? ''];
		if (cadenaDeRima && tramo !== secuencia && rima === rimaBase) return;
		// El ciclo ABA de una ficha anterior carece de los enlaces que cambian las letras.
		if (secuencia.forma_slug === 'terceto_encadenado' && rima === rimaBase && !enlaces.length) return;
		aplicarRima(versos, rima?.notacion, undefined, rima);
	}

	aplicarBase(secuencia, arquitectura);
	function recorrer(unidad: Unidad) {
		const seccion = secciones[unidad.seccion ?? ''];
		const propia = arquitecturas[unidad.arquitectura ?? seccion?.arquitectura ?? ''];
		if (propia || !unidad.padre) aplicarBase(unidad, propia ?? arquitectura);
		aplicarBase(unidad, seccion);
		for (const parte of ramas.get(unidad.id) ?? []) recorrer(parte);
	}
	raices.forEach(recorrer);

	function amplitud(unidad: string | null | undefined) {
		const tramo = nodos.get(unidad ?? '') ?? secuencia;
		return tramo.v_fin - tramo.v_ini;
	}
	const porAmbito = <T>(filas: T[], unidad: (fila: T) => string | null | undefined, seccion: (fila: T) => string | null | undefined = () => null) =>
		[...filas].sort((a, b) => amplitud(unidad(b)) - amplitud(unidad(a)) ||
			Number(Boolean(unidad(a))) - Number(Boolean(unidad(b))) || Number(Boolean(seccion(a))) - Number(Boolean(seccion(b))));

	for (const respuesta of porAmbito(secuencia.variedades, (e) => e.realizacion_id)) {
		const variedad = variedades[respuesta.variedad_id];
		const unidad = respuesta.realizacion_id ?? undefined;
		const versos = ambito(unidad, undefined);
		aplicarMetro(versos, variedad?.metro);
		const patronRima = rimas[variedad?.rima ?? ''];
		const aplicada = aplicarRima(versos, patronRima?.notacion, undefined, patronRima);
		const nombre = variedad?.nombre ?? respuesta.variedad_nombre;
		if (!aplicada) {
			for (const rotulo of nombre.split(' · ')) {
				if (!/^[A-Z]\d*$/u.test(rotulo)) agregarDato(unidad, rotulo);
			}
		}
	}
	for (const respuesta of porAmbito(medidas, (e) => e.unidad, (e) => e.seccion)) {
		const versos = ambito(respuesta.unidad, respuesta.seccion, respuesta.posicion);
		const serie = respuesta.texto?.trim().split(/\s+/u).map(Number);
		if (respuesta.patron) aplicarMetro(versos, respuesta.patron);
		if (respuesta.silabas || (serie?.length === versos.length && serie.every((n) => Number.isInteger(n) && n > 0))) {
			versos.forEach((v, i) => {
				const celda = celdas.get(v);
				if (celda) celda.silabas = respuesta.silabas ?? serie?.[i] ?? null;
			});
		} else if (respuesta.texto) {
			agregarDato(respuesta.unidad, `Medida anotada: ${respuesta.texto}`);
		}
	}
	for (const respuesta of porAmbito(secuencia.esquemas_rima, (e) => e.realizacion_id, (e) => e.seccion_id)) {
		const unidad = respuesta.realizacion_id ?? undefined;
		const { notacion, regimen } = separarRegimen(respuesta.notacion ?? '');
		const versos = ambito(unidad, respuesta.seccion_id ?? undefined, respuesta.posicion_unidad);
		const local = respuesta.realizacion_seccion_id ?? (unidad ? nodos.get(unidad)?.seccion : undefined);
		const patron = !unidad && notacion === rimaBase?.notacion ? rimaBase : undefined;
		if (notacion && !aplicarRima(versos, notacion, local ? unidad : undefined, patron)) {
			agregarDato(unidad, respuesta.seccion_nombre ? `${respuesta.seccion_nombre}: ${notacion}` : notacion);
		}
		if (regimen) agregarDato(unidad, `Rima ${regimen}`);
	}

	for (const fragmento of fragmentos) {
		const { forma_del_tramo: forma, posiciones_del_patron: posiciones } = fragmento;
		const versos = rango(fragmento);
		const propia = forma ? Object.values(arquitecturas).find((a) =>
			a.slug === forma.arquitectura_slug && a.forma_slug === forma.forma_slug) : undefined;
		const patron = propia ?? arquitectura;
		if (propia || fragmento.tratamiento_extension === 'misma_forma') {
			aplicarMetro(versos, patron?.metro, patron?.base_silabas);
		}
		if (posiciones?.length === versos.length && patron) {
			const longitud = patron.longitud ?? secuencia.patron_metro_base?.length ?? 0;
			const letras = signosDeRima(rimas[patron.rima ?? '']?.notacion ?? secuencia.patron_rima_base, longitud);
			versos.forEach((v, i) => {
				const celda = celdas.get(v);
				const posicion = posiciones[i];
				if (!celda) return;
				celda.silabas = medidaDelPatron(metros[patron.metro ?? ''], posicion, longitud) ??
					patron.base_silabas ?? secuencia.patron_metro_base?.[posicion - 1] ?? null;
				celda.rima = letras?.[posicion - 1] ?? null;
			});
		}
		const rimaLocal = propia || fragmento.tratamiento_extension === 'misma_forma' ? patron?.rima : undefined;
		aplicarRima(versos, forma?.esquema ?? fragmento.notacion_rima_del_tramo ?? rimas[rimaLocal ?? '']?.notacion);
	}

	const medidasObservadas = desviaciones.flatMap((d) => d.dimension === 'metro' && d.metro_observado?.silabas
		? [{ v_ini: d.v_ini, v_fin: d.v_fin, silabas: d.metro_observado.silabas }] : []);
	const rimaObservada = resolverRimaObservada(secuencia.v_ini, secuencia.v_fin, null, desviaciones);
	const desviacionesMetro = desviaciones.filter((d) => d.dimension === 'metro');
	const desviacionesRima = desviaciones.filter((d) => d.dimension === 'rima');
	const detalleAdicional = new Map(detalleDeVersosAdicionales(desviaciones).map((d) => [d.verso, d]));
	const repeticionesTextuales = secuencia.caracterizaciones_rango.filter((c) => c.tipo_caracterizacion_rango_term === 'repeticion');
	const marcasPorVerso = new Map<number, string[]>();
	const marcar = (v: number, texto: string) => marcasPorVerso.set(v, [...(marcasPorVerso.get(v) ?? []), texto]);
	for (const [v, celda] of celdas) {
		const adicional = adicionales.some((d) => dentro(v, d));
		const laguna = lagunas.some((d) => dentro(v, d));
		if (laguna) {
			// La numeración ya reserva esta posición. La pauta se aplica antes de ocultar el verso ausente.
			celda.laguna = true;
			celda.silabas = null;
			celda.rima = null;
			marcar(v, 'Laguna textual');
			continue;
		}
		const medida = medidaObservadaEn(medidasObservadas, v);
		const datoAdicional = detalleAdicional.get(v);
		const rima = rimaObservada.posicion(v);
		const cambiaMetro = desviacionesMetro.some((d) => dentro(v, d));
		const cambiaRima = desviacionesRima.some((d) => dentro(v, d));
		if (cambiaMetro || datoAdicional?.silabas != null) celda.silabas = datoAdicional?.silabas ?? medida ?? null;
		if (cambiaRima || rima.desviacion) celda.rima = rima.signo;
		if (cambiaMetro) marcar(v, 'Cambio de medida');
		if (cambiaRima) marcar(v, 'Cambio de rima');
		if (adicional) marcar(v, 'Verso adicional');
		if (repeticionesTextuales.some((d) => dentro(v, d))) marcar(v, 'Repetición textual');
	}
	for (const d of desviaciones) {
		if (d.dimension === 'metro' || d.dimension === 'rima') continue;
		if (lagunas.includes(d) || adicionales.some((a) => dentro(d.v_ini, a) && dentro(d.v_fin, a) && continuaElPatron(d))) continue;
		const texto = d.dimension === 'repeticion' ? 'Cambio en la repetición'
			: d.dimension === 'rasgo' ? 'Desviación de un rasgo'
			: fragmentos.includes(d) ? 'Extensión excepcional' : 'Cambio en la estructura';
		for (const verso of rango(d)) if (celdas.has(verso)) marcar(verso, texto);
	}
	for (const respuesta of repeticiones) {
		const patron = catalogo.repeticiones?.[respuesta.patron ?? ''];
		const unidad = respuesta.unidad ? nodos.get(respuesta.unidad) : secuencia;
		const partes = patron?.materializa_seccion_id && unidad ? unidades.filter((p) =>
			p.seccion === patron.materializa_seccion_id && dentro(p.v_ini, unidad) && dentro(p.v_fin, unidad)) : [];
		const destinos = partes.length === 1 ? [partes[0].id] : [respuesta.unidad];
		for (const destino of destinos) {
			const dato = respuesta.texto ?? patron?.nombre;
			agregarDato(destino, respuesta.posicion && dato ? `Posición ${respuesta.posicion}: ${dato}` : dato);
		}
	}
	for (const id of arquitectura?.repeticiones ?? []) {
		const patron = catalogo.repeticiones?.[id];
		if (!patron || repeticiones.some((r) => r.patron === id)) continue;
		agregarDato(undefined, patron.nombre);
		if (patron.tipo === 'palabra_final' && !cambiaEstructura && !desviaciones.some((d) => d.dimension === 'repeticion')) {
			const composiciones = contenedor ? [principales] : raices.map((u) => ramas.get(u.id) ?? []);
			for (const partes of composiciones) {
				partes.forEach((unidad, i) => {
					const posiciones = (patron.posiciones ?? []).filter((p) => p.bloque === i + 1);
					if (posiciones.length === unidad.v_fin - unidad.v_ini + 1 &&
						posiciones.every((p, j) => p.posicion === j + 1 && p.etiqueta && !p.condicion)) {
						palabrasPorUnidad.set(unidad.id, posiciones.map((p, j) =>
							celdas.get(unidad.v_ini + j)?.laguna ? '□' : p.etiqueta!));
					}
				});
			}
			if (palabrasPorUnidad.size) agregarDato(undefined, 'Las letras indican el orden de las palabras finales según la pauta de la forma.');
		}
	}
	const rasgosMostrados = new Set<string>();
	const cicloAsonante = cicloBase?.toLowerCase() === '-a' && enlaces.every(([origen, destino]) => origen === 2 && destino === 2);
	const asonanciaConExcepciones = cambiaEstructura || desviaciones.some((d) => d.dimension === 'rima');
	const densidades = { total: 'Rima en toda la tirada', mayoritaria: 'Rima mayoritaria',
		esporadica: 'Rima esporádica', ninguna: 'Cuerpo sin rima' };
	for (const rasgo of secuencia.rasgos) {
		const unidad = rasgo.realizacion_id ?? undefined;
		if (unidad && !nodos.has(unidad)) continue;
		let dato: string | undefined;
		switch (rasgo.rasgo_slug) {
			case 'vocales_asonancia':
				if (!rasgo.valor_nombre?.trim()) continue;
				datoPorUnidad.get(unidad)?.delete('Rima asonante');
				dato = `Asonancia ${rasgo.valor_nombre}`;
				if (cicloAsonante) dato += asonanciaConExcepciones
					? ' en los pares, con excepciones' : ' en los versos pares de la tirada';
				break;
			case 'densidad_de_rima':
				if (secuencia.nivel_estructural === 'serie') dato = densidades[rasgo.valor_slug as keyof typeof densidades];
				break;
			case 'organizacion_en_pareados':
				if (secuencia.nivel_estructural === 'serie') {
					dato = rasgo.valor_slug === 'ninguna' ? undefined : `Pareados ${rasgo.valor_nombre.toLocaleLowerCase('es')}`;
					if (rasgo.valor_slug === 'ninguna') rasgosMostrados.add(rasgo.eleccion_id);
				}
				break;
			case 'distico_final':
				if (secuencia.nivel_estructural === 'serie' && rasgo.valor_slug === 'presente') dato = 'Cierre en dístico';
				break;
		}
		if (!dato) continue;
		agregarDato(unidad, dato);
		rasgosMostrados.add(rasgo.eleccion_id);
	}

	const fines = new Map(principales.map((u) => [u.id, u.v_fin]));
	const sueltos = adicionales.flatMap((tramo) => {
		if (principales.some((u) => dentro(tramo.v_ini, u) && dentro(tramo.v_fin, u))) return [];
		const candidatas = unidadesParaRimaAdicional(tramo.v_ini, principales);
		const inicioRegistrado = detalleAdicional.get(tramo.v_ini)?.unidad_rima;
		const unidad = principales.find((u) => u.v_ini === inicioRegistrado) ??
			(candidatas.length === 1 ? principales.find((u) => u === candidatas[0]) : undefined);
		if (!unidad || fines.get(unidad.id) !== tramo.v_ini - 1) return [tramo];
		fines.set(unidad.id, tramo.v_fin);
		return [];
	});

	function marcas(versos: number[]): Anotacion[] {
		const resultado: Anotacion[] = [];
		const ultimas = new Map<string, Anotacion>();
		for (const verso of versos) {
			for (const texto of marcasPorVerso.get(verso) ?? []) {
				const anterior = ultimas.get(texto);
				if (anterior?.v_fin === verso - 1) anterior.v_fin = verso;
				else {
					const marca = { v_ini: verso, v_fin: verso, texto };
					resultado.push(marca);
					ultimas.set(texto, marca);
				}
			}
		}
		return resultado;
	}

	function fila(id: string, nombre: string, tramo: Tramo, partes: FilaConstruccion[] = []): FilaConstruccion {
		const versos = rango(tramo);
		const celdasDeLaFila = versos.map((v) => ({ ...(celdas.get(v) ?? { silabas: null, rima: null }),
			corte: celdas.get(v)?.corte || partes.some((p) => p.v_ini === v) }));
		// El detalle de las secciones es más legible que una hilera de signos
		// sin determinar en una composición de medida y rima independientes.
		const incompleta = partes.length && celdasDeLaFila.some((c) => c.silabas == null || c.rima == null);
		return {
			id, nombre, v_ini: tramo.v_ini, v_fin: tramo.v_fin,
			notacion: incompleta ? null : lectura(celdasDeLaFila) ??
				(versos.some((v) => marcasPorVerso.has(v)) ? versos.map(() => '?').join(' ') : null),
			datos: [...(datoPorUnidad.get(id) ?? [])],
			marcas: marcas(versos.filter((v) => !partes.some((p) => dentro(v, p)))),
			palabrasFinales: palabrasPorUnidad.get(id),
			partes
		};
	}

	function filaUnidad(u: Unidad): FilaConstruccion {
		const seccion = secciones[u.seccion ?? ''];
		const propia = arquitecturas[u.arquitectura ?? ''];
		const partes = (ramas.get(u.id) ?? []).map(filaUnidad);
		const nombre = seccion?.nombre ?? propia?.forma ?? arquitectura?.forma ?? secuencia.forma_nombre;
		const hermanas = (ramas.get(u.padre) ?? []).filter((p) => p.seccion === u.seccion);
		const ordinal = hermanas.length > 1 ? (hermanas.findIndex((p) => p.id === u.id) + 1) : null;
		return { ...fila(u.id, ordinal ? `${nombre} ${ordinal}` : nombre, {
			v_ini: u.v_ini, v_fin: fines.get(u.id) ?? u.v_fin
		}, partes), rotulo: seccion?.nombre ?? (propia && propia.forma !== arquitectura?.forma ? propia.forma : undefined) };
	}
	const filas = [
		...principales.map(filaUnidad),
		...fragmentos.map((d, i) => {
			const resultado = fila(`fragmento-${i}`, d.forma_del_tramo?.forma ?? 'Fragmento', d);
			resultado.rotulo = resultado.nombre;
			resultado.posiciones = d.posiciones_del_patron ?? undefined;
			return resultado;
		}),
		...sueltos.map((d, i) => ({ ...fila(`adicional-${i}`, 'Versos adicionales', d),
			rotulo: d.v_ini === d.v_fin ? 'Verso adicional' : 'Versos adicionales' }))
	].sort((a, b) => a.v_ini - b.v_ini);

	const datos = [...new Set([...(datoPorUnidad.get(undefined) ?? []), ...(datoPorUnidad.get(contenedor?.id) ?? [])])];
	const tirada = principales.length === 0;
	const versosTirada = tirada ? versosDelPatron(secuencia) : [];
	const celdasTirada = versosTirada.map((v) => celdas.get(v)!);
	const marcasTirada = marcas(versosTirada);
	const patronMetro = metros[arquitectura?.metro ?? ''];
	const medidasAdmitidas = patronMetro?.medidas_admitidas;
	if (tirada && medidasAdmitidas?.length && celdasTirada.some((c) => c.silabas == null)) {
		datos.unshift(`Medidas del catálogo: ${new Intl.ListFormat('es').format(medidasAdmitidas.map(String))} sílabas`);
		datos.push('El registro de la tirada no indica qué medida tiene cada verso.');
	}
	const medida = celdasTirada[0]?.silabas;
	const uniforme = tirada && medida != null && celdasTirada.every((c) => c.silabas === medida);
	const extensa = tirada && celdasTirada.length > 28;
	const signosCiclo = tirada && !cadenaDeRima ? [
		...secuencia.esquemas_rima.map((e) => separarRegimen(e.notacion ?? '').notacion),
		rimaBase?.notacion
	].map(signosDelCiclo).find((signos) => signos && celdasTirada.every((c, i) =>
		c.rima === signos[i % signos.length])) : undefined;
	const muestraCiclica = tirada && !cadenaDeRima && (signosCiclo ??
		((asonanciaConExcepciones || lagunas.length > 0) && cicloAsonante ? cicloBase : undefined));
	const cicloTirada = muestraCiclica && celdasTirada.length > muestraCiclica.length * 2
		? lectura(Array.from({ length: muestraCiclica.length * 2 }, (_, i) => ({
			rima: muestraCiclica[i % muestraCiclica.length],
			silabas: medidaDelPatron(patronMetro, i + 1, muestraCiclica.length) ?? arquitectura?.base_silabas ??
				(uniforme ? medida : null)
		})))
		: null;
	const sinRimaAnotada = celdasTirada.every((c) => c.rima == null);
	const sueltosTirada = extensa && celdasTirada.every((c) => c.rima === '-');
	const rimaInteriorEnlazada = rimaBase?.encadenamiento_interior ||
		(!rimaBase?.notacion && secuencia.forma_slug === 'endecasilabo_encadenado');
	const medidaFijaDelPatron = patronMetro?.posiciones?.length === 1 ? medidaDelPatron(patronMetro, 1, 1) : null;
	const enlaceInterior = rimaInteriorEnlazada
		? { medida: arquitectura?.base_silabas ?? medidaFijaDelPatron ?? (uniforme ? medida : null) }
		: null;
	if (sueltosTirada && !datos.includes('Cuerpo sin rima')) datos.push('Versos sueltos');

	const esTerceto = secuencia.forma_slug === 'terceto_encadenado';
	const periodo = cadenaDeRima && cicloBase ? cicloBase.length : 0;
	const versosCadena = periodo ? versosDelPatron(secuencia) : [];
	const remate = arquitectura?.remate_versos ?? 0;
	const resto = periodo ? versosCadena.length % periodo : 0;
	const permiteInferir = periodo > 0 && !principales.length && !cambiaEstructura && (resto === 0 || resto === remate);
	const bloquesCadena = periodo ? (permiteInferir
		? Array.from({ length: Math.ceil(versosCadena.length / periodo) }, (_, i) => {
			const inicio = i * periodo;
			const esRemate = resto > 0 && inicio + periodo > versosCadena.length;
			const bloque = fila(`cadena-${i}`, secuencia.forma_nombre, {
				v_ini: versosCadena[inicio], v_fin: versosCadena[Math.min(inicio + periodo, versosCadena.length) - 1]
			});
			return { ...bloque, rotulo: esRemate ? 'Remate' : undefined };
		})
		: filas.filter((f) => !f.id.startsWith('fragmento-') && !f.id.startsWith('adicional-'))) : [];
	const hayRemate = bloquesCadena.at(-1)?.rotulo === 'Remate';
	const cantidadCadena = bloquesCadena.filter((f) => f.rotulo !== 'Remate').length;
	const cadena = bloquesCadena.length ? {
		filas: bloquesCadena,
		titulo: esTerceto ? `${cantidadCadena} tercetos encadenados${hayRemate ? ' y un verso de remate' : ''}`
			: 'Rima enlazada entre grupos',
		marcas: bloquesCadena.flatMap((f) => f.marcas)
	} : null;
	if (esTerceto && !cadena) datos.push('La rima del segundo verso enlaza con el primero y el tercero del terceto siguiente.');
	const notacionTirada = !cadena && tirada && !(extensa && uniforme && !marcasTirada.length &&
		(cicloTirada || sinRimaAnotada || sueltosTirada))
		? lectura(celdasTirada) ?? (marcasTirada.length ? versosTirada.map(() => '?').join(' ') : null) : null;
	if (extensa && uniforme && !cadena && !cicloTirada && !notacionTirada && enlaceInterior?.medida == null) {
		datos.unshift(`${medida} sílabas por verso`);
	}
	const nombresDeUnidad = new Set(principales.map((u) =>
		(secciones[u.seccion ?? '']?.nombre ?? arquitecturas[u.arquitectura ?? '']?.forma ?? secuencia.forma_nombre).trim() || 'Unidad'
	));
	const unidadContada = nombresDeUnidad.size === 1 && filas.length === principales.length
		? [...nombresDeUnidad][0].toLocaleLowerCase('es') : 'unidad';
	return {
		filas: cadena ? filas.filter((f) => !bloquesCadena.includes(f)) : filas,
		datos, notacionTirada, versosTirada, cicloTirada, cadena, enlaceInterior,
		cicloConExcepciones: Boolean(cicloTirada && desviaciones.length),
		marcas: cadena ? [] : marcasTirada, rasgosMostrados, unidadContada
	};
}
