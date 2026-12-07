# Metodología del perfil métrico (obra y autor)

> **Para qué sirve este documento.** Recoge las **decisiones metodológicas** detrás de los
> datos precomputados (`obras_resumen`, `autores_resumen` y los JSON de
> `artefactos_publicos`): qué mide cada cosa, cómo se calcula
> y, sobre todo, **por qué** se decidió así. El [mapa de la precomputación](mapa-precomputacion.md)
> dice *dónde vive* cada dato hoy y se genera de la base; este dice *por qué* y con qué criterio,
> para poder recordar y defender las decisiones cuando el corpus crezca o haya que revisarlas.
>
> **Fuente de verdad del cálculo precomputado:** las funciones SQL de las migraciones
> (`recompute_obra_resumen`, `recompute_autor_resumen` y las productoras de artefactos). Si este
> documento y el SQL difieren,
> manda el SQL y se corrige aquí. Las distancias provisionales del laboratorio (§5) son una
> excepción deliberada: se calculan en cliente desde `src/lib/laboratorio/distancias.ts`, sin
> persistirse en tablas.
>
> **Principios rectores:**
> 1. **La DB es la fuente de verdad** de campos y vocabularios; no se inventan equivalencias.
> 2. **No falsear datos:** nunca se atribuye una métrica a una autoría que no está establecida,
>    ni se presenta como "típico" algo calculado sobre una muestra que no lo soporta.
>
> **Documento vivo.** Es el lugar **canónico** donde se anota *qué se cuantifica, cómo y por qué*.
> Cada vez que se añada o cambie una medida, algoritmo o agregación (en obra, autor o lo que venga),
> **anótese aquí** la definición y su justificación. Si una medida se calcula pero no está descrita
> abajo, falta documentarla.

La separación entre cálculo intermedio, artefacto por entidad e índices globales está documentada
en [arquitectura-artefactos-publicos.md](arquitectura-artefactos-publicos.md). Los nombres de clave y
los contratos JSON son parte de la interfaz pública interna; cambiar de Postgres a R2 no debe
cambiar el significado de las medidas descritas aquí.

La [revisión general de medidas](./inventario-medidas-analiticas.md), iniciada al preparar la
incorporación de fichas básicas, audita los cálculos de obra, autor, comparativas y laboratorio
también para las detalladas. Distingue decisiones confirmadas y propuestas abiertas sobre ceros,
ausencias, denominadores y cobertura. Aún no modifica las fórmulas vigentes descritas abajo;
sus cambios se incorporarán aquí al implementarlos y verificarlos.

---

## 1. Métricas a nivel de obra (`obras_resumen`)

Canon del cálculo:
[20260618220000_obras_resumen_nucleo.sql](../supabase/migrations/20260618220000_obras_resumen_nucleo.sql)
(métricas) y [20260619143000_obras_resumen_estructura_barcode.sql](../supabase/migrations/20260619143000_obras_resumen_estructura_barcode.sql)
(cortes de estructura). La **fuente de datos** es `secuencias_metricas` (una fila por secuencia
métrica: rango `v_ini`–`v_fin`, `n_versos`, `estrofa_tipo_id`, flags, intervenciones…), más las
tablas satélite que se citan en cada medida.

### 1.0 Arquitectura del recompute

`recompute_obra_resumen(obra)` es un **wrapper** estable (el que llaman endpoints, dashboard y
`recompute_all`) que ejecuta dos pasos:
- `recompute_obra_resumen_metricas` — todas las medidas de §1.2–§1.8.
- `recompute_obra_resumen_estructura` — solo los cortes `jornadas_tramos`/`cuadros_tramos` (§1.7).

*Por qué separados:* la estructura se añadió después (mini-barcode del catálogo) y es un cálculo
barato e independiente; partirlo evita reescribir la función métrica grande. El resumen se
**recalcula entero al pulsar el botón**, no en el autosave; un trigger en `secuencias_metricas`
(y tablas satélite) solo marca `metrica_sucia` (write barato).

Desde el 12 de septiembre de 2026, el resumen es cálculo intermedio. La cola llama a
`recompute_obra_artefactos_global`, que actualiza el resumen y publica por separado la ficha completa
(`obra_ficha`) y los hechos compactos por secuencia (`obra_analisis`). La primera sirve la ficha; la
segunda alimenta autores, comparativas y laboratorio sin transportar la ficha entera.

### 1.1 Resolución de forma

**Desde el 7 de septiembre de 2026 la forma de una secuencia es la que declara su anotación**, en
`anotaciones_metricas`, y no el `estrofa_tipo` del vocabulario legado. El emparejamiento vive en un
solo sitio, `formas_de_la_obra(obra)`, que devuelve por secuencia:

| | |
| --- | --- |
| `forma_slug` | `formas_metricas.slug` — la forma. Sustituye a la «forma raíz», que era el término padre |
| `arquitectura_slug` | `arquitecturas_forma.slug` — lo que antes era el término hijo: la realización concreta |
| `tipo_forma` | `forma_espanola` / `forma_italiana`, **derivado de la tradición de la forma**, que es una y solo una |

