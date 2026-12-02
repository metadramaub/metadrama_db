<script module lang="ts">
	export type EstadoDeCaracterizacion = 'si' | 'no' | 'pendiente';

	export function estadoBooleano(valor: boolean | null | undefined): EstadoDeCaracterizacion {
		if (valor === true) return 'si';
		if (valor === false) return 'no';
		return 'pendiente';
	}

	export function estadoDeIntervencion(valor: string | null | undefined): EstadoDeCaracterizacion {
		if (!valor) return 'pendiente';
		return valor === 'sin_intervencion' ? 'no' : 'si';
	}
</script>

<script lang="ts">
	import Ghost from 'lucide-svelte/icons/ghost';
	import Laugh from 'lucide-svelte/icons/laugh';
	import MapPin from 'lucide-svelte/icons/map-pin';
	import MessagesSquare from 'lucide-svelte/icons/messages-square';
	import MoonStar from 'lucide-svelte/icons/moon-star';
	import Music from 'lucide-svelte/icons/music';
	import Slash from 'lucide-svelte/icons/slash';
	import Venus from 'lucide-svelte/icons/venus';
	import { caracterizacionesPendientes } from '$lib/utils/caracterizaciones-secuencia';
	import { indicadorIntervencionFemenina } from '$lib/utils/generos-intervinientes';
	import type { CaracterizacionesDeSecuencia } from './metric-display.types';

	const { datos }: { datos?: CaracterizacionesDeSecuencia } = $props();
	const pendientes = $derived(caracterizacionesPendientes(datos ?? {}));

	function caracterizacion(
		estado: EstadoDeCaracterizacion,
		titulos: Record<EstadoDeCaracterizacion, string>
	) {
		return { estado, titulo: titulos[estado] };
	}

	function intervencion(nombre: string, valor: string | null | undefined) {
		return caracterizacion(estadoDeIntervencion(valor), {
			si: `${nombre}: intervención ${valor === 'exclusiva' ? 'exclusiva' : 'compartida'}`,
			no: `Sin ${nombre.toLowerCase()}`,
			pendiente: `${nombre}: sin responder`
		});
	}

	const indicadores = $derived([
		{
			Icono: MapPin,
			nombre: 'Apertura de espacio escénico',
			obligatorioPendiente: pendientes.inaugura_espacio,
			...caracterizacion(estadoBooleano(datos?.inaugura_espacio), {
				si: 'Inaugura espacio',
				no: 'No inaugura espacio',
				pendiente: 'Inaugura espacio: sin responder'
			})
		},
		{
			Icono: MessagesSquare,
			nombre: 'Versos partidos',
			obligatorioPendiente: pendientes.versos_partidos,
			...caracterizacion(estadoBooleano(datos?.versos_partidos), {
				si: 'Con versos partidos',
				no: 'Sin versos partidos',
				pendiente: 'Versos partidos: sin responder'
			})
		},
		{
			Icono: Venus,
			nombre: 'Intervención femenina',
			obligatorioPendiente: pendientes.generos_intervinientes,
			...indicadorIntervencionFemenina(datos?.generos_intervinientes)
		},
		{
			Icono: Music,
			nombre: 'Pasajes cantados',
			obligatorioPendiente: false,
			estado: datos?.tiene_pasajes_cantados ? 'si' : 'no',
			titulo: datos?.tiene_pasajes_cantados ? 'Con pasajes cantados' : 'Sin pasajes cantados'
		},
		{
			Icono: Laugh,
			nombre: 'Figuras de donaire',
			obligatorioPendiente: pendientes.intervencion_figuras_donaire,
			...intervencion('Figura del donaire', datos?.intervencion_figuras_donaire)
		},
		{
			Icono: Ghost,
			nombre: 'Personajes sobrenaturales',
			obligatorioPendiente: pendientes.intervencion_personajes_sobrenaturales,
			...intervencion('Personajes sobrenaturales', datos?.intervencion_personajes_sobrenaturales)
		},
		{
			Icono: MoonStar,
			nombre: 'Evento sobrenatural',
			obligatorioPendiente: pendientes.evento_sobrenatural,
			...caracterizacion(estadoBooleano(datos?.evento_sobrenatural), {
				si: 'Con evento sobrenatural',
				no: 'Sin evento sobrenatural',
				pendiente: 'Evento sobrenatural: sin responder'
			})
		}
	]);
</script>

{#if datos}
	<div class="flex flex-wrap items-center gap-2">
		{#each indicadores as { Icono, nombre, estado, titulo, obligatorioPendiente } (nombre)}
			{@const descripcion = obligatorioPendiente ? `${titulo} (campo obligatorio)` : titulo}
			<span
				class={`relative inline-flex ${estado === 'si' ? 'text-[color:var(--foreground)]' : 'text-[color:var(--gray-500)]'}`}
				role="img"
				aria-label={descripcion}
				title={descripcion}
			>
				<Icono
					size={15}
					strokeWidth={estado === 'si' ? 2 : 1.5}
					class={estado === 'pendiente' || estado === 'indeterminado' ? 'opacity-65' : undefined}
					aria-hidden="true"
				/>
				{#if estado === 'no'}
					<Slash size={15} aria-hidden="true" class="absolute inset-0" strokeWidth={1.5} />
				{/if}
				{#if obligatorioPendiente}
					<span
						class="absolute -end-0.5 -top-0.5 size-1.5 rounded-full bg-amber-700 ring-1 ring-[color:var(--background)]"
						aria-hidden="true"
					></span>
				{/if}
			</span>
		{/each}
	</div>
{:else}
	<div class="space-y-2 text-xs">
		<ul class="flex flex-wrap gap-x-4 gap-y-2" aria-label="Leyenda de indicadores">
			{#each indicadores as { Icono, nombre } (nombre)}
				<li class="inline-flex items-center gap-1.5">
					<Icono size={15} aria-hidden="true" />
					{nombre}
				</li>
			{/each}
		</ul>
		<p class="text-[color:var(--muted-foreground)]">
			El icono oscuro indica presencia y el tachado gris indica ausencia. El icono atenuado
			indica un dato sin determinar.
		</p>
	</div>
{/if}
