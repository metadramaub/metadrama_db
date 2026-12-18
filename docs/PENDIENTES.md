# Pendientes

**La única lista de pendientes del proyecto.** Lo que se hace se borra de aquí: no se tacha ni se
archiva «por si acaso», porque para mirar atrás está `git` y está el
[histórico](./dominio-metrico/historico/).

Cada asunto ocupa pocas líneas: **qué falta, qué bloquea y dónde está el detalle**. Cuando un asunto
necesita un plan largo, vive en su propio documento y aquí solo se le nombra.

Lo que **no** va en esta lista: las decisiones filológicas, están en
[cuestiones para el IP](./dominio-metrico/cuestiones-para-el-ip.md); y los informes generados, que
no son estado porque se rehacen con un comando.

---

## Prioridades editoriales

Tras validar los encargos y las relaciones, la prioridad es desbloquear la anotación de la cuarteta
asonantada y flexibilizar las restricciones del villancico (apartado A). El repaso visual, los
modales, la ficha pública y el laboratorio pueden esperar.

## Control de obras

Queda la revisión del usuario y los ajustes estéticos que solicite. El control, la migración,
la contracción, los tipos, la carga del CSV y las dataciones están aplicados y verificados.
Detalle: [control de obras](control-obras/README.md).

Se revisaron con perfil de editor los dos modos de inicio de los encargos de prueba y la
consulta de la anotación previa. Se eliminaron ambas obras tras validar la relación.
[Validación técnica de los encargos](control-obras/README.md#reutilización-de-la-anotación-previa-al-encargar-una-obra).
[Pendientes de diciembre en Notion](https://app.notion.com/p/42bc3bff12478002b450d7e5e9983350).

## Revisión del dashboard

- Acordar la referencia visual y revisar breadcrumb, cabeceras, acciones y tablas de obras,
  secuencias, autores y editores. Consolidar estilos compartidos y reducir el uso decorativo
  del dorado, los separadores y las tarjetas anidadas.
- Unificar los modales y diálogos de toda la web en un componente base. Compartir el cierre,
  la gestión del foco y la estructura de cabecera, contenido y pie. Incluir Crear obras y
  Gestionar corpus en el inventario.
- Después del repaso visual, revisar comportamientos, llamadas y reutilización de datos.

## Hitos a medio plazo

**1 · Avanzar el laboratorio comparativo.** `corpus_comparativas` V2 ofrece la matriz por obra y los
agregados. Debe sustituir la carga relacional del laboratorio y servir para ensayar qué medidas son
interpretables, antes de proyectar una selección pequeña a las fichas. Retomar el laboratorio y la
integración analítica cuando haya suficientes fichas básicas para ponerlos a prueba. Las obras
visibles son de prueba: valen para comprobar cálculo y presentación, no para sostener resultados.
→ [plan de comparativas](./plan-comparativas-corpus.md)

**2 · Migrar las secuencias ya anotadas.** Continuar obra por obra al recibir sus Excel.
El aplicador y los cuestionarios están escritos; las obras pendientes figuran en los informes
generados. **Hasta que se migren, esas obras no tienen perfil.**
→ [plan de migración](./dominio-metrico/plan-migracion-anotaciones.md) ·
[informes y cuestionarios](./dominio-metrico/migracion/) ·
estado con `npm run equivalencias:informe`

---

## Medidas analíticas y precomputación

Primer [ensayo local combinado](./analitica/ensayo-precomputacion-combinada.md) ejecutado con
cuatro básicas y doce detalladas; perfiles conocidos contrastados, sin cambios en Supabase.
Continuar desde esos adaptadores y controles, sin conectar todavía el ensayo a las páginas.
El [bloque de datos adicionales](./analitica/datos-comparables.md) ya traduce el contrato básico
y las elecciones/realizaciones v2: arquitectura, rasgos, remates, metro, esquemas, repeticiones
y desviaciones, con sus ámbitos y coberturas. Ensayo 0.3 ejecutado en copia aislada y 109 pruebas.
No repetir esos adaptadores: el siguiente bloque es integrar el productor, actualización y
permisos, además de ampliar a veinte obras para probar más variedad de fuentes.
Acuerdo del 30 de octubre: guardar la básica confirma la segmentación mostrada, sin casilla
adicional. Los límites con forma desconocida quedan fuera de los pares evaluables y no cuentan
como ausencia de transición. El ensayo 0.2 aplica ese criterio también a copias anteriores,
sin reescribirlas. Se han señalado once secuencias sin
v2 en siete detalladas publicadas de prueba, sin modificar sus datos ni estado.

**Implementar las definiciones aprobadas y corregir sus productores.** El
[inventario de medidas](./inventario-medidas-analiticas.md) revisa obra, autor, comparativas y
laboratorio para fichas detalladas y básicas; no es una auditoría de toda la lógica de la DB.
Se incluyen verso aislado e irregularidad identificados en la diversidad y transiciones entre
jornadas en el total. Se abandona «fiabilidad» basada solo en volumen; marco aceptado de volumen,
cobertura por medida y estabilidad, con su desarrollo estadístico aún por validar. Aclarar extensión corregida y reformular los datos parciales
como parte confirmada y pendiente, sin repartir lo desconocido entre formas conocidas.
Aceptados extremos identificados aunque haya interior pendiente y exclusión de básicas sin
cuadros de sus medidas; cero analizado en detalladas publicadas frente a desconocido por silencio
de básicas. Mantener en el perfil las posiciones perdidas cuantificadas y atribuidas según la
práctica indicada, con reconstrucción explícita y sin duplicarlas en el total. No inventar
desgloses de 7/11 en silvas: una forma identificada no exige ese recuento interno. Índice principal
por formas aprobado; limitar consultas por medida a evidencia suficiente. La prosa
solo se localiza entre versos. Corrección implementada en ficha, laboratorio y productores V3,
probada en copia con 16 comprobaciones PostgreSQL y **desplegada el 29 de octubre**: lector
compatible publicado, migración registrada y precomputados V3 regenerados en Supabase.
[Registro y verificación](./despliegues/2026-10-29-prosa.md).
Se conserva la anotación válida del editor. Sustituir «peso» ambiguo
por porcentajes y poblaciones explícitos.
Aceptados perfil de autor ponderado por extensión y distribución por obras aparte, exclusión de
la obra contrastada y sus jornadas, y cronología por solapamiento sin año medio del rango.
Inventario D01–D10 aprobado: diversidad por formas y mediana/cuartiles como resumen principal
entre obras, con media accesible y presencia explícita; no construir un perfil de medianas.
No repetir esta aprobación para implementar los criterios. La auditoría contiene ejemplos
sintéticos comprobados, sin recálculos ni cambios en la base compartida. Esta revisión general
es una dependencia de la incorporación analítica del importador.
Tras reunir el corpus de Lope, ejecutar el experimento de sensibilidad para el artículo científico
de presentación de Versología. Preparar antes su protocolo reproducible; distinguir descripción
confirmada, incertidumbre de identificación e inferencia. La parte pendiente no es una clase
métrica ni autoriza comparaciones concluyentes tratándola como dato exacto.

## Proyecto de importador métrico

El flujo está terminado y en uso inicial. Recoger incidencias de los colaboradores y retomar
las comprobaciones y mejoras siguientes según los casos que aparezcan.

- Desplegar y verificar en producción el [registro de correspondencias](importador-metrico/funcionamiento/importar.md#revisar-el-registro),
  incluida la migración de Supabase que reserva el registro a admin e IP.
- Cotejar los finales de jornada de *Don Gil* en la edición y revisar la prosa abreviada «570 +»
  de *Olmedo*, que incluye pasajes entre filas de distinta forma. Los números impresos de las
  obras con erratas siguen sujetos a revisión editorial.
  [Contraste](importador-metrico/evaluacion/README.md#contraste-con-gpt-56-instant).
- Mejoras del importador que pide el piloto 2. Ya hechas: puntuación final, llamadas de nota
  pegadas, lira-sestina, plurales, romancillo con asonancia, silvas numeradas de Morley y Bruerton,
  sugerencia de jornada para las filas que continúan, numeración por jornada, pasajes cantados,
  asonancia escrita en prosa y desviaciones declaradas en nota. Cada cambio debe dejar igual el piloto 1;
  la única diferencia admitida es el heptasílabo de *Locos*, que la nota ya propone y coincide con
  la decisión acordada.
  Para el prompt 0.28, sin urgencia:
  - **Página compartida por dos obras** (*Perro*/*Castigo*): Gemini mezcló las primeras filas de
    la obra siguiente. Para el prompt: transcribir solo la obra indicada.
  - **Jornada mal asignada** a filas que continúan en otra página (*Nolasco*): Gemini les puso
    la jornada siguiente. La continuidad se comprueba en la foto.

Entrada vigente: [índice del importador](importador-metrico/README.md). El dashboard ofrece
el prompt 0.27. Las reglas de equivalencias v0.25 son
independientes de esas versiones de prompt y su último ajuste está probado localmente.

- Revisar el [lote de veinte de GPT-6 High](importador-metrico/evaluacion/informes/chatgpt-gpt6-high-v0.27.md)
  y resolver las diferencias de literalidad de Maestro, Amante y la nota 37 de Perseguido,
  antes de acordar el procedimiento para colaboradores. Las veinte respuestas ya están conservadas,
  sin reintentos; no queda pendiente ejecutarlas por primera vez. Repetir algunos casos difíciles
  antes de adoptar una versión definitiva y comprobar las nuevas reglas en el flujo desplegado.
- Las desviaciones declaradas en notas ya se proponen solas cuando se leen sin interpretar
  ([importar](importador-metrico/funcionamiento/importar.md)); queda revisar sus avisos de
  longitud. Las erratas de rango/recuento de Ursón, Dómine, Casamiento y Mármol se consultan en la edición;
  no son errores de lectura que deba arreglar la IA. El leal criado conserva su caso complejo.
- Revisar el [informe de equivalencias](importador-metrico/equivalencias/revision-equivalencias.md)
  y los [casos complejos](importador-metrico/equivalencias/casos-complejos-equivalencias.md).
  No identificar octavas, tercetos, letrillas o sextinas únicamente por el número de versos.
- Preparar una guía breve con los resultados del [piloto 2](importador-metrico/evaluacion/README.md#contraste-con-gpt-56-instant)
  y probar el circuito con un importador real, incluida su cuenta y el modelo que tenga disponible.
  Medir los minutos de revisión y conservar las respuestas originales.
- Implementar la reimportación para cambiar la edición base o los límites de jornada.
- Cuando se retome el laboratorio, integrar la precomputación combinada y la sustitución editorial según el
  [plan aprobado](importador-metrico/arquitectura/consultas-y-precomputacion.md): una aportación
  por obra, copia básica durante la elaboración y sustitución al publicar la detallada, autoría
  por obra/jornada, versiones, invalidación y permisos por consumidor. Los análisis seguirán
  leyendo precomputados. No activar aún comparaciones públicas con básicas ni trasladar a R2.
  Los ensayos locales de datos comparables no acreditan integración ni despliegue compartido.

El historial de pruebas y entregas está en el [histórico](importador-metrico/historico/README.md).
Los guardados se consultan en el [seguimiento generado](importador-metrico/evaluacion/informes/seguimiento-lote.md),
que declara la fecha de su consulta remota. Evitar repetir aquí sus recuentos o estados por obra.

---

## A · Bloquean la migración de las secuencias

**A1 · Migrar obra por obra.** El aplicador está escrito —`npm run migracion:aplicar -- --obra
<slug>`, con `--simular` y con `--simular --ensayar`, que ejecuta la transacción entera y la
deshace—. Falta migrar cada obra cuando vuelva su Excel, con las resoluciones particulares de sus
notas y correcciones. La tabla `migracion_secuencias` ya está aplicada.
→ [plan, §5](./dominio-metrico/plan-migracion-anotaciones.md)

**A2 · Recoger los Excel que faltan.** Los cuestionarios ya se enviaron. Desde la devolución
hasta que se confirme la migración, el editor debe evitar cambios en la obra.
Las respuestas van a `migracion/respuestas/`, versionadas. Lo que un editor
no tenga claro lo pregunta antes de contestar.

**A4 · Las preguntas que la serie alirada no tiene.** La novena-lira no tiene dónde registrar la
disposición que se vea, ni la décima cuando no sea la documentada. (La canción ya no está aquí: la
estancia se reparte verso a verso y el remate pregunta medida y rima desde el 18 de septiembre.) Es el mismo hueco de la sextilla y el sexteto, y se resuelve de una vez para todo el
catálogo.

**A5 · Las rimas compartidas entre partes de una forma compuesta no tienen destino.** El editor
guarda un esquema local por sección y al reunirlas renumera la segunda con letras nuevas; si el
enlace existe, lo borra. **Un caso así no se debe migrar ni guardar: hay que detener la anotación.**
Hace falta declarar equivalencias de clase entre secciones, o una disposición global de la unidad.
Las coplas reales ordinarias ya guardan una disposición de diez versos por copla. La admisión de
rimas compartidas entre sus quintillas queda aplazada hasta la consulta editorial, sin un caso
confirmado que la requiera. Las cinco unidades excluidas quedan para el cotejo de A12.

**A12 · Cotejar las cinco unidades excluidas de la conversión de copla real.** El snapshot previo
conserva cuatro unidades en *El prado de Valencia* (vv. 1456–1465, 1486–1495, 1732–1741 y
1922–1931) y una en *Los amantes* (vv. 412–421). Las notas editoriales señalan, respectivamente,
los vv. 1456–1460, 1491–1495, 1732–1736, 1927–1931 y 417–421. Cotejar con Ana las tiradas
que contienen esos tramos, incluidas las coplas contiguas, para fijar dónde se emparejan las
quintillas y dónde queda una suelta. Una inversión o un cambio de esquema puede mantener la
agrupación de dos en dos. El cotejo y las correcciones de las obras corresponden a las editoras.

**Revisar el registro de un tramo entre dos coplas reales.** El editor aplica juntos los dos
extremos para evitar que un reparto provisional borre las respuestas de las coplas. Verificado
en una vista de prueba con los límites de *Los amantes*, vv. 1299–1403, y el tramo en 1349–1353,
tanto como fragmento de copla como quintilla integrada. Queda verificar el guardado y la
reapertura en una ficha editorial con los esquemas cotejados, según el
[criterio de anotación](../src/lib/content/dashboard-guide/chapters/13-casos-raros-metrica.md).

**A11 · Comprobar cómo se muestran las rimas al reunir partes.** Revisar el renombrado de letras
entre partes y el aviso de rimas compartidas (A5), incluido el caso en que una respuesta cubre
la sección entera. Los arreglos ya desplegados figuran en los
[contratos del registrador](dominio-metrico/contratos-del-registrador.md).

**A6 · Revisar la organización en pareados de *Adonis y Venus*, vv. 2021–2094.** La silva consonante
de orden libre deja de dar «Predominantes» por hecho y pregunta «Predominantes» o «Regulares».
La densidad ya está anotada como total; falta confirmar cuánto organizan los pareados la serie. No se asigna una respuesta automáticamente.

**A7 · Corregir las medidas del villancico de *Adonis y Venus*, vv. 852–871.** El editor ya está
avisado de la ampliación a los metros de arte menor catalogados (3–8 sílabas), una medida por
parte. Las respuestas anteriores se conservan hasta que él revise el pasaje; no son confirmación
de que las medidas anotadas sean correctas.

**Villancico y cuarteta asonantada.** Queda pendiente la discusión sobre las partes del
villancico, sus enlaces de rima y la represa, y sobre el alta de la cuarteta asonantada como
forma autónoma. Los ejemplos y los cotejos están en las
[notas de la reunión](https://app.notion.com/p/427c3bff124780bd9939df3ce33793fa).

**A8 · Revisar los géneros de quienes intervienen.** Tras convertir las respuestas antiguas,
los editores deben comprobar los pasajes con canto, personajes sobrenaturales y coros. La lista
incluye las ocho obras reales, sus responsables y los versos donde empezar. Se les avisará
cuando esté desplegado el nuevo formulario; la conversión no confirma el género de esas voces.
→ [lista y criterios de revisión](./revision-generos-intervinientes.md)

**A9 · Trasladar las notas al migrar cada obra.** Quedan 56 observaciones de caracterizaciones en
cinco obras reales, con destinos revisados por el IP. Aplicar cada decisión al procesar su Excel,
respetando correcciones y renumeraciones. La columna se conserva y los originales de lo ya
migrado quedan en el rastro; el formulario no admite nuevas notas en ella.
→ [dictamen y procedimiento](./revision-notas-caracterizaciones.md)

**A10 · Revisar los pareados de *El amor al uso*.** Las silvas de vv. 1348–1407, 2545–2612 y
2621–2644 se migraron como «Predominantes» por indicación del IP. Este preguntará a Ana Vicente
para que confirme o cambie la respuesta en el editor. No proceden de una respuesta del Excel.

**A14 · Correcciones de la editora de *Valor, agravio y mujer*.** David terminó su parte. Hay 19 de 26 secuencias anotadas en V2.
El romance de 929–1183 está registrado con su arranque rimado y los dos desplazamientos de rima
señalados por Isa. La numeración de la ficha incorpora la laguna contada después del v. 353 de
Escabias en la primera pasada.

- **1268–1302.** Isa debe confirmar la división en una espinela, cinco versos irregulares y dos
  espinelas, y revisar las marcas que atraviesan el corte.
- **1597–1691, 1712–1715, 1736–1739, 1760–1763 y 1784–1839.** Quedan pendientes las respuestas
  sobre los pareados de las cinco silvas.
- **1840–2004.** Falta revisar el cambio de alternancia en el romance en *a-a* y la conjetura
  de laguna entre 1980 y 1981 de Escabias. La primera pasada mantuvo la numeración de la ficha.

---

## B · El catálogo y su modelo

**B1 · Registrar una disposición que el catálogo no tiene.** El hueco que A4 nombra desde la serie
alirada y que alcanza también a la sextilla y al sexteto.

**B2 · Resolver las tres marcas de agudos de *Dido restaurada*.** El rasgo de final acentual
predominante está desplegado. Consultar a María Isabel Cuena si los agudos predominaban en toda
la tirada de redondillas (vv. 1557–1620) o eran localizados. Conservar las marcas hasta su
respuesta y sustituirlas por el rasgo general si confirma la mayoría y da el visto bueno.
Detalle de los tramos en [cuestiones para el IP](dominio-metrico/cuestiones-para-el-ip.md).

**B3 · La modalidad y los rasgos heredados por reutilización no son los de la posición que ocupan.**
`aabba` sale «admitida» en la segunda quintilla de la copla real, donde M&B dicen que en Lope es
siempre esa; y en la sextilla enlazada el pie quebrado es definitorio y en la quintilla que reutiliza,
admitido. Afecta a las 18 reutilizaciones. *Se decidió el 20 de agosto decirlo en prosa y no tocar
el modelo por ahora.*

**B4 · `numero_clases` admite un solo valor**, así que no puede expresar «dos o tres». Con él, las dos
cosas del soneto: si sus cuartetos pueden heredar la disposición del cuarteto, y la restricción
`max_consecutivos: 2` de sus tercetos, que la fuente enuncia y el catálogo no declara —**esta segunda
ya se puede declarar**, el auditor la comprobaría.

**B5 · Los esquemas abiertos sin restricciones**: los tres del sexteto y el de la octava real. La
pregunta a cada fuente es la que respondió la quintilla —cuántas clases, cuántas alternancias, si
admite sueltos—, pero **solo tiene respuesta cuando la fuente enuncia una regla**: de una enumeración
no se saca un mínimo.

**B6 · Un esquema de rima solo puede señalar una sección**, y los tres de la mudanza del villancico
sirven a dos. Hoy no señalan ninguna y funciona; si aparece uno que deba señalar sección y servir a
varias, habrá que emparejar por `tipo_seccion`.

**B7 · No hay dónde guardar un ejemplo de verso.** Queremos un botón de ejemplos en cada ficha.
Hay que modelarlo —de qué cuelga, cómo se guarda la anotación de clases— y luego poblarlo. Con él se
resuelve dibujar la permutación de la sextina, que hoy solo se lee.

**B8 · La `suelta` de la endecha real es un ciclo con notación y cero posiciones.** O se expanden las
posiciones o se admite que la notación baste. *Puede retirarlo una decisión sobre qué es una
endecha real.*

**B9 · Dos cosas de la seguidilla, anotadas y sin tocar.** El «Estribillo final» de la compuesta
duplica una arquitectura en vez de referenciarla, y `tipo_seccion` vale distinto en dos secciones
idénticas. *Ninguna es un defecto.*

**B10 · Completar la revisión de las desviaciones.** Queda por decidir cómo registrar las
desviaciones que requieren valores ausentes del catálogo, como ciertos metros observados.

**B11 · El separador de las notaciones no es uniforme.** Once esquemas llevan `:` —`abCabC:cdeeDfF`,
`abba:accddc`, `ABBA:CDDC`— y quince llevan `|` —`abab|cddc`, `abcabc|defdef`—; el editor pinta
siempre `|` y la restricción de la base acepta los dos. Decidir cuál gana y unificar. Aplazado el 17
de septiembre de 2026 al partir la canción, que era donde se veía.

**B12 · Una canción cuyas estancias midan distinto no se puede anotar como una secuencia.**
`primera_realizacion_define_patron` obliga a que todas midan lo mismo, y Morley y Bruerton dan un
pasaje «mezclado» de 13, 13, 13, 14 y 15 versos en *El verdadero amante*. Cuando aparezca uno se
decide si se admite o se parte en secuencias.

**B13 · Nada impide anotar combinaciones de rasgos imposibles.** Una secuencia puede llevar
«densidad de rima: ninguna» y «organización en pareados: ocasionales» a la vez, y sin rima no hay
pareados. Salió en una obra de prueba (*El padrino burlado*, vv. 1761-1791), así que falla también
el generador de `guion:pruebas`. Falta la restricción en el catálogo o en el editor V2, y que el
generador la respete. El perfil agrupa ya los rasgos por combinación, y ahí se ven.

---

## C · Rendimiento y arquitectura

**C1 · El catálogo se deriva en cada lectura.** Cuatro «tablas» del gestor son vistas sobre funciones
que recorren el catálogo entero. La caché por revisión resolvió la mitad grande; queda materializar
lo derivado —880 filas entre tres vistas— y medirlo con la caché puesta. *Cuando el editor V2 relaje
la RLS de `catalogo_metrico_estado`, la llave de la caché dejará de bastar: habrá que añadirle la
visibilidad.* Y **mientras lo derivado se cachee por revisión, un informe puede estar leyendo un
catálogo que ya no existe**: seis respuestas del pareado estuvieron fuera del repertorio y ocultas
hasta que, el 17 de septiembre de 2026, una migración subió la revisión e invalidó la caché. Hasta
entonces `audit:anotaciones` firmaba «todo lo anotado encaja».

**C3 · Nadie proyecta una anotación a notación verso a verso**, y es lo que pide la estilometría. El
editor ya la escribe, pero **vive en la pantalla**: no es un módulo puro, no recorre las desviaciones
ni la arquitectura intercalada. Hace falta una **proyección precomputada y regenerable**, con el
nombre y la notación exacta a la vez. *No puede construirse sobre `rejilla.ts`, que es un recurso
visual.* No bloquea anotar, pero es previo a comparar y cuantificar.

**C4 · Separar y renombrar `loadMetricCatalog`.** Conserva el nombre y parte del contrato de la
pantalla retirada. Debe devolver solo `MetricCatalogForEditor` y el estado de migración.

**C12 · Abrir una obra descarga el catálogo métrico entero**, unos 1,9 MB de JSON sin comprimir
medidos el 12 de noviembre de 2026: opciones de elección 637 kB, afirmaciones de las fuentes
274 kB —que el editor quizá no usa—, posiciones de rima 252 kB. No falla, pero pesa en cada carga, y
**preocupa más el tráfico de Vercel**, compartido con otros proyectos, que el egress de Supabase, que
va holgado. Primero medir qué viaja comprimido de verdad; luego quitar lo que el editor no lee y, más
adelante, cargar solo lo de la forma elegida. Va con C4.

**C5 · El disparador de posiciones toma la caja por clase de rima.**
`sincronizar_posiciones_esquema_rima_fijo` deriva las posiciones letra a letra, y de `-a-A` saca las
clases `a` y `A` como si fueran dos rimas distintas. Pero **la caja dice el arte del verso**, no con
quién rima: la lira escribe `aBabB` y son dos rimas, no cuatro. En la endecha real hubo que
corregir la clase a mano, y **cualquier rima futura entre un verso de arte menor y otro de arte
mayor caerá en lo mismo**. *Se arregla comparando en minúsculas dentro del disparador, pero antes
hay que comprobar si alguna forma poblada depende de la conducta actual.*

**C6 · Lo que la obra declara que no hay solo lo responde el editor.** Arreglado ahí y solo ahí,
porque hoy es la única vía por la que nace una secuencia. **Si vuelven a crearse obras por otra vía**
—un seeder, una importación—, hay que añadir el disparador `before insert`.

**C7 · La pestaña de secuencias se quedó sin borrador local**, y falta decidir si vuelve.

**C7bis · Dos rasgos quedan fuera del demarcador y quizá deban entrar los últimos.** `final_acentual`
y `encadenamiento_interior` están marcados `demarcable = false`. El encadenamiento es
`observabilidad: especializada` —ver que la rima final enlaza con una posición interior del
siguiente verso es lectura atenta—; desde el 18 de septiembre de 2026 es **definitorio** del
endecasílabo encadenado, forma propia, y ya no está en el suelto: si entrara en el demarcador,
separaría las dos series de endecasílabos. `final_acentual`, en cambio, es el único rasgo `directa` excluido: o la exclusión
sobra o lo que está mal es su observabilidad. *Idea a explorar, no decisión tomada*: ofrecerlos **al
final del recorrido**, cuando ya no quede ninguna pregunta fácil que separe, avisando de que son
difíciles de responder. Hoy el motor no tiene ese escalón.

**C8 · El demarcador manda 821 kB de catálogo en cada carga.** La caché de un minuto y la prosa
deduplicada —17 de septiembre de 2026— quitaron la recompilación y unos 165 kB de preguntas
repetidas. Queda el bloque gordo: **la presentación de las 90 arquitecturas viaja entera por
adelantado** —rejilla verso a verso, esquemas visuales y rasgos— y solo hace falta al abrir «Ver
detalles» de una tarjeta. *Decidido dejarlo mientras la base no se sature: traerlo todo de golpe
evita viajes durante el recorrido.* Antes de moverlo hay que medir cuánto pesa exactamente.

**C9 · La puntuación del demarcador premia coincidir sin medir cuánto se juega cada forma.** Suma
acuerdos, y cada acierto vale lo mismo para quien admite una sola realización que para quien admite
infinitas: «catorce versos» es casi una prueba para el soneto —su única extensión— y no dice nada
del septeto, al que le valen 7, 14, 21… Las dos se llevan el mismo punto, y por eso un contraste
puede acumular siete respuestas sin que ninguna separe nada. Su corolario: **«no declara» nunca
penaliza**, así que una forma vaga no se equivoca nunca. Hace falta **ponderar cada coincidencia por
la especificidad de la norma**. Es lo único que puede separar dos formas que encajan las dos, y sin
ello lo demás es maquillaje.

**C10 · La pantalla de comprobación sigue hablando el idioma de la identificación.** Durante el
recorrido dice «candidatas según tus respuestas» y lista «coincide / difiere», cuando la pregunta es
si el pasaje es o no esa forma. Con `discrepanciasEntre` ya calculado se puede marcar cada acierto
como **lo que la sostiene** o **lo que no la distingue de X** —que es la explicación de por qué el
recorrido no avanza— y presentar las dos lecturas de una misma extensión como lo que son: «un soneto
de 14» frente a «dos septetos de 7», que no compiten por lo mismo. *El veredicto de tres salidas ya
está en el motor y solo se pinta al detenerse el recorrido.*

**C11 · Unificar los modales en un componente común donde compartan estructura y comportamiento.**
Centralizar el fondo, el portal, el cierre, la gestión del foco y el scroll interior, manteniendo
las variantes que necesite cada contenido. Revisar tanto la web pública como el editor y el
dashboard; partir de `src/lib/actions/portal.ts` y de los componentes actuales de modal.

Como **referencia visual** para los diálogos de detalle, tomar «Relación aprobada» en
Obras → Relaciones → Ver relación (`src/lib/components/editor/RelacionesTab.svelte`).
La cabecera alinea el icono de estado y el título con la × de cierre. El contenido principal
destaca en primer lugar, seguido de la fuente con una línea vertical discreta. El historial
alinea acción, persona y fecha en filas compactas. Separadores finos y espacio en blanco
distinguen las secciones. En el pie, «Retirar relación» queda a la izquierda, con poco
peso visual, y «Cerrar» a la derecha. Adaptar esta jerarquía al contenido de cada modal.

**C8 · El desglose del autor se queda en dos niveles**, y **filtrar por rasgo o por esquema pide otro
selector**: hoy es «formas + subtipos anidados» en un control único que no aguanta lo que viene.

---

## D · La ficha pública

Lo que quedó abierto al cerrar el inventario de la ficha. Su relato punto por punto, con lo que se
descartó y por qué, está en el [histórico](./dominio-metrico/historico/ficha-publica-2026-09.md).

**D11 · Ficha descargable en PDF y depósito con DOI.** Antes de implementar la exportación,
definir qué datos acompañan al PDF en Zenodo, la unidad de depósito, la cita y el versionado.
Zenodo permite [reservar el DOI en el borrador](https://help.zenodo.org/docs/deposit/describe-records/reserve-doi/).
Con ese DOI se puede generar el PDF y subirlo junto con los datos aprobados antes de publicar el depósito.

**D12 · Aclarar qué se quiere comparar entre cuadros.** El esquema métrico ya permite consultar
las secuencias de cada cuadro. Antes de añadir recuentos o porcentajes a la ficha, concretar qué
pregunta deberían responder.

**D13 · Emojis en la sinopsis pública.** Pendiente de concretar su uso.

**D14 · Verificar en fichas las extensiones irregulares y las repeticiones.** Las pruebas de
[construcción métrica](../src/lib/components/ficha/construccion-metrica.test.ts) cubren la
lectura de fragmentos y versos adicionales. Queda comprobar en el navegador la media seguidilla
de *El caballero de Olmedo*, vv. 886–887, cuando la obra llegue a vista previa. Sus posiciones
3 y 4 ya están registradas.

En *Triunfos de Amor y Fortuna* queda anotar y comprobar la seguidilla de los vv. 2897–2901
(`7– 5a 7– 5a 5a`, cinco versos y cuatro posiciones del patrón) y el pareado de los
vv. 2902–2904 (`6a 6a 6a`, con el v. 2904 como repetición del v. 2902).
El corte de los vv. 2905–2909 corresponde a la editora. Para los versos repetidos se usa la marca
de Caracterizaciones.

**D1 · Los gráficos de análisis no llevan a ninguna parte.** Un tramo del código de barras o una
barra de la evolución debería abrir o filtrar las secuencias que cuenta. Hoy solo se miran.

**Piezas relacionadas en el código de barras.** En **De un vistazo**, añadir la opción
**Mostrar piezas relacionadas**, apagada por defecto. Al activarla, cargar los datos métricos
públicos de las piezas y situarlas donde indique la fuente de cada relación. Mostrar el título
y la numeración propia de cada pieza, con los mismos colores para las formas métricas.
Agrupar las piezas que compartan posición cuando el orden carezca de documentación.

**D2 · La lectura de la evolución a lo largo de la obra.** No es dibujar otro gráfico: es decidir
antes qué significan `numero_efectivo_formas` y `densidad_transiciones` **dentro de una sola obra**
—hoy sirven para comparar obras entre sí en `/obras`— y si «se concentra» o «se diversifica» es
afirmable con lo que se mide.

**D3 · Los comentarios que no cuelgan de una secuencia no se pintan.** La ficha solo muestra los
que llevan `secuencia_id`; quedan fuera los generales y los ligados a una jornada o un cuadro.

**D4 · Los slugs de las arquitecturas.** Los nombres se corrigieron el 10 de septiembre; los slugs
no, porque viajan en el JSON de la ficha y en las URLs del catálogo y renombrarlos pide recompute y
repaso de enlaces. Dos desajustes esperan ese día: `terceto/endecasilabica_consonante` se llama
«Endecasílabo», y los slugs dicen `octosilabica` donde el nombre dice «Octosílabo». Y falta decidir
cómo nombrar la única arquitectura del endecasílabo suelto, que ya lo dice todo en el nombre de su
forma.

**D9 · La cita no invierte el nombre del editor.** `/como-citarnos` escribe «González Mesas,
Emma», pero `editores` solo guarda `nombre_completo`, y adivinar dónde acaba el nombre falla con
«José María» o «de la Fuente». La cita de la ficha y la de cada gráfico van en orden natural hasta
que haya apellidos en la base.

**D10 · El laboratorio sigue en ECharts.** La ficha pintaba el perfil con ECharts y ya no: todos
sus gráficos son SVG con d3 y se descargan por `$lib/figuras`. El laboratorio y la miniatura del
perfil en `/autores` (`MiniMetricDonut`) siguen con ECharts, y sus gráficos no se pueden
descargar. Pasarlos al mismo sistema es rehacerlos con `MetricDonut` y los tokens de
`$lib/figuras/tema`.

**D6 · Estados vacíos y cobertura parcial**, en métrica, jornadas, sinopsis y anotaciones: qué
enseña la ficha de una obra a medio anotar.

**D7 · El modal de secuencia, lo que le falta de accesibilidad**: comprobación visual en móvil y
decidir si se confina el foco del todo.

**D8 · Los patrones repetidos.** *Aplazado a propósito*: no se detecta ninguno hasta acordar qué
es un patrón y con qué umbral, y hasta tener corpus publicado suficiente para contrastarlo. Con una
obra delante, cualquier lista sería arbitraria.

---

## E · Lo que dejó la auditoría de fuentes

La auditoría está terminada: 267 afirmaciones resueltas y 57 migraciones. Qué se hizo y qué enseñó
está en el [registro](./dominio-metrico/historico/auditoria-de-fuentes-2026-09.md); el método, por
si hay que repetirlo, en [el plan](./dominio-metrico/plan-auditoria-fuentes.md).

**E1 · Fase 5: informe y muestra humana.** El cierre: que un tercero pueda repetir la auditoría sin
fiarse de nosotros.

**E2 · Los 66 esquemas que las fuentes dan y el catálogo no tiene**, en 22 fichas. Forma por forma y con el libro abierto: el volcado de Navarro lee la `c` como
`e` y algunas cadenas son varias estrofas seguidas. **La lista mecánica no es una lista de
trabajo.** *Cuando se aborde, entran como esquemas de la arquitectura con modalidad `admitida`,
nunca `definitoria`* —decidido el 17 de septiembre—: la distribución sigue siendo variable y lo que
se documenta es solo lo ya encontrado. Si entran, **la canción petrarquista dejará de tener una
sola arquitectura regular**. Y uno tiene ya destino dicho por el IP: `ABCABCDD`, la «canción toda
en endecasílabos» de *Barlaán y Josafat* (Morley y Bruerton, p. 176), es un esquema de **octava
real**, no una canción; el término legado `cancion_endecasilaba` apunta ahí.

**E3 · Las 23 afirmaciones que matizan sobre formas con esquema definitorio.** Lo único del inventario
de divergencias que apunta a desacuerdo real, no a silencio.
→ [divergencias con las fuentes](./dominio-metrico/divergencias-con-las-fuentes.md)

**E4 · Las 19 denominaciones** sin eco en su fuente o sin fuente declarada.

**E5 · Once candidatas a endurecimiento**, que `npm run senal:endurecimiento` señala sobre las 306
afirmaciones: resumen una oración con cautela —«podía», «pueden», «generalmente», «frecuente»— sin
recogerla. Son candidatas, no veredictos: lo decide abrir el libro.

**E6 · Tres comprobaciones mecánicas escritas a medias.** Las entradas del *Diccionario* con sentidos
numerados —acertó seis de seis sin existir—, la señal de endurecimiento invertida para detectar
cuándo la ficha ablanda a la fuente, y el cotejo de los epígrafes de Jauralde contra el epub.

**E7 · Dos propuestas sin redactar:** `cfb377cd` (septeto-lira de Navarro) y la afirmación del cubo
limpio que quedó sin decidir.

**E8 · Tres comprobaciones que salieron de cuestiones para el IP.** Los datos de las tres coplas
reales de *El caballero de Olmedo* —qué disposición tiene cada quintilla y dónde caen los
quiebros—, que es el único sitio donde el corpus puede contrastar lo que las fuentes dicen del
emparejamiento: **ya se piden en el Excel de la obra**; cuando vuelva, contrastarlos. Comprobar contra lo anotado que **ningún pasaje con quebrado esté
registrado como versificación irregular**, que es el error fácil al anotar y que la definición ya
excluye. *Esa secuencia de* Lo fingido y lo cierto (prueba) *quedó anotada como **silva**, y el guion la
vuelve a construir como villancico: al regenerar las pruebas volverá a serlo, que es lo que
interesa, porque es la única secuencia que ejercita secciones dentro de secciones.*

**E9 · Cuatro cabos de consistencia**, ninguno de auditoría. `40c2c354` habla de Morley y Bruerton
en singular —«La caracteriza»—, y sus dos hermanas ya se arreglaron. El *Diccionario* se cita de dos
maneras: ocho fichas con «s. v.» frente a 53 con «Entrada», y quince sin página. `22c63f36` enumera
«series arromanzadas» entre los tipos con nombre de la seguidilla, y en el § 498 aparece como
ejemplo suelto de García Lorca, no como categoría. Y queda la idea de **un párrafo de cabecera en
«Lo que dicen las fuentes» para cuando las seis disientan mucho**: no hace falta todavía, porque el
caso que la sugirió se resolvió documentando cada voz por separado.

**E10 · La prosa de las fichas no se ha releído con las fuentes ya firmes.** Se escribió en agosto
apoyándose en unas afirmaciones que la auditoría corrigió después en más de cien puntos.

---

## F · Fuera del dominio métrico

**F1 · Los sesenta enums en `CHECK`** y los tres sitios donde viven los vocabularios.
→ [revisión de vocabularios](./revision-de-vocabularios.md)

**Relaciones entre obras.** Validado en local el circuito de aviso, aprobación por administración
y consulta como editor desde ambas obras. La retirada ya se comprobó en el ensayo técnico.
Se aplaza la revisión visual de ambas fichas públicas.
Véase el [modelo acordado](./control-obras/README.md#piezas-breves-iniciales-y-relaciones). Queda por decidir
el tratamiento de fecha y lugar y el análisis conjunto.

**Revisión editorial de cruces de jornada.** Los casos de *El prado de Valencia*,
vv. 2256–2859, y *El mercader amante*, vv. 966–1453, quedan para sus editores.
Véase [la guía de Secuencias](../src/lib/content/dashboard-guide/chapters/05-paso-secuencias.md).