De ahí leen el recompute de la obra y los dos ayudantes del perfil de autor —`perfil_formas_rango` y
`perfil_formas_hijos_rango`—, que antes repetían el join legado cada uno por su cuenta.

> **Las obras aún no migradas no tienen perfil.** Una secuencia sin anotación no entra en el reparto
> de formas ni en el número efectivo, y sus arrays de filtro salen vacíos. No es un fallo: es la
> degradación decidida al sustituir la lectura anterior, y se deshace obra por obra al migrarlas. El
> barcode sí las conserva, porque ahí lo que se dibuja es el pasaje.
>
> **La versificación irregular y el verso aislado** son ahora tramos sin forma del catálogo
> (`tipo_registro = 'sin_forma'`), no formas: aparecen en tramos y en el reparto como cualquier
> otra, pero no son comparables con ellas y habrá que tratarlas aparte al construir distancias.

### 1.2 Extensión y estructura

- **`total_versos`** = `sum(n_versos)` de las secuencias. *No* se usa `obras.total_versos`
  (nullable, mantenimiento incierto). Decisión 0.5 del plan abierta para reconciliarlos.
- **`n_secuencias`** = nº de secuencias métricas.
- **`n_jornadas`** = nº de jornadas de la obra.

### 1.3 Diversidad métrica

- **`n_formas_distintas`** = nº de formas raíz distintas. Recuento simple (sensible a la longitud:
  obras largas tienden a más formas). Útil como cifra cruda, no como medida de diversidad.
- **`numero_efectivo_formas`** = `exp(H)`, con `H = −Σ pᵢ·ln pᵢ` sobre las **proporciones de versos
  por forma**. Número de Hill de orden 1 (= "número efectivo de formas").
  - *Por qué este y no `n_formas_distintas`:* es **robusto a la longitud** (no crece sin límite con
    los versos) y mide el **reparto** (dominancia/uniformidad), no el recuento. Una obra con 8
    formas donde una copa el 95 % tiene diversidad efectiva ≈ 1; otra con 3 formas al 33 % ≈ 3.
  - *Sin denominador V:* no depende del tamaño del vocabulario, así que **añadir formas nuevas al
    vocabulario no obliga a recalcular** el corpus por esta métrica.
  - Excluye del cálculo las secuencias sin forma asignada.
- **`p_max`** = proporción de versos de la forma dominante (∈ (0, 1]). Complementa al número
  efectivo: distingue "una forma manda" (p_max alto) de reparto plano (p_max bajo).

### 1.4 Densidad / ritmo de cambio métrico

- **`densidad_transiciones`** = `(n_secuencias / total_versos) × 100`. Cambios métricos por cada 100
  versos: alta = polimetría "picada" (muchos tramos cortos); baja = tiradas largas de una forma.

### 1.5 Caracterizaciones por rango (`secuencias_caracterizaciones_rango`)

Estas no dependen de la forma, sino de rangos `v_ini`–`v_fin` declarados sobre la secuencia, con un
`tipo_caracterizacion_rango` del vocabulario `caracterizacion_rango`.

- **Prosa entre secuencias**. Los dos versos localizan el pasaje y pueden ser el último de una
  secuencia y el primero de la siguiente. Se guarda una sola marca, asociada a la secuencia desde
  la que se anota. La ficha muestra la localización y toma de esa asociación la forma. Los dos
  números son referencias y quedan fuera del cómputo de extensión de la prosa.
- **`pct_cantado`** = versos en rangos de tipo **`cantado`** / `total_versos`. "Cantado" **no es una
  forma** (error frecuente): es un término de `fenomenos_enunciativos` (hijo de `caracterizacion_rango`).
  Calcularlo desde la forma daría siempre 0.
- En el **perfil métrico de la ficha**, al pasar el ratón o dar foco a «Versos cantados» se
  atenúan en el listado las formas que no contienen ningún rango cantado. La fila «Versos cantados»
  cuenta la unión de esos rangos y sigue el selector de porcentaje o versos. Su denominador es el
  mismo conjunto de secuencias que alimenta el perfil: la obra o la jornada seleccionada. El canto
  no añade un sector a la rosquilla, pues sus versos ya están incluidos en las formas.
- **`variaciones_presentes`** (array) = términos de `caracterizacion_rango` usados en la obra, para
  filtrar. (Sustituye a la tabla `secuencias_variaciones`, ya inexistente.)
- **Lo que se ofrece hoy son solo fenómenos enunciativos**: `cantado`, `prosa` y
  `evocacion_metrica`, que llegó el 7 de septiembre de 2026 desde dos columnas propias de la
  secuencia. Las otras dos familias —`irregularidades_metricas` e `final_acentual`— siguen
  **escritas en las filas ya anotadas pero retiradas del selector**: su sitio es una desviación o un
  rasgo del catálogo nuevo. Así que este array mezcla dos vocabularios mientras dure la migración, y
  se vaciará de irregularidades cuando termine.

