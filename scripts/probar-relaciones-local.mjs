/** Crea y comprueba un juego de revisión en el Supabase local de relaciones. */
import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createClient } from '@supabase/supabase-js';

const raiz = 'backups/relaciones-local';
const config = JSON.parse(readFileSync(raiz + '/status.json', 'utf8').replace(/^\uFEFF/, ''));
const api = new URL(config.API_URL);
const contenedor = 'supabase_db_versologia_relaciones';
if (!['127.0.0.1', 'localhost'].includes(api.hostname) || api.port !== '56421') {
	throw Error('Solo se admite el proyecto Supabase local de relaciones.');
}

function docker(args, input) {
	const result = spawnSync('docker', args, { input, encoding: 'utf8' });
	if (result.status !== 0) throw Error(result.stderr || result.error?.message);
	return result.stdout.trim();
}

const proyecto = docker(['inspect', '--format', '{{index .Config.Labels "com.supabase.cli.project"}}', contenedor]);
assert.equal(proyecto, 'versologia_relaciones');
const sql = (input) => docker(
	['exec', '-i', contenedor, 'psql', '-X', '-qAt', '-U', 'postgres', '-d', 'postgres', '-v', 'ON_ERROR_STOP=1'],
	input
);
assert.equal(sql('select count(*) from public.obras;'), '0', 'Se requiere una base de ensayo sin obras.');

const cliente = (key = config.ANON_KEY) => createClient(api.origin, key, {
	auth: { persistSession: false, autoRefreshToken: false }
});
const servicio = cliente(config.SERVICE_ROLE_KEY);
const anon = cliente();
const password = 'Prueba-' + randomBytes(12).toString('hex');
const cuentas = {};
const existentes = await servicio.auth.admin.listUsers();
if (existentes.error) throw existentes.error;
for (const rol of ['admin', 'editor', 'otro']) {
	const email = rol + '.relaciones@example.invalid';
	const anterior = existentes.data.users.find((usuario) => usuario.email === email);
	const alta = anterior
		? await servicio.auth.admin.updateUserById(anterior.id, { password })
		: await servicio.auth.admin.createUser({ email, password, email_confirm: true });
	if (alta.error) throw alta.error;
	const sesion = cliente();
	const entrada = await sesion.auth.signInWithPassword({ email, password });
	if (entrada.error) throw entrada.error;
	cuentas[rol] = { email, id: alta.data.user.id, sesion };
}
const admin = cuentas.admin.sesion;
const editor = cuentas.editor.sesion;
const otro = cuentas.otro.sesion;
const obra = randomUUID();
const loa = randomUUID();
const entremes = randomUUID();
const baile = randomUUID();
const mojiganga = randomUUID();
const oculta = randomUUID();
const partes = [obra, loa, entremes, baile, mojiganga];

function valoresObra(id, titulo, slug, genero, versos, literal = '') {
	return `('${id}','${titulo}','${slug}',(select termino_id from public.vocabularios where categoria='genero' and termino='${genero}'),${versos},nullif('${literal}',''))`;
}

function sembrarObras(obras, visible = true) {
	sql(`begin;
	set local session_replication_role = replica;
	insert into public.obras(obra_id,titulo,slug,genero_id,total_versos,genero_literal)
	values ${obras.map((item) => valoresObra(...item)).join(',')};
	insert into public.fichas_completas(obra_id,estado,editor_asignado,visible_publico,inicio_elaboracion,edicion_base,fecha_publicacion,procedencia_registro)
	select obra_id,(select termino_id from public.vocabularios where categoria='estado' and termino='${visible ? 'publicado' : 'borrador'}'),
	  case when obra_id='${oculta}' then '${cuentas.otro.id}'::uuid else '${cuentas.editor.id}'::uuid end,
	  ${visible},now(),'Edición ficticia para el ensayo de relaciones.',${visible ? 'now()' : 'null'},'nuevo'
	from public.obras where obra_id in (${obras.map(([id]) => `'${id}'`).join(',')});
	insert into public.cuadros(obra_id,v_ini,v_fin)
	select obra_id,1,total_versos from public.obras where obra_id in (${obras.map(([id]) => `'${id}'`).join(',')});
	commit;`);
}

