import { redirect } from '@sveltejs/kit';
import { RELACIONES_OBRAS_PATH } from '$lib/types/relaciones.types';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ url }) => {
	redirect(307, RELACIONES_OBRAS_PATH + url.search);
};