Las observaciones históricas de caracterizaciones se trasladan según su contenido: datos a los
selectores o a la descripción de la desviación; interpretación a comentarios públicos de la
secuencia, con los versos al principio del texto. El formulario de caracterizaciones ya no admite
notas. La columna original se conserva durante la migración y no participa en estos indicadores.
El [dictamen por nota](./revision-notas-caracterizaciones.md) recoge las decisiones y su aplicación.

### 1.6 Contexto dramático

- **`generos_intervinientes`**: conjunto por secuencia de `masculino`, `femenino` e
  `indeterminado`, de una a tres selecciones distintas. `NULL` es pendiente. Indeterminado incluye
  personajes sin género definido y voces cuyo género no permite identificar el texto; cuenta como
  respuesta. Se refiere a habla o canto, también de coros y voces colectivas, no a presencia escénica.
  El análisis y el laboratorio ofrecen `intervencion_masculina`, `intervencion_femenina` e
  `intervencion_indeterminada`: secuencias que seleccionan cada género / secuencias con respuesta.
  Las categorías se solapan; los porcentajes pueden sumar más del 100 %. El recuento `no` significa
  que ese género no está seleccionado, sin inferir una ausencia a partir de voces indeterminadas.
  Exclusiva significa que solo se seleccionó ese género; compartida, que también se seleccionó otro.
  No se funden las selecciones de toda la obra para atribuir coexistencia dentro de una secuencia.
- **`intervencion_femenina` en `obras_resumen`** es una proyección heredada de compatibilidad,
  no la fuente de las nuevas consultas de género. La columna anterior de secuencia se conserva
  durante el despliegue: femenino solo → exclusiva; femenino y otro → compartida; masculino solo →
  sin intervención; indeterminado sin femenino o pendiente → `NULL`.
- **`intervencion_donaire` / `intervencion_sobrenaturales`**: el enum real
  es **por secuencia** (`sin_intervencion | exclusiva | compartida`). Agregado a nivel de obra: si
  coexisten `exclusiva` y `compartida` → **`mixta`**; si solo una → esa; si ninguna →
  `sin_intervencion`. (No existen 'ninguna' ni 'mixta' a nivel de secuencia; 'mixta' es solo el
  agregado de obra.)
- **`tiene_versos_partidos`** = `bool_or(versos_partidos)` sobre las secuencias; queda en `NULL` si alguna está pendiente.
- **`tiene_cambio_espacio`** = `bool_or(inaugura_espacio)` sobre las secuencias; queda en `NULL` si alguna está pendiente.
- **Lo que no hay en la obra se marca en la obra**, desde el 7 de septiembre de 2026:
  `obras.sin_figuras_donaire`, `sin_personajes_sobrenaturales` y `sin_eventos_sobrenaturales`, tres
  booleanos `not null` que son casillas y no preguntas: marcarlas cierra la pregunta en todas sus
  secuencias —las deja en `sin_intervencion` y bloqueadas—, y sin marcar cada secuencia la responde.
  **No existe el «sí»**: lo que afirma que las hay son las secuencias, y decirlo arriba no marcaría
  un sí en ninguna. Dos disparadores impiden que una secuencia declare lo que su obra tiene marcado
  y que una obra marque lo que alguna secuencia declara.
- **`secuencias_metricas.evento_sobrenatural`** (sí/no) registra que en el pasaje ocurra un milagro,
  una aparición o una transformación, hable o no un personaje sobrenatural. **Todavía no se agrega
  al resumen**: se le dará su medida al rehacer la precomputación sobre el catálogo nuevo, y no
  antes, para no escribir dos veces la misma función.

### 1.7 Visualización: barcode métrico y cortes estructurales

- **`tramos`** (jsonb) = barcode de formas. Tramos **contiguos de la misma forma raíz se fusionan**
  con el algoritmo estándar de *islas* (gaps-and-islands: `rn − row_number() over (partition by
  forma)` es constante dentro de cada racha contigua). Cada tramo: `{i: v_ini, f: v_fin, s:
  forma_slug, t: tipo_forma}`. Sustituye el cálculo en vivo que antes hacía el cliente.
- **`perfil_formas`** (jsonb) = `{forma_slug: n_versos}`. Es la base del número efectivo y del
  perfil de autor (§2.2). No fusiona: suma versos por forma en toda la obra.
- **`jornadas_tramos`** (jsonb) = `[{i: v_ini, f: v_fin, n: jornada_num}]`. Cortes de jornada para
  pintar divisiones sobre el mini-barcode del catálogo.
- **`cuadros_tramos`** (jsonb) = `[{i, f, n: cuadro_num, j: jornada_num}]`. Cortes de cuadro.