sql(`insert into public.editores(user_id,nombre_completo,email,role,activo) values
	${Object.entries(cuentas).map(([rol, cuenta]) =>
		`('${cuenta.id}','${rol === 'admin' ? 'Administración de prueba' : rol === 'editor' ? 'Edición de prueba' : 'Otro editor de prueba'}','${cuenta.email}',
		(select termino_id from public.vocabularios where termino='${rol === 'admin' ? 'admin' : 'editor'}' and categoria='role_editor'),true)`
	).join(',')} on conflict (user_id) do update set role=excluded.role, activo=true;`);
sembrarObras([
	[obra, 'Comedia de prueba', 'comedia-prueba-relaciones', 'comedia_o_tragicomedia', 80],
	[entremes, 'Entremés de prueba', 'entremes-prueba-relaciones', 'entremés', 12],
	[baile, 'Baile de prueba', 'baile-prueba-relaciones', 'baile_dialogado', 8],
	[mojiganga, 'Mojiganga de prueba', 'mojiganga-prueba-relaciones', 'mojiganga', 20]
]);
sembrarObras([[oculta, 'Obra reservada de prueba', 'reservada-prueba-relaciones', 'farsa', 16]], false);
sql(`update public.obras set variantes_titulo=array['Comedia alternativa de prueba'] where obra_id='${obra}';`);

async function rpc(sesion, fn, args) {
	const resultado = await sesion.rpc(fn, args);
	if (resultado.error) throw Error(`${fn}: ${resultado.error.code} ${resultado.error.message}`);
	return resultado.data;
}

const listado = (sesion, id = obra) => rpc(sesion, 'listar_relaciones_editoriales', { p_obra: id });
const fila = async (id) => (await listado(admin, null)).relaciones.find((r) => r.relacion_id === id);
const mutar = (sesion, accion, datos) => rpc(sesion, 'mutar_relacion_obra', { p_accion: accion, p_datos: datos });
const version = (r) => ({ relacion_id: r.relacion_id, actualizado_en: r.actualizado_en });
const publica = (id, sesion = anon, vista = false) => rpc(sesion, 'get_obra_relaciones_publicas',
	{ p_obra: id, p_vista_previa: vista });
const fuenteLoa = '**Edición ficticia de la comedia**, p. 3, vv. 1–8.';
const fuenteEntremes = '**Cuaderno de ensayo**, fol. 2r. El entremés va después de la jornada 1.';
const datos = (otra_obra_id, posicion, fuente, jornada = null, orden = null) =>
	({ obra_origen_id: obra, otra_obra_id, origen_acompana: false, posicion, jornada, orden, fuente });

const coincidencias = await rpc(editor, 'buscar_obras_para_relacion', { p_obra: entremes, p_texto: 'comédia alternativa' });
assert.deepEqual(coincidencias.map((r) => r.obra_id), [obra]);
assert.deepEqual(await rpc(editor, 'buscar_obras_para_relacion', { p_obra: obra, p_texto: 'reservada' }), []);
assert.equal((await otro.rpc('listar_relaciones_editoriales', { p_obra: obra })).error?.code, '42501');
assert.equal((await anon.from('relaciones_obras').select('fuente')).error?.code, '42501');
assert.deepEqual(await publica(obra), []);

const propuesta = datos(null, 'antes', fuenteLoa);
const pendiente = await mutar(editor, 'guardar', { ...propuesta, referencia_obra: 'Loa de prueba' });
assert.equal((await listado(editor)).relaciones[0].referencia_obra, 'Loa de prueba');
assert.equal((await editor.rpc('mutar_relacion_obra', { p_accion: 'aprobar', p_datos: version(await fila(pendiente.relacion_id)) })).error?.code, '42501');
await assert.rejects(mutar(admin, 'aprobar', version(await fila(pendiente.relacion_id))), /Identifica la otra obra/);
sembrarObras([[loa, 'Loa de prueba', 'loa-prueba-relaciones', 'pieza_breve_inicial', 8, 'Loa']]);
assert.equal((await listado(editor)).relaciones[0].otra_obra_id, null);

