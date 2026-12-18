-- Alta autónoma aprobada por el IP. No cambia la redondilla ni las anotaciones.
begin;

do $alta$
declare
  f uuid;
  a uuid;
  em uuid;
  asonante uuid;
  vocales uuid;
  dic uuid;
  cap uuid;
  nav uuid;
  qui uuid;
  jau uuid;
begin
  select forma_id into f from public.formas_metricas where slug = 'cuarteta_asonantada';
  if found then return; end if;

  select termino_id into strict asonante from public.vocabularios
    where categoria = 'tipo_rima' and termino = 'asonante' and activo;
  select rasgo_id into strict vocales from public.rasgos_metricos where slug = 'vocales_asonancia';
  select fuente_id into strict dic from public.fuentes_metricas
    where autoria = 'José Domínguez Caparrós' and titulo = 'Diccionario de métrica española' and anio = 2016;
  select fuente_id into strict cap from public.fuentes_metricas
    where autoria = 'José Domínguez Caparrós' and titulo = 'Métrica española' and anio = 2014;
  select fuente_id into strict nav from public.fuentes_metricas
    where autoria = 'Tomás Navarro Tomás' and titulo = 'Métrica española' and anio = 1972;
  select fuente_id into strict qui from public.fuentes_metricas
    where autoria = 'Antonio Quilis' and titulo = 'Métrica española' and anio = 1969;
  select fuente_id into strict jau from public.fuentes_metricas
    where autoria = 'Pablo Jauralde Pou' and titulo = 'Métrica española' and anio = 2020;

  insert into public.formas_metricas (slug, nombre, definicion, nivel_estructural, tipo_registro, activo)
  values ('cuarteta_asonantada', 'Cuarteta asonantada',
    'Estrofa de cuatro versos de arte menor de igual medida, generalmente octosílabos. El segundo y el cuarto asuenan entre sí y los impares quedan sueltos. De tradición popular, aparece en canciones y en pasajes líricos del teatro. Se distingue del romance cuando aparece aislada o cuando la asonancia cambia de una estrofa a otra.',
    'estrofa', 'forma', true) returning forma_id into f;
  insert into public.formas_tradiciones (forma_id, tradicion_id)
    select f, tradicion_id from public.tradiciones_metricas where slug = 'espanola' and activo;
  if not found then raise exception 'Falta la tradición española'; end if;

  insert into public.arquitecturas_forma
    (forma_id, slug, nombre, principal, demarcable, modalidad, tipo_rima_id, activo, orden,
     unidad_versos_min, unidad_versos_max, intercalable)
  values (f, 'isometrica', 'Isométrica', true, true, 'habitual', asonante, true, 1, 4, 4, false)
  returning arquitectura_id into a;
  insert into public.esquemas_metricos (arquitectura_id, tipo_secuencia, slug, medida_uniforme)
    values (a, 'conjunto', 'conjunto-3-8', true) returning esquema_metrico_id into em;
  insert into public.esquema_metrico_opciones (esquema_metrico_id, metro_id, orden)
    select em, metro_id, 9 - silabas from public.metros where activo and silabas between 3 and 8;
  insert into public.esquemas_rima (arquitectura_id, slug, notacion, tipo_rima_id, modalidad, tipo_secuencia)
    values (a, 'asonancia-pares', '-a-a', asonante, 'definitoria', 'secuencia');
  insert into public.arquitectura_rasgos (arquitectura_id, rasgo_id, modalidad)
    values (a, vocales, 'admitida');
  insert into public.grupos_eleccion_metrica
    (arquitectura_id, slug, dimension, alcance, permite_aplicar_global, orden, rasgo_id)
  values (a, 'medida_de_la_cuarteta', 'metro', 'unidad', true, 1, null),
         (a, 'vocales_asonancia', 'rasgo', 'secuencia', false, 2, vocales);

  insert into public.denominaciones_metricas (forma_id, nombre, slug_normalizado, preferente, fuente_id)
  values (f, 'Cuarteta asonantada', 'cuarteta_asonantada', true, dic),
         (f, 'Cantar', 'cantar', false, dic), (f, 'Copla', 'copla', false, cap),
         (f, 'Cuarteta', 'cuarteta', false, nav), (f, 'Tirana', 'tirana', false, qui),
         (f, 'Cuarteta suelta', 'cuarteta_suelta', false, dic), (f, 'Polo', 'polo', false, dic);

  insert into public.afirmaciones_fuentes_metricas (fuente_id, forma_id, localizador, resumen, confianza)
  values
    (dic, f, 'Entrada «cuarteta asonantada», p. 96',
     'Remite a la primera acepción de «cantar», como también hace en la tercera acepción de «cuarteta».', 'alta'),
    (dic, f, 'Entrada «cantar», p. 67',
     'Define el cantar como una estrofa de cuatro octosílabos o versos más cortos con asonancia en los pares. Lo distingue del romance por su aparición aislada o por el cambio de asonancia de una estrofa a otra.', 'alta'),
    (dic, f, 'Entrada «cuarteta imperfecta», p. 96',
     'La cuarteta imperfecta se distingue del cantar porque sus versos pares riman en consonante.', 'alta'),
    (cap, f, '§ 10.2.3, p. 187',
     'Describe la copla o cantar como una estrofa generalmente independiente con asonancia en los pares. En cambio, llama cuarteta a la disposición cruzada, en la que también riman el primero y el tercero.', 'alta'),
    (nav, f, '§ 23, p. 68',
     'Representa la cuarteta octosilábica de impares sueltos y pares rimados como abcb. Explica su origen por la disposición en líneas separadas de los hemistiquios de un antiguo pareado de versos compuestos.', 'alta'),
    (nav, f, '§ 215, p. 291',
     'Documenta la cuarteta de la canción popular en el teatro del Siglo de Oro. Entre sus ejemplos figuran el auto *Quién hallará mujer fuerte*, de Calderón, y el entremés *El doctor Rapado*.', 'alta'),
    (qui, f, '§ 5.4.3.2, p. 95',
     'En el apartado dedicado a la redondilla recoge los nombres de cuarteta asonantada y tirana, señala su carácter popular y ofrece un ejemplo de Bécquer.', 'alta'),
    (jau, f, '«Estrofas de cuatro versos»',
     'Llama cuarteta o copla a la forma sencilla de asonancia abcb. En la redondilla, en cambio, los cuatro versos participan en la rima.', 'alta');

  insert into public.forma_relaciones (forma_origen_id, forma_destino_id, tipo_relacion, nota)
    select f, forma_id, 'relacionada_con', case slug
      when 'redondilla' then 'En la redondilla los cuatro versos participan en la rima.'
      when 'romance' then 'El romance mantiene la misma asonancia en los pares a lo largo de la serie.'
      when 'villancico' then 'La mudanza del villancico puede adoptar la disposición de la cuarteta asonantada.'
    end from public.formas_metricas where activo and slug in ('redondilla','romance','villancico');