Las descargas del diagrama permiten elegir obra completa, todas las jornadas en una imagen o una
jornada concreta, conservando la numeración original. La pista de canto se activa de forma
independiente. La leyenda incluye solo las formas visibles, por primera aparición. En blanco y
negro se conservan los límites y proporciones, con grises y patrones compartidos con las muestras
de la leyenda. La asignación se calcula para toda la obra y se mantiene al elegir una jornada:
los contrastes lisos se reservan primero a las formas con los tramos más cortos. Se puede añadir
el número de cada forma dentro del tramo; solo los que no caben salen fuera, con guías cortas y
separación entre etiquetas. El tramo conserva siempre su extensión exacta.

En todos los gráficos descargables, la obra encabeza la imagen en Bona Nova cursiva y mayor tamaño;
debajo figura la descripción del gráfico en Inter, con peso normal y su alcance cuando se elige
obra completa, todas las jornadas o una jornada individual. Ambas fuentes se incrustan en el archivo.
La imagen conserva el
sello del sitio y su leyenda. La fuente y la licencia se muestran en el panel de descarga y se
mantienen en los metadatos SVG/PNG, sin pie bibliográfico ni línea de «Anotación métrica» visibles.

El perfil métrico descargable comparte la asignación de grises y tramas del diagrama de esa obra,
también al mostrar sus jornadas. Su exportador permite elegir obra completa, todas las jornadas o
una jornada individual, independientemente de la vista de la ficha; al abrirlo toma esa vista como
punto de partida. Reutiliza los perfiles y el resumen de canto ya calculados para cada alcance.
Cada muestra de la leyenda conserva el nombre y su porcentaje o
número de versos, sin números identificadores dentro de los sectores. Las figuras, tanto
en color como en blanco y negro, usan ángulos exactamente proporcionales, sin el mínimo de dos
grados que conserva el componente de pantalla. Las formas pequeñas siguen figurando en la leyenda.

### 1.8 Arrays de filtro (facetas del catálogo)

Guardan **slugs** (`termino`) para filtrar por solapamiento (`&&`/GIN). La etiqueta visible se
resuelve en lectura (§1.9):
- **`formas_presentes`** — formas raíz presentes.
- **`formas_busqueda`** amplía la faceta de formas del buscador con los tramos registrados como formas
  integradas. Se deriva de `formas_presentes` y las desviaciones de la ficha precomputada. El perfil
  sigue contando los versos bajo la forma principal de la secuencia.
- **`tipos_forma_presentes`** — `forma_espanola` / `forma_italiana`, derivados de la tradición.
- **`metros_presentes`** — **la unión de dos cosas**: los metros que la arquitectura fija en sus
  esquemas y los que la anotación responde. Hacen falta las dos: la medida de toda forma isosilábica
  es arquitectura y no se pregunta, así que con solo lo respondido una obra entera de redondillas se
  quedaría sin metros.
- **`variaciones_presentes`** — §1.5.
- **`subtipos_presentes`** — **los esquemas de rima elegidos** (`esquemas_rima.slug`). Antes eran los
  subtipos de estrofa de `secuencias_subtipos_estrofa`, 379 filas que eran todas esquemas de
  quintilla: nombraban la disposición de la rima, que en el catálogo nuevo es una respuesta y no un
  término aparte.

### 1.9 Slugs vs etiquetas

Las tablas precomputadas guardan **slugs**, clave estable, **nunca la etiqueta** (editable →
quedaría obsoleta al renombrar). El nombre visible se resuelve **en lectura**, vía un loader
cacheado (TTL 60s). **Desde el 7 de septiembre de 2026 los nombres métricos vienen del catálogo**,
no del vocabulario: `vocabulario_metrico_publico()` devuelve formas, arquitecturas, esquemas de rima
y metros con la forma de una fila de vocabulario, para que ninguna superficie tenga que enterarse.
Género y caracterizaciones siguen viniendo de `vocabularios`. *Riesgo
conocido:* si se renombra un `termino`, los arrays quedan obsoletos hasta el siguiente recompute;
se asume y, si hace falta, se fuerza `recompute_all()`.

### 1.10 Derivados en el catálogo (no son columnas)

El catálogo **consume** lo anterior sin añadir dato nuevo: mini-barcode (`CatalogMetricBar` /
`MetricBarcode`) desde `tramos`(+cortes), chips de diversidad/densidad/nº formas, orden por
`diversidad` (`numero_efectivo_formas`) o `densidad` (`densidad_transiciones`), y facetas de filtro
desde los arrays de §1.8. Todo *gated* por la visibilidad de secciones públicas.

---

## 2. Perfil métrico de autor (`autores_resumen`)

El perfil de un autor **no es el promedio de los perfiles de sus obras**: la agregación tiene
decisiones metodológicas que deben ser **únicas y coherentes** en todas las vistas (ficha de
autor y laboratorio). Por eso se precomputa. Decisiones cerradas el **2026-06-19**.

### 2.1 Qué obras alimentan el perfil — regla de atribución mono-autor

