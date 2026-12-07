import { describe, expect, it, vi } from 'vitest';
import { filterAndSortCatalogObras } from '$lib/catalogo/catalog-filters';
import { CATALOG_SECTION_IDS } from '$lib/secciones-publicas';
import { load } from './+page.server';

const visor = vi.hoisted(() => ({ scope: 'anon', filtros: true }));

vi.mock('$lib/server/public-obras', () => ({
	getPublicadoEstadoId: async () => 'publicado',
	resolvePublicViewerContext: async () => ({
		scope: visor.scope,
		canSeeAllPublished: false,
		userId: visor.scope === 'authenticated' ? 'editor' : null
	})
}));

vi.mock('$lib/server/secciones-publicas', () => ({
	requireSectionVisible: async () => {},
	loadPublicSections: async () => [{
		seccion_id: 'catalogo.filtros.metrica', activa: visor.filtros, scope_minimo: 'anon'
	}]
}));

vi.mock('$lib/server/vocabulario-publico', async (importOriginal) => ({
	...(await importOriginal<typeof import('$lib/server/vocabulario-publico')>()),
	loadPublicVocabulario: async () => []
}));

const fichas = [
	{ slug: 'quintilla-integrada', titulo: 'Con quintilla integrada', formas_busqueda: ['copla_real', 'quintilla'] },
	{ slug: 'media-copla', titulo: 'Con media copla', formas_busqueda: ['copla_real'] }
].map((obra) => ({
	...obra, obra_id: obra.slug, total_versos: 25, visible_publico: true,
	formas_presentes: ['copla_real'], n_formas_distintas: 1,
	tramos: [{ i: 1, f: 25, s: 'copla_real' }]
}));

async function cargarCatalogo() {
	const consultaObras = {
		eq() { return this; },
		order() { return this; },
		or() { return this; },
		async limit() {
			return { data: fichas.map((obra) => ({
				obra_id: obra.obra_id, slug: obra.slug, titulo: obra.titulo, total_versos: obra.total_versos,
				visible_publico: obra.visible_publico, obras_resumen: obra
			})), error: null };
		}
	};
	const supabase = {
		from(tabla: string) {
			if (tabla === 'obras_consulta_publica') return { select: () => consultaObras };
			if (tabla === 'artefactos_publicos') {
				return {
					select: () => ({
						eq: () => ({
							maybeSingle: async () => ({ data: { payload: { obras: fichas } }, error: null })
						})
					})
				};
			}
			const data = tabla === 'formas_metricas'
				? [{ forma_id: 'q', slug: 'quintilla', nombre: 'Quintilla' }]
				: [];
			return { select: async () => ({ data, error: null }) };
		}
	};
	return load({
		locals: { supabase }, url: new URL('http://localhost/obras?forma=quintilla'), setHeaders: vi.fn()
	} as unknown as Parameters<typeof load>[0]);
}

describe('faceta de formas del buscador', () => {
	it.each(['anon', 'authenticated'])('recupera la quintilla integrada para el visor %s', async (scope) => {
		visor.scope = scope;
		visor.filtros = true;
		const datos = await cargarCatalogo();
		const visibles = filterAndSortCatalogObras(datos.obras, datos.initialFilters, datos.filterOptions);
		expect(datos.filterOptions.formas).toContainEqual({ id: 'quintilla', label: 'Quintilla' });
		expect(visibles.map((obra) => obra.slug)).toEqual(['quintilla-integrada']);
		expect(datos.obras.map((obra) => obra.tramos)).toEqual(fichas.map((obra) => obra.tramos));
	});

	it('omite la faceta y el resumen incrustado si el filtro está apagado', async () => {
		visor.scope = 'anon';
		visor.filtros = false;
		const datos = await cargarCatalogo();
		expect(datos.catalogVisibility[CATALOG_SECTION_IDS.filtrosMetrica]).toBe(false);
		expect(datos.filterOptions.formas).toEqual([]);
		expect(datos.obras[0]).toHaveProperty('formas_presentes', null);
		expect(datos.obras[0]).not.toHaveProperty('obras_resumen');
	});
});