for (const id of partes) await rpc(admin, 'recompute_obra_artefactos_global', { p_obra_id: id });
const huella = () => sql(`
	select md5(coalesce(string_agg(to_jsonb(r)::text, ',' order by r.obra_id),'')) from public.obras_resumen r;
	select count(*) || ':' || md5(coalesce(string_agg(payload::text, ',' order by clave),'')) from public.artefactos_publicos;
`);
const antes = huella();
const anterior = await fila(pendiente.relacion_id);
await mutar(admin, 'guardar', { ...propuesta, ...version(anterior), otra_obra_id: loa, referencia_obra: anterior.referencia_obra });
await assert.rejects(mutar(admin, 'aprobar', version(anterior)), /ha cambiado/);
await mutar(admin, 'aprobar', version(await fila(pendiente.relacion_id)));
assert.equal((await publica(obra))[0].fuente, fuenteLoa);
assert.equal((await publica(loa))[0].es_obra_principal, true);

const avisoEntremes = await mutar(editor, 'guardar', datos(entremes, 'entre_jornadas', fuenteEntremes, 1, 1));
const avisoBaile = await mutar(editor, 'guardar', datos(baile, 'entre_jornadas', 'Cuaderno de ensayo, fol. 2v.', 1, 2));
await mutar(admin, 'aprobar', version(await fila(avisoEntremes.relacion_id)));
await mutar(admin, 'aprobar', version(await fila(avisoBaile.relacion_id)));
assert.deepEqual((await publica(obra)).map((r) => [r.posicion, r.jornada, r.orden]), [
	['antes', null, null], ['entre_jornadas', 1, 1], ['entre_jornadas', 1, 2]
]);
const duplicado = await mutar(editor, 'guardar', {
	...datos(obra, 'entre_jornadas', fuenteEntremes, 1, 1), obra_origen_id: entremes, origen_acompana: true
});
assert.equal((await mutar(admin, 'aprobar', version(await fila(duplicado.relacion_id)))).duplicada_id, avisoEntremes.relacion_id);
await mutar(admin, 'eliminar', version(await fila(duplicado.relacion_id)));

await mutar(admin, 'retirar', version(await fila(pendiente.relacion_id)));
assert.deepEqual(await publica(loa), []);
await mutar(admin, 'aprobar', version(await fila(pendiente.relacion_id)));
sql(`update public.fichas_completas set visible_publico=false where obra_id='${loa}';`);
assert.equal((await publica(obra)).some((r) => r.fuente === fuenteLoa), false);
assert.deepEqual(await publica(loa, anon, true), []);
assert.equal((await publica(loa, admin, true))[0].fuente, fuenteLoa);
sql(`update public.fichas_completas set visible_publico=true where obra_id='${loa}';`);
sql("update public.secciones_publicas set activa=false where seccion_id='ficha.relaciones';");
assert.deepEqual(await publica(obra), []);
sql("update public.secciones_publicas set activa=true,scope_minimo='admin_ip' where seccion_id='ficha.relaciones';");
assert.deepEqual(await publica(obra), []);
assert.equal((await publica(obra, admin)).length, 3);
sql("update public.secciones_publicas set scope_minimo='anon' where seccion_id='ficha.relaciones';");
assert.equal(huella(), antes);

await mutar(editor, 'guardar', datos(mojiganga, 'al_final', 'Cuaderno de ensayo, fol. 3r.'));
await mutar(editor, 'guardar', {
	...datos(null, 'antes', 'Cuaderno de ensayo, fol. 1v.'), referencia_obra: 'Segunda loa de prueba, ficha por crear'
});
writeFileSync(raiz + '/acceso.json', JSON.stringify({
	obra, loa, entremes, baile, mojiganga, password,
	cuentas: Object.fromEntries(Object.entries(cuentas).map(([rol, cuenta]) => [rol, cuenta.email]))
}, null, 2), 'utf8');
console.log('Verificados avisos, permisos, alta de la otra ficha, concurrencia, duplicado, orden, visibilidad y artefactos.');
