import { separarRegimen } from '$lib/metrica/esquema-rima-escrito';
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
	PublicPatronesConstruccion
} from '$lib/types/public-construccion-metrica.types';
import type { PublicFichaSecuencia } from '$lib/types/public-ficha.types';

type Tramo = { v_ini: number; v_fin: number };
type Celda = { silabas: number | null; rima: string | null; local?: string; corte?: boolean };
type Anotacion = Tramo & { texto: string };
type Unidad = Tramo & { id: string; padre?: string; seccion?: string; arquitectura?: string };

export type FilaConstruccion = Tramo & {
	id: string;
	nombre: string;
	notacion: string | null;
	datos: string[];
	marcas: Anotacion[];
	partes: FilaConstruccion[];
};

type PatronResumen = { notacion: string; datos: string[]; cantidad: number };

function resumirPatrones(filas: FilaConstruccion[]): PatronResumen[] {
	const marcasEnLaUnidad = (fila: FilaConstruccion): boolean =>
		fila.marcas.length > 0 || fila.partes.some(marcasEnLaUnidad);
	if (filas.length < 2 || filas.some((fila) => !fila.notacion || marcasEnLaUnidad(fila))) return [];
	const patrones = new Map<string, PatronResumen>();
	for (const { notacion, datos } of filas) {
		if (!notacion) continue;
		const clave = JSON.stringify([notacion, datos]);
		const anterior = patrones.get(clave);
		if (anterior) anterior.cantidad += 1;
		else patrones.set(clave, { notacion, datos, cantidad: 1 });
	}
	if (patrones.size === 1 || (filas.length > 8 && patrones.size <= 3 && filas.every((f) => !f.partes.length))) {
		return [...patrones.values()];
	}
	return [];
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
	if (!conMedida && !conRima) return null;
	const ambitos = new Set(celdas.filter((c) => c.rima && c.rima !== '-').map((c) => c.local));
	const usadas = new Set(celdas.filter((c) => !c.local).map((c) => c.rima?.toLowerCase()));
	const letras = new Map<string, string>();
	return celdas.map(({ silabas, rima, local, corte }, i) => {
		if (local && rima && rima !== '-' && ambitos.size > 1) {
			const clave = `${local}:${rima.toLowerCase()}`;
			if (!letras.has(clave)) {
				const libre = [...'abcdefghijklmnopqrstuvwxyz'].find((s) => !usadas.has(s)) ?? '?';
				letras.set(clave, libre);
				usadas.add(libre);
			}
			rima = letras.get(clave) ?? rima;
		}
		const letra = rima && rima !== '?' ? normalizeRhymeSymbol(rima, silabas) : rima;
		const verso = silabas == null && letra == null ? '?'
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
	const contenedor = raices.length === 1 && !arquitectura?.longitud &&
		raices[0].v_ini === secuencia.v_ini && raices[0].v_fin === secuencia.v_fin ? raices[0] : undefined;
	const principales = contenedor ? ramas.get(contenedor.id) ?? [] : raices;
	const desviaciones = secuencia.desviaciones;
	const fragmentos = desviaciones.filter((d) => esExtensionExcepcional(d) && !continuaElPatron(d));
	const adicionales = structuralAdditionRanges(secuencia.v_ini, secuencia.v_fin, desviaciones);
	const lagunas = desviaciones.filter((d) => d.dimension === 'estructura' && d.relacion_norma === 'falta');
	const sinPatron = [...adicionales, ...fragmentos];
	const versosDelPatron = (tramo: Tramo) => rango(tramo).filter((v) => !sinPatron.some((d) => dentro(v, d)));
	const celdas = new Map(rango(secuencia).map((v): [number, Celda] => [v, { silabas: null, rima: null }]));
	const datoPorUnidad = new Map<string | undefined, Set<string>>();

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

	function aplicarRima(versos: number[], texto: string | null | undefined, local?: string) {
		const signos = signosDeRima(texto, versos.length);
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
		aplicarRima(versos, rimas[base?.rima ?? '']?.notacion);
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
		const esquema = rimas[variedad?.rima ?? '']?.notacion;
		const aplicada = aplicarRima(versos, esquema);
		const nombre = variedad?.nombre ?? respuesta.variedad_nombre;
		const [rotulo, notacionEnElNombre] = nombre.split(' · ');
		const repiteLaRima = aplicada && Boolean(notacionEnElNombre) &&
			rimaDelPatron(notacionEnElNombre)?.toLowerCase() === rimaDelPatron(esquema)?.toLowerCase();
		agregarDato(unidad, repiteLaRima ? `Variedad ${rotulo}` : nombre);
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
		if (notacion && !aplicarRima(versos, notacion, local ? unidad : undefined)) {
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
		if (cambiaMetro || cambiaRima) marcar(v, 'Desviación métrica');
		if (adicional) marcar(v, 'Verso adicional');
		if (repeticionesTextuales.some((d) => dentro(v, d))) marcar(v, 'Repetición textual');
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
		if (patron.tipo === 'palabra_final' && !desviaciones.some((d) => d.dimension === 'repeticion' || d.dimension === 'estructura')) {
			principales.forEach((unidad, i) => {
				const posiciones = (patron.posiciones ?? []).filter((p) => p.bloque === i + 1);
				if (posiciones.length === unidad.v_fin - unidad.v_ini + 1 &&
					posiciones.every((p, j) => p.posicion === j + 1 && p.etiqueta && !p.condicion)) {
					agregarDato(unidad.id, `Palabras finales: ${posiciones.map((p) => p.etiqueta).join(' ')}`);
				}
			});
		}
	}
	const asonanciasMostradas = new Set<string>();
	for (const rasgo of secuencia.rasgos) {
		if (rasgo.rasgo_slug !== 'vocales_asonancia' || !rasgo.valor_nombre?.trim()) continue;
		const unidad = rasgo.realizacion_id ?? undefined;
		if (unidad && !nodos.has(unidad)) continue;
		datoPorUnidad.get(unidad)?.delete('Rima asonante');
		agregarDato(unidad, `Asonancia ${rasgo.valor_nombre}`);
		asonanciasMostradas.add(rasgo.eleccion_id);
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
			notacion: incompleta ? null : lectura(celdasDeLaFila),
			datos: [...(datoPorUnidad.get(id) ?? [])],
			marcas: marcas(versos.filter((v) => !partes.some((p) => dentro(v, p)))),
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
		return fila(u.id, ordinal ? `${nombre} ${ordinal}` : nombre, {
			v_ini: u.v_ini, v_fin: fines.get(u.id) ?? u.v_fin
		}, partes);
	}
	const filas = [
		...principales.map(filaUnidad),
		...fragmentos.map((d, i) => {
			const resultado = fila(`fragmento-${i}`, d.forma_del_tramo?.forma ?? 'Fragmento', d);
			if (d.posiciones_del_patron?.length) resultado.datos.push(`Posiciones del patrón: ${d.posiciones_del_patron.join(', ')}`);
			return resultado;
		}),
		...sueltos.map((d, i) => fila(`adicional-${i}`, d.v_ini === d.v_fin ? 'Verso adicional' : 'Versos adicionales', d))
	].sort((a, b) => a.v_ini - b.v_ini);

	const datos = [...new Set([...(datoPorUnidad.get(undefined) ?? []), ...(datoPorUnidad.get(contenedor?.id) ?? [])])];
	const tirada = principales.length === 0;
	const versosTirada = tirada ? versosDelPatron(secuencia) : [];
	const celdasTirada = versosTirada.map((v) => celdas.get(v)!);
	const marcasTirada = marcas(versosTirada);
	const medida = celdasTirada[0]?.silabas;
	const uniforme = tirada && medida != null && celdasTirada.every((c) => c.silabas === medida);
	const extensa = tirada && celdasTirada.length > 28;
	const signosCiclo = extensa ? [
		...secuencia.esquemas_rima.map((e) => separarRegimen(e.notacion ?? '').notacion),
		rimas[arquitectura?.rima ?? '']?.notacion
	].map(signosDelCiclo).find((signos) => signos && celdasTirada.every((c, i) =>
		c.rima === signos[i % signos.length])) : undefined;
	const cicloTirada = signosCiclo
		? lectura(celdasTirada.slice(0, signosCiclo.length).map((c) => ({ ...c, silabas: null })))
		: null;
	const sinRimaAnotada = celdasTirada.every((c) => c.rima == null);
	const sueltosTirada = extensa && celdasTirada.every((c) => c.rima === '-');
	if (tirada && extensa && uniforme) datos.unshift(`${medida} sílabas por verso`);
	if (sueltosTirada) datos.push('Versos sueltos');
	const notacionTirada = tirada && !(extensa && uniforme && !marcasTirada.length &&
		(cicloTirada || sinRimaAnotada || sueltosTirada))
		? lectura(celdasTirada) : null;
	const nombresDeUnidad = new Set(principales.map((u) =>
		(secciones[u.seccion ?? '']?.nombre ?? arquitecturas[u.arquitectura ?? '']?.forma ?? secuencia.forma_nombre).trim() || 'Unidad'
	));
	const unidadContada = nombresDeUnidad.size === 1 && filas.length === principales.length
		? [...nombresDeUnidad][0].toLocaleLowerCase('es') : 'unidad';
	return { filas, datos, notacionTirada, cicloTirada, patrones: resumirPatrones(filas), marcas: marcasTirada,
		asonanciasMostradas, unidadContada };
}