> **Principio:** una unidad métrica cuenta para un autor **solo si su autoría es inequívoca y
> de un solo autor en ese ámbito**. Nunca se reparte la métrica de una obra entre coautores ni
> se atribuye a una propuesta de autoría dudosa.

Modelo real de autoría: `obras → grupos_atribucion → atribuciones → atribucion_autores → autores`.
- El **scope** lo fija el grupo (`grupos_atribucion` tiene XOR `obra_id`/`jornada_id`): hay grupos
  de **obra** y grupos de **jornada**.
- Un grupo puede tener **varias atribuciones rivales** (propuestas).
- `atribuciones.perfil_metrico` (boolean) marca **la** atribución elegida como base del análisis
  métrico. (Es el flag canónico; `usable_perfil_metrico`/`atribucion_preferente` ya no existen.)
- Una atribución puede listar **varios autores** (`composicion_autoria = colaborada`).

**Unidad atribuible a un autor X** = un grupo que cumple **las dos** condiciones:
1. tiene **exactamente una** atribución con `perfil_metrico = true`, y
2. esa atribución tiene **exactamente un** autor, que es X.

De ahí:
- **Grupo de obra** mono-autor → cuenta **toda la obra** para X.
- **Grupo de jornada** mono-autor → cuenta **esa jornada** para X (comedias en colaboración).
- **Obra con ≥2 autores a nivel obra** (atribución de obra colaborada, o varias propuestas) →
  **no cuenta a nivel obra para nadie**; solo cuentan sus jornadas que sean mono-autor.

*Por qué:* atribuir la métrica de una obra colaborada a uno de sus autores falsearía su perfil;
atribuirla a "propuestas" dudosas convertiría hipótesis en dato. La regla es deliberadamente
conservadora: ante la duda, no cuenta.

### 2.2 Ponderación: **por extensión** (un verso = un voto)

`perfil_formas` agregado del autor = **suma de versos por forma** sobre todas sus unidades.
- *Por qué:* es la opción que el documento de estrategias recomienda y la más natural de
  agregar; refleja el peso real de cada forma en su producción.
- *Alternativa descartada:* "por obra" (normalizar cada obra al 100 % y promediar) daría el
  mismo voto a una loa de 200 versos que a una comedia de 3000. Si en el futuro se quiere esa
  lectura, ya la aporta el `numero_efectivo_formas_medio` (§2.3), sin necesidad de cambiar la
  ponderación del perfil.