end
$alta$;

do $verificar$
declare
  f uuid;
  a uuid;
  medidas integer[];
begin
  select forma_id, arquitectura_id into strict f, a from public.formas_metricas fm
    join public.arquitecturas_forma ar using (forma_id)
    where fm.slug = 'cuarteta_asonantada' and fm.activo and ar.activo and ar.principal
      and ar.unidad_versos_min = 4 and ar.unidad_versos_max = 4;
  select array_agg(m.silabas::integer order by m.silabas) into medidas
    from public.preguntas_metricas p join public.opciones_eleccion_metrica o using (grupo_eleccion_id)
    join public.metros m using (metro_id)
    where p.arquitectura_id = a and p.dimension = 'metro' and p.selecciones_min = 1 and p.selecciones_max = 1;
  if medidas is distinct from array[3,4,5,6,7,8] or
     (select count(*) from public.preguntas_metricas p join public.opciones_eleccion_metrica o using (grupo_eleccion_id)
      where p.arquitectura_id = a and p.slug = 'vocales_asonancia' and p.selecciones_min = 1
        and p.selecciones_max = 1 and o.valor_rasgo_id is not null) <> 20 then
    raise exception 'Opciones incompletas en la cuarteta asonantada. Medidas %', medidas;
  end if;
  if (select count(distinct fuente_id) from public.afirmaciones_fuentes_metricas where forma_id = f) <> 5
    or (select count(*) from public.forma_relaciones where forma_origen_id = f) <> 3
    or position(f::text in coalesce(public.get_forma_metrica_publica_jerarquica('cuarteta_asonantada')::text, '')) = 0
    or not exists (select from jsonb_array_elements(public.get_catalogo_formas_publicas()->'formas') item
                   where item->>'forma_id' = f::text) then
    raise exception 'Ficha incompleta de la cuarteta asonantada';
  end if;
end
$verificar$;
commit;
