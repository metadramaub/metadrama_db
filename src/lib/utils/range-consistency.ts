export type RangeConsistencyScope = 'jornadas' | 'cuadros' | 'secuencias';

export type RangeConsistencyIssue = {
	kind: 'overlap' | 'out_of_bounds';
	scope: RangeConsistencyScope;
	leftId: string;
	rightId: string;
	message: string;
};

type RangeLike = {
	id: string;
	label: string;
	v_ini: number;
	v_fin: number;
};

type JornadaLike = {
	jornada_id: string;
	jornada_num: number;
	v_ini: number;
	v_fin: number;
};

type CuadroLike = {
	cuadro_id: string;
	cuadro_num: number;
	jornada_id: string | null;
	v_ini: number;
	v_fin: number;
};

type SecuenciaLike = {
	secuencia_id: string;
	v_ini: number;
	v_fin: number;
};

export type SequenceStructureIssue = {
	kind: 'jornada_boundary' | 'out_of_bounds';
	message: string;
};

export function lastStructureVerse(tramos: readonly { v_fin: number }[]): number | null {
	return tramos.reduce((max, tramo) => Math.max(max, tramo.v_fin), 0) || null;
}

export function analyzeSequenceStructureRange(
	{ v_ini, v_fin }: Pick<SecuenciaLike, 'v_ini' | 'v_fin'>,
	jornadas: readonly JornadaLike[],
	ultimoVerso: number | null
): SequenceStructureIssue[] {
	if (ultimoVerso === null || !Number.isInteger(v_ini) || !Number.isInteger(v_fin) || v_ini < 1 || v_fin < v_ini) {
		return [];
	}

	const issues: SequenceStructureIssue[] = [];
	if (v_fin > ultimoVerso) {
		issues.push({
			kind: 'out_of_bounds',
			message: `Rebasa el final registrado de la obra (v. ${ultimoVerso}).`
		});
	}

	// El final de una jornada y el inicio de la siguiente pueden ser el mismo corte.
	const cortes = new Map<number, string>();
	const atraviesa = (corte: number) => v_ini <= corte && corte < v_fin && corte < ultimoVerso;
	for (const jornada of jornadas) {
		const corte = jornada.v_ini - 1;
		if (atraviesa(corte)) cortes.set(corte, `Cruza el inicio de la jornada ${jornada.jornada_num} (v. ${jornada.v_ini}).`);
	}
	for (const jornada of jornadas) {
		const corte = jornada.v_fin;
		if (atraviesa(corte)) cortes.set(corte, `Cruza el final de la jornada ${jornada.jornada_num} (v. ${corte}).`);
	}
	for (const [, message] of [...cortes].sort(([a], [b]) => a - b)) {
		issues.push({ kind: 'jornada_boundary', message });
	}
	return issues;
}

function findRangeOverlaps(
	items: RangeLike[],
	scope: RangeConsistencyScope
): RangeConsistencyIssue[] {
	const sorted = [...items].sort(
		(a, b) => a.v_ini - b.v_ini || a.v_fin - b.v_fin || a.id.localeCompare(b.id)
	);
	const issues: RangeConsistencyIssue[] = [];

	for (let leftIndex = 0; leftIndex < sorted.length; leftIndex += 1) {
		const left = sorted[leftIndex];
		for (let rightIndex = leftIndex + 1; rightIndex < sorted.length; rightIndex += 1) {
			const right = sorted[rightIndex];
			if (right.v_ini > left.v_fin) break;
			issues.push({
				kind: 'overlap',
				scope,
				leftId: left.id,
				rightId: right.id,
				message: `${left.label} (vv. ${left.v_ini}-${left.v_fin}) y ${right.label} (vv. ${right.v_ini}-${right.v_fin}) se solapan.`
			});
		}
	}

	return issues;
}

export function analyzeStructureRangeConsistency(
	jornadas: JornadaLike[],
	cuadros: CuadroLike[]
): RangeConsistencyIssue[] {
	const jornadaIssues = findRangeOverlaps(
		jornadas.map((jornada) => ({
			id: jornada.jornada_id,
			label: `Jornada ${jornada.jornada_num}`,
			v_ini: jornada.v_ini,
			v_fin: jornada.v_fin
		})),
		'jornadas'
	);
	const jornadaById = new Map(jornadas.map((jornada) => [jornada.jornada_id, jornada]));
	const labels = new Map(
		cuadros.map((cuadro) => {
			const jornada = cuadro.jornada_id ? jornadaById.get(cuadro.jornada_id) : null;
			const grupo = jornada
				? ` de la Jornada ${jornada.jornada_num}`
				: jornadas.length > 0 ? ' fuera de jornada' : '';
			return [cuadro.cuadro_id, `Cuadro ${cuadro.cuadro_num}${grupo}`] as const;
		})
	);
	const cuadroIssues = findRangeOverlaps(
		cuadros.map((cuadro) => ({
			id: cuadro.cuadro_id,
			label: labels.get(cuadro.cuadro_id) ?? 'Cuadro',
			v_ini: cuadro.v_ini,
			v_fin: cuadro.v_fin
		})),
		'cuadros'
	);
	const cuadroContainmentIssues = cuadros.flatMap((cuadro): RangeConsistencyIssue[] =>
		jornadas
			.filter((jornada) => {
				const solapa = cuadro.v_ini <= jornada.v_fin && cuadro.v_fin >= jornada.v_ini;
				const contenido = cuadro.v_ini >= jornada.v_ini && cuadro.v_fin <= jornada.v_fin;
				return solapa && !contenido;
			})
			.map((jornada) => ({
				kind: 'out_of_bounds',
				scope: 'cuadros',
				leftId: jornada.jornada_id,
				rightId: cuadro.cuadro_id,
				message: `${labels.get(cuadro.cuadro_id)} (vv. ${cuadro.v_ini}-${cuadro.v_fin}) cruza un límite de la Jornada ${jornada.jornada_num} (vv. ${jornada.v_ini}-${jornada.v_fin}).`
			}))
	);

	return [...jornadaIssues, ...cuadroIssues, ...cuadroContainmentIssues];
}

export function analyzeSequenceRangeConsistency(
	secuencias: SecuenciaLike[]
): RangeConsistencyIssue[] {
	const sorted = [...secuencias].sort(
		(a, b) =>
			a.v_ini - b.v_ini || a.v_fin - b.v_fin || a.secuencia_id.localeCompare(b.secuencia_id)
	);
	return findRangeOverlaps(
		sorted.map((secuencia, index) => ({
			id: secuencia.secuencia_id,
			label: `Secuencia ${index + 1}`,
			v_ini: secuencia.v_ini,
			v_fin: secuencia.v_fin
		})),
		'secuencias'
	);
}

export function collectRangeConsistencyIds(issues: RangeConsistencyIssue[]): Set<string> {
	return new Set(issues.flatMap((issue) => [issue.leftId, issue.rightId]));
}

export function stateRequiresCompletedReview(stateTerm: string): boolean {
	return ['vista_previa', 'listo_para_publicar', 'publicado'].includes(
		stateTerm.trim().toLowerCase()
	);
}

export function stateAllowsRangeEditing(stateTerm: string): boolean {
	return stateTerm.trim().toLowerCase() === 'borrador';
}