Para el futuro contraste con el corpus mixto quedó aceptado el 29 de octubre mantener esta
ponderación por extensión y estudiar aparte la variación entre obras. El referente de una obra
excluirá esa propia obra y todas sus jornadas; esa comparación todavía debe implementarse y
validarse. Para resumir indicadores entre obras se aprobaron mediana y cuartiles como lectura
principal, manteniendo la media accesible y las poblaciones explícitas, según
el [inventario general](./inventario-medidas-analiticas.md#media-y-mediana-presentación-acordada).
No se construye el perfil agregado normalizando medianas por forma: no tienen por qué sumar 100 %.

### 2.3 Dos medidas de diversidad — y por qué las jornadas se tratan distinto

Son **dos métricas con dominios distintos**, no redundantes:

| Métrica | Sobre qué se calcula | Qué responde |
|---|---|---|
| `numero_efectivo_formas_agregado` | El `perfil_formas` agregado de **todas** las unidades (obras enteras **+** jornadas sueltas) | "¿Cómo de variado es **todo su repertorio**?" |
| `numero_efectivo_formas_medio` | Media del nº efectivo **solo de sus obras enteras** mono-autor (jornadas sueltas **excluidas**) | "¿Cómo de variada es **una obra típica** suya?" |

**Por qué las jornadas entran en el agregado pero NO en la media** (decisión clave, 2026-06-19):
- En el **agregado** no hay problema: sumar versos por forma es asociativo, da igual cómo se
  agruparan; es un único reparto sobre todo el material atribuido.
- En la **media** sí: una **jornada suelta es una muestra truncada y sesgada** de la estructura
  métrica de una obra (una jornada puede estar dominada por una forma por diseño dramático). Su
  número efectivo **no es comparable** con el de una obra completa; promediarlos juntos
  contaminaría la media con un sesgo estadístico. Por eso "diversidad de una obra típica" se
  calcula **solo sobre obras completas**.
- Si un autor **no tiene ninguna obra entera propia** (solo fragmentos de colaboradas),
  `numero_efectivo_formas_medio` queda **NULL → "no aplicable"**, dicho con honestidad, en vez
  de inventar un valor.

> **Nota de recall.** El default es: jornadas **incluidas en el agregado, excluidas de la media**.
> Si en el futuro las jornadas sueltas resultan problemáticas también para el agregado (p. ej.
> demasiadas y muy sesgadas), la decisión sería excluirlas del todo del perfil del autor — es un
> cambio acotado en `recompute_autor_resumen`. Hoy **no** se excluyen del agregado.

### 2.4 Dos alcances: `publico` y `completo`

El perfil depende del **rol** del que mira, igual que la visibilidad de `obras`:

| `alcance` | Agrega sobre | Lo ve |
|---|---|---|
| `publico` | Obras **publicadas y visibles** | anónimo y usuario logueado |
| `completo` | **Todas** las obras publicadas (incl. no visibles) | admin / IP |

- *Por qué dos:* un agregado no se puede "des-sumar". Para que admin/IP vean el perfil con obras
  aún no visibles **sin** filtrar esos datos al público, hay que materializar **dos** agregados.
- *Para qué el `completo`:* admin/IP **previsualizan cómo cambiará el perfil de un autor al
  publicar una obra nueva antes de hacerla visible a todos** — relevante mientras el corpus crece
  y los datos se mueven mucho.
- Se materializan como **dos filas por autor**, PK `(autor_id, alcance)`. La RLS deja leer las
  filas `publico` a cualquiera y las `completo` solo a admin/IP (`auth_is_admin_or_ip()`), así
  que el reparto por rol es automático y las filas `publico` son **seguras por construcción**.

### 2.5 Fiabilidad: señal cruda + banda derivada en lectura

El perfil de un autor con 1 obra es ruido; con 30, robusto. Para marcarlo:
- **No** se guarda una columna `fiabilidad`. Se guardan las **señales crudas**
  `total_versos_autor` y `n_obras_completas` (+ `n_jornadas_sueltas`).
- La banda **baja / media / alta** se **deriva en la capa de lectura** (TS) desde una **constante
  editable**. *Por qué:* cambiar los umbrales es una decisión de presentación; así se ajusta
  **sin recompute ni migración**, editando un número.
- Umbrales tentativos (a afinar): por `total_versos_autor` — p. ej. `< 1500` baja, `1500–6000`
  media, `> 6000` alta. (Ajustar cuando haya volumen real.)

### 2.6 Mantenimiento e invalidación

- **Botón "Actualizar datos públicos" de una obra** → recalcula esa obra, sus artefactos, los
  autores afectados (los que tienen alguna unidad mono-autor en ella) y los índices/comparativas
  globales. La cola usa `recompute_obra_artefactos_global`, `recompute_autor_artefactos_global` y
  `finalizar_recompute_datos_publicos`; `recompute_obra_y_autores` conserva el mismo grafo para uso
  directo desde SQL.
- **Cambiar `visible_publico` / `estado` de una obra** → marca a sus autores `metrica_sucia`
  (afecta solo al alcance `publico`). El recálculo ocurre en el **siguiente botón** o en
  `recompute_all`. *Por qué diferido:* coherente con la política de "visibilidad estable, no
  invalidar cachés"; los cambios de visibilidad son raros.
- **`recompute_all`** reconstruye todas las obras y luego todos los autores una sola vez, borra
  entidades que ya no pertenecen al corpus y publica al final los índices y comparativas.
- Marcar un artefacto `sucio` no borra su payload. La lectura continúa con la última versión
  coherente hasta que el recompute la sustituye atómicamente.

### 2.7 Qué NO se hace (y por qué)

- **Distancia entre autores:** pospuesta hasta tener volumen suficiente por autor (comparar un
  autor de 30 obras con uno de 1 es comparar señal con ruido). Se guarda el perfil; la comparación
  se aplaza.
- **Biografía, fechas de nacimiento/muerte, nota biográfica:** **no hay campo** en `autores`
  (solo nombre, variantes, slug e identificadores de autoridad VIAF/Wikidata/BNE). No se inventa;
  como mucho se enlaza a las autoridades externas desde los IDs existentes.

---

## 3. Ficha de autor: dos conjuntos de obras distintos

Consecuencia directa del principio "no falsear" (§2.1):

| Conjunto | Qué incluye | Para qué |
|---|---|---|
| **Perfil métrico** | Solo unidades mono-autor `perfil_metrico=true` (obras enteras + jornadas sueltas, §2.1) | Los agregados de `autores_resumen` |
| **Obras asociadas** | **Todas** las obras donde el autor aparece en *cualquier* atribución (incl. propuestas rivales, colaboraciones y jornadas) | La lista de la ficha, **etiquetando** cada vínculo |

La ficha **muestra todas** las obras asociadas, pero **marca la naturaleza** de cada vínculo
(segura / propuesta, scope obra / jornada, individual / colaborada) para no dar por cierta una
autoría que no lo es. Desde el 12 de septiembre se publican, ya filtradas por alcance, dentro de
`autores/{id}/ficha/{alcance}.json`; la ficha de autor no necesita consultar ni descargar todas sus
obras al abrirse.

---

## 4. Comparativas del corpus

`corpus/comparativas/{alcance}.json` se calcula únicamente desde artefactos `obra_analisis`
coherentes de obras publicadas. Tiene dos universos: `publico`, solo con obras visibles, y
`completo`, que incluye también las no visibles. **Los dos documentos son privados**: `publico`
nombra el referente que usarán después las fichas, no un permiso de lectura. El contrato y el orden
laboratorio → selección editorial → ficha están en
[plan-comparativas-corpus.md](plan-comparativas-corpus.md).

### 4.1 Medidas generales y matriz de trabajo

La V2 conserva una fila compacta por obra con sus valores, además de `n`, media, cuartiles, mediana,
mínimo y máximo para las medidas escalares. Incluye diversidad efectiva, densidad de transiciones,
longitud media de secuencia, número de formas, jornadas y secuencias, proporción italiana,
proporción sin forma anotada y articulación entre cambios de cuadro y de secuencia. La proporción sin
forma se conserva únicamente como control de integridad de datos heredados: el editor exige una forma
para guardar una secuencia y el laboratorio no la ofrece como medida analítica. La fila permite que el
laboratorio ensaye filtros y gráficos nuevos; los agregados evitan recalcular la distribución en cada
vista.

### 4.2 Formas y transiciones

Para cada forma se guarda su prevalencia entre obras y tres distribuciones: peso en versos y número
de secuencias, ambas incluyendo ceros, y longitud media de sus secuencias solo entre obras donde
aparece. No se confunde así «forma ausente» con una secuencia de longitud cero.

Para cada par ordenado `de → a` se guardan las obras que lo contienen, el número total de obras
analizables y las apariciones totales. La distribución de apariciones por obra **incluye ceros**:
una obra que no usa el par pertenece al denominador y aporta 0. Así, la prevalencia responde «¿en
qué proporción de obras aparece?» y media, mediana, cuartiles y máximo permiten situar el recuento
de una obra concreta sin confundir frecuencia total con difusión por el corpus.

### 4.3 Fenómenos por secuencia

Para versos partidos, cambios de espacio, eventos sobrenaturales e intervenciones se calcula primero
en cada obra `Sí / (Sí + No)`. Una obra entra en la distribución de un fenómeno solo si tiene al
menos una respuesta; lo no respondido no se convierte en `No`. El artefacto conserva el número de
obras analizables y la media, mediana, cuartiles, mínimo y máximo de esas proporciones.

Esta proporción expresa **incidencia entre secuencias respondidas**, no extensión ni intensidad
interna. Los booleanos solo afirman que el fenómeno aparece en algún punto de la secuencia: no
registran cuántos casos contiene ni qué versos afecta. Por ello una secuencia positiva de cien versos
no pesa más que otra de quince, y tampoco se pondera por su longitud. En las intervenciones,
`exclusiva`, `compartida` y `sin_intervencion` son categorías de participación en la secuencia, no
cantidades de parlamento. Solo las caracterizaciones por rango de §4.4 permiten calcular extensión
real en versos.

### 4.4 Enunciación, cuadros y extremos de jornada

El productor V2 auditado contaba canto, prosa y evocación métrica por versos tras fusionar rangos
solapados o contiguos. **Corrección del 29 de octubre, desplegada en Supabase y en la web:** ese tratamiento de prosa no es válido. Sus extremos localizan la inserción
entre versos anterior y posterior; el editor no anota su longitud. Prosa se conserva como
presencia y localización, sin cantidad de versos ni porcentaje de extensión. El contrato V3
separa esos datos del cálculo de extensión de canto y evocación, según el
[inventario general](./inventario-medidas-analiticas.md#d06--enunciación-y-fenómenos).

El corpus conserva la presencia anotada de los fenómenos entre obras; las distribuciones de
extensión solo corresponden a los que realmente la registran. La articulación
dramática compara `cambios de cuadro con cambio de secuencia / cambios de cuadro con cobertura`;
el matiz «cambia la secuencia pero continúa la misma forma» se conserva como diagnóstico, no como
segundo agregado principal. Las formas de apertura, cierre y pareja apertura–cierre se cuentan por
jornada y por obra, a la espera de comprobar en el laboratorio si producen patrones interpretables.

Estas medidas son infraestructura, no interpretación: mientras el corpus visible esté formado por
obras de prueba sirven para validar cálculo y presentación, no para sostener conclusiones.

---

## 5. Laboratorio comparativo

La renovación iniciada el **2026-09-12** carga exclusivamente
`corpus/comparativas/{alcance}.json`; ya no consulta todas las obras ni usa `obras_resumen` como
matriz transversal. Los filtros de autoría y datación construyen una **muestra activa** en cliente y
todas las lecturas declaran su unidad, base de cálculo y cobertura.

### 5.1 Explorar y situar en una misma muestra

La vista **Explorar** ofrece tres familias y una obra de referencia opcional:

- **Medidas:** distribución por obra, mediana, rango central `q1–q3`, extremos, `n` y tabla ordenada;
  si se señala una obra, añade su valor, fracción, posición y puesto y la destaca en el gráfico.
- **Formas:** relación entre difusión —obras en las que aparece— y peso mediano en versos solo entre
  las obras que la usan; el total de secuencias se mantiene como recuento no normalizado. Con obra
  de referencia, la tabla indica su peso y número de secuencias sin añadir un total de versos.
- **Transiciones:** relación entre difusión y número medio de apariciones solo entre las obras que
  contienen el par ordenado, además del total de apariciones en la muestra. Con obra de referencia,
  la tabla distingue las transiciones presentes y su recuento de las ausentes.

Las medidas se tipan en [`src/lib/laboratorio/metricas.ts`](../src/lib/laboratorio/metricas.ts). Un
porcentaje puede representar versos, secuencias respondidas u otros casos cubiertos; por eso la ayuda de
cada medida identifica la unidad y la base de cálculo. Los fenómenos anotados como presencia por
secuencia nunca se convierten en intensidad ni extensión interna.

Los ejes porcentuales empiezan siempre en cero. Si el máximo observado es bajo, usan un techo redondo
de `0,5`, `1`, `2`, `5`, `10`, `20` o `50 %` en lugar de prolongarse automáticamente hasta `100 %`.
Ese zoom se declara junto al gráfico y muestra el máximo observado; nunca se aplica una escala
automática silenciosa basada exactamente en el máximo de la muestra.

La obra señalada forma parte del referente y la posición se recalcula al cambiar los filtros. El
orden no implica valoración y no se traduce automáticamente en «típica» o «rara». La selección es
estado compartido entre las tres familias, no una segunda implementación de sus gráficos. Con un
corpus de prueba, estas posiciones sirven para verificar el método y la interfaz, no para formular
conclusiones históricas.

### 5.2 Comparar dos grupos por una medida

La vista **Comparar grupos** enfrenta dos subconjuntos de la muestra activa sin duplicar el catálogo
ni la lógica de las medidas de **Explorar**. Cada grupo se delimita de forma independiente por autoría
y datación; dejar sus filtros vacíos equivale a usar toda la muestra activa. Los mismos filtros sirven
para comparar medidas, formas y transiciones.

Para la medida elegida se muestran todas las obras con dato, la mediana, el rango central `q1–q3`, el
tamaño de cada grupo y la cobertura (`obras con dato / obras del grupo`). La diferencia se calcula como
`mediana A − mediana B` y conserva la unidad original; en porcentajes se expresa en puntos porcentuales,
no como variación relativa.

El gráfico usa el eje horizontal para el valor y dos franjas categóricas para separar A y B: la altura
no ordena las obras ni codifica una segunda magnitud. Las obras con exactamente el mismo valor se agrupan
en un punto mayor y se enumeran en su detalle. Los dos grupos usan colores de igual jerarquía, distintos
del color de acento de la interfaz.

En **Formas** y **Transiciones** se compara la unión de los rasgos presentes en ambos grupos. La difusión
usa como denominador todas las obras del grupo y, por tanto, una ausencia aporta cero. El peso mediano de
una forma y la frecuencia mediana de una transición se calculan solo entre las obras que contienen el
rasgo; si ninguna lo contiene, no se inventa un cero. Los totales brutos no se comparan porque dependen
del tamaño del grupo. Las filas se ordenan por contraste y pueden desplegar las obras que sostienen cada
valor.

La comparación es descriptiva. No aplica pruebas de significación ni presupone que los grupos sean
independientes. Si una obra pertenece a ambos, la interfaz declara el solapamiento; si ambos filtros
producen la misma selección, advierte de que no se están comparando grupos distintos. La obra de
referencia opcional señala su punto o los rasgos en los que está presente.

### 5.3 Perfil comparativo futuro

Si la selección de obra llega a justificar una lectura simultánea de varias medidas, se construirá un
perfil comparativo como componente propio y vista secundaria. No será una suma de desviaciones ni un
índice global de rareza: deberá conservar unidades, denominadores y cobertura y presentar pequeñas
distribuciones comparables con la obra señalada. La ficha pública recibirá solo una selección
editorial de esas comparaciones, no el perfil investigador completo.

### 5.4 Siguientes espacios

La comparación A/B está activa para medidas escalares. Queda por decidir, a partir de su uso, si el
mismo patrón aporta una lectura clara para repertorios de formas y transiciones. **Afinidades** sigue
pendiente y no tendrá un score global opaco: separará al menos composición del repertorio y orden
secuencial, y explicará qué rasgos acercan o separan las obras.

El módulo [`src/lib/laboratorio/distancias.ts`](../src/lib/laboratorio/distancias.ts) conserva el
prototipo anterior de Jensen–Shannon y Levenshtein como antecedente técnico, pero ya no describe la
interfaz activa. Antes de reutilizarlo habrá que revisar la granularidad de los tramos y decidir si la
distancia entre formas requiere una matriz específica. No se precomputan todavía pares de obras,
UMAP ni distancias entre autores; para estos últimos sigue vigente la cautela de §2.7.
