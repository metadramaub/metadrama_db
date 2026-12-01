# El modelo métrico aplicado

Estado: vigente · contrastado contra la base el 10 de agosto de 2026

Este documento explica **qué parte de la [ontología del verso español](./ontologia-verso-espanol.md)
implementa METADRAMA, qué restringe por su corpus, cómo recoge el dato y cómo se organiza
técnicamente**. La ontología describe las posibilidades del verso; aquí empiezan las decisiones.

_El 10 de agosto de 2026 absorbió el antiguo «Arquitectura técnica del dominio métrico», que
repetía sus principios y su convención de mundo cerrado y solo tenía de propio las capas, los
consumidores y las garantías. Eran dos documentos del modelo aplicado._

![Diagrama del modelo aplicado](./implementacion-metrica.svg)

## Dónde está la verdad

**Ningún documento repite la especificación de columnas.** Cuando lo hizo quedó desfasado en dos
días, y la versión de entonces está en
[historico/especificacion-tablas-2026-07-28.md](./historico/especificacion-tablas-2026-07-28.md).

| Pregunta                                      | Dónde se responde                                            |
| --------------------------------------------- | ------------------------------------------------------------ |
| Qué tablas, columnas y restricciones existen  | La base: `npx supabase db dump --linked -f esquema.sql`      |
| Si los datos son coherentes con los criterios | `npm run audit:metrica`                                      |
| Qué le pide el editor V2 a cada forma          | `npm run audit:editor`                                       |
| Qué es cada fenómeno del verso                | [La ontología](./ontologia-verso-espanol.md)                 |
| En qué nivel se registra un hecho             | [Criterios de nivel](./criterios-de-nivel.md)                |
| Qué decidió el proyecto sobre una forma       | El catálogo mismo, en `/formas`                              |
| Por qué una forma es como es                  | [Cuestiones por forma](./cuestiones-para-el-ip.md) |
| Qué sigue pendiente                           | [PENDIENTES](../PENDIENTES.md) |

## Las decisiones que gobiernan el modelo

**Esta es la lista, y no hay otra.** Hasta el 10 de agosto de 2026 vivía repetida en tres sitios
—aquí, en el README del dominio y en CONTEXTO— con redacciones que ya no coincidían.

_Qué es el modelo_

1. Las formas métricas constituyen un **dominio propio**, separado del vocabulario genérico.
2. **Forma, arquitectura, esquema métrico, esquema de rima, variedad, sección, repetición, rasgo,
   elección, denominación, tradición y relación son conceptos distintos.** No existe el concepto
   de familia ni se reproduce la antigua jerarquía padre/hijo: agrupar formas para contar es una
   categoría del estudio y se declara en la proyección.
3. **El nivel de cada hecho se decide con la pregunta de la variación**: lo que puede cambiar
   dentro de una secuencia es esquema, variedad o rasgo; lo constante que no cambia el nombre es
   arquitectura; lo que obligaría a cortar la secuencia es otra forma.
4. **Las formas se distinguen de los tramos sin forma por su tipo de registro.** Una forma general
   —la copla de pie quebrado, el sexteto— no ha llegado a especializarse, pero es forma plena y no
   se equipara a `Versificación irregular` ni a `Verso aislado`.
5. **El metro es una entidad del dominio**, con sus sílabas y, si es compuesto, sus hemistiquios y
   su cesura. El arte mayor o menor se deriva, no se almacena.
6. **Las tradiciones son pertenencias muchos-a-muchos, sin herencia estructural.** La tabla lo
   admite, pero desde el 7 de septiembre de 2026 **el catálogo declara una sola por forma, la más
   relevante**: contar el paso posterior haría española a toda forma italiana. Solo los dos tramos
   sin forma no declaran ninguna.
7. **Los esquemas de rima separan su comportamiento computable de la notación legible.**
8. **Un componente ya formalizado se reutiliza; no se copia.** La relación entre las formas se
   declara en `forma_relaciones`; la sección señala con `arquitectura_referenciada_id` qué
   realización concreta reutiliza y hereda de ella lo que no declare por su cuenta.
9. **El ritmo acentual queda fuera del alcance del proyecto.**

_De dónde sale lo que el catálogo afirma_

10. **El criterio especializado del IP se conserva.** La bibliografía documenta contrastes y
    permite revisarlos, pero no lo sobrescribe silenciosamente.
11. **Las fuentes son publicaciones bibliográficas identificables**, no páginas web ni vídeos. Una
    URL puede localizar una publicación digital; no es por sí sola la autoridad.
12. **No se traducen las palabras de las fuentes a porcentajes inventados.** El matiz vive en la
    modalidad y en valores cerrados y ordenados, no en umbrales que nadie sostiene.

_Cómo se registra_

13. **La anotación sigue `norma + elecciones + diferencias`, en mundo cerrado.** Una secuencia
    guardada sin diferencias cumple la norma; no se piden certeza, revisión ni pendiente.
14. **El editor responde lo mínimo.** Los resultados únicos se derivan y solo se preguntan las
    alternativas con valor analítico.
15. **Las alternativas admitidas no son desviaciones**, y las desviaciones reutilizan metros,
    rimas, estructuras, repeticiones y rasgos ya normalizados: no hay vocabulario paralelo.
16. **Las caracterizaciones no métricas por rango** —cantado, prosa, laguna— se conservan en su
    dominio general.
    El formulario registra tipo y versos, sin observaciones. Las explicaciones se escriben en
    comentarios de la secuencia; la descripción de una desviación admite solo datos que sus
    selectores no recojan. La columna histórica se conserva para la migración por obra, con el
    [destino revisado de cada nota](../revision-notas-caracterizaciones.md). Los traslados a
    comentarios mantienen autoría y versos, conservan el origen y evitan duplicarlo en la ficha.

_Qué se guarda y qué se calcula_

17. **La base de datos es la fuente de verdad.** El catálogo del demarcador, las fichas públicas
    y las redes son proyecciones regenerables.
18. **El catálogo no guarda lo que puede calcular.** El formulario del editor no se escribe: sus
    respuestas y sus enunciados se derivan. Lo que no se pueda derivar no es una excepción que
    justifique escribirlo a mano: es una carencia del catálogo, y la solución es declararla.

## Para qué sirve modelar así

Es la pregunta que justifica el trabajo, y conviene tenerla escrita antes que ninguna tabla.

**Un nombre métrico es una abreviatura de un conjunto de características.** «Silva de
consonantes», «endecasílabo suelto», «copla manriqueña» no son cosas: son etiquetas que la
tradición puso a combinaciones que le parecieron estables. Un repertorio que guarde solo el
nombre puede contar cuántas silvas hay, y nada más.

Este catálogo guarda **el nombre y cada característica por separado**, como dato. Y de ahí salen
tres cosas que con solo el nombre no se pueden hacer:

**Se puede preguntar por rasgos que cruzan formas.** Cuántos pasajes riman más de la mitad de sus
versos, se llamen como se llamen; en cuáles los pareados organizan la serie; qué formas comparten
terminación esdrújula. La pregunta no la limita la clasificación previa.

**Se puede revisar la clasificación con el propio corpus.** Si las cuatro silvas que Morley y
Bruerton distinguen no se separan en los datos, el dato lo dirá, y esa arquitectura se retirará
con evidencia y no por intuición. Cuando la característica solo vive en el nombre, la
clasificación no se puede poner a prueba sin rehacerla entera.

**Se puede fechar y atribuir sobre magnitudes, no sobre etiquetas.** Navarro Tomás data la silva
dramática en 1588 diciendo que Lope empezó a rimar pasajes que antes iban sueltos. Esa afirmación
es una hipótesis sobre **una magnitud que sube en el tiempo** —cuánta rima hay—, y solo se puede
contrastar si esa magnitud está guardada aparte del nombre. Con «silva» y «endecasílabo suelto»
como cajas cerradas, la transición es invisible: cada pasaje cae en una o en otra y el proceso
desaparece.

_Esa es también la razón de que los dos ejes se separaran. Mientras «cuánta rima hay» y «cómo se
organiza» compartían escala, la frontera entre las dos formas estaba escrita en el eje
equivocado, y la pregunta de Navarro Tomás no se podía formular._

## Los dos ejes de la rima libre

Cuando la norma no fija qué versos riman, hacen falta dos medidas independientes:

| Rasgo                      | Qué mide                                             | Escala                                                         |
| -------------------------- | ---------------------------------------------------- | -------------------------------------------------------------- |
| `densidad_de_rima`         | Cuántos versos riman frente a los que quedan sueltos | ninguna · esporádica · mayoritaria · total                     |
| `organizacion_en_pareados` | Qué figura dibujan los que riman                     | ninguna · ocasionales · habituales · predominantes · regulares |

Son independientes: una silva libre rima casi todo **sin** formar pareados, y un endecasílabo
suelto con algún dístico intercalado forma pareados **sin apenas** rimar.

**La silva consonante de orden libre pregunta el grado de organización en pareados** desde el
14 de octubre de 2026: `predominantes` es habitual y `regulares`, admitido. El segundo significa
que toda la serie está formada por pareados, sin exigir la alternancia fija 7–11 de la silva
consonante regular. En ese caso la densidad debe ser `total`; lo comprueban el editor V2 y un
disparador diferido de `anotacion_elecciones`. Los valores compartidos describen el rasgo en
general; las ayudas que cambian la clasificación pertenecen a la arquitectura correspondiente.
Las anotaciones anteriores no reciben una respuesta automática: conservan sus datos y queda
pendiente la nueva pregunta obligatoria.

**La densidad se declara solo donde la norma deja el reparto abierto**, y se calcula en los demás
casos por dos caminos: desde las posiciones del propio esquema —el romance rima la mitad de sus
versos porque su ciclo `[----]…` lo fija— o desde las secciones que reutilizan otra forma —la
copla real son dos quintillas y hereda la suya—. Una guarda exige que toda arquitectura activa
diga su densidad o deje calcularla por alguno de los dos.

> **Pendiente, cuando se escriba esa derivación.** Contar los versos rimados no basta: `ABAB` y
> `ABCABC` riman todos sus versos y no tienen la misma textura, porque reparten esos versos entre
> distinto número de clases. La densidad y la **concentración de la rima** son dos cosas, y hoy
> solo está modelada la primera.

## De dónde sale la unidad que se dibuja

La rejilla necesita saber **cuántos versos tiene la unidad**, y ninguna tabla lo declara sola. Se
toma de la primera de estas cinco que responda:

1. **Las secciones raíz de extensión fija**, sumadas: es lo que dibuja la seguidilla compuesta.
2. **`unidad_versos_min` = `unidad_versos_max`**: el soneto son catorce y ahí acaba la pregunta.
3. **Las posiciones del esquema de rima de la unidad.** El romance no declara extensión —es una
   serie— y su `[-a]…` es lo único que dice que el ciclo son dos versos.
4. **Las posiciones del esquema métrico**, cuando es una secuencia.
5. **El ciclo métrico, aunque tenga una sola posición.** El endecasílabo suelto y la silva
   endecasilábica son series isosilábicas de rima abierta, y hasta el 19 de agosto de 2026 este
   paso no existía: sus fichas no decían en ninguna parte cuánto medían sus versos.

**La rima va antes que la métrica por una razón, no por comodidad.** La medida de una forma
isosilábica se declara como **ciclo de una posición** —«todos los versos son de once»—, y eso no
dice cuántos versos hay: el soneto declara `11-repetido` más catorce en su unidad, no catorce
onces. En **21 de las 32 arquitecturas** que declaran las dos cosas la métrica tiene una posición
y la rima tiene N. Donde la rima cicla, es la única que lleva el periodo.

**De ahí que el romance no declare una sección de dos versos, y no sea un olvido.** Las secciones
describen **el interior** de una unidad, y el ciclo del romance no tiene interior: sus dos versos
existen solo porque la rima vuelve. Nombrarlos «pareado» inventaría una parte que nada más
sostiene —su medida es uniforme— y repetiría lo que ya dicen el ciclo y su enlace. Es distinto
allí donde el periodo es **también métrico**: el pareado de la silva de consonantes alterna siete
y once, de modo que la parte existe aunque se quite la rima.

**Repetir una medida no es tener un ciclo.** Una serie isosilábica dibuja su celda con ⟳ porque
todos sus versos miden igual, y eso es isometría: el perfil no la lee como serie cíclica, que es
la que arrastra rima de una vuelta a la siguiente.

## La rima que vuelve se declara; la que se renueva, se deriva

**`esquema_rima_enlaces` declara la conservación, y su ausencia significa renovación.** El
romance enlaza el segundo verso de cada ciclo con el de la vuelta siguiente, y por eso la ficha
imprime «El verso 2 conserva su rima en cada repetición». Cuando un ciclo **no** declara ningún
enlace, sus clases valen solo dentro de la vuelta y se renuevan en la siguiente.

Eso era hasta el 19 de agosto de 2026 un silencio, y un silencio no se distingue de un dato que
falta: la silva de consonantes lo decía con una nota escrita a mano y las demás no lo decían de
ninguna manera. Ahora la rejilla lo deriva e imprime «La rima se renueva en cada repetición».

**La derivación exige que el ciclo rime**, y la condición no sobra: la disposición `suelta` de la
endecha real es un ciclo `[----]…` con las cuatro posiciones sueltas, y hablar allí de renovar la
rima no significaría nada. Son los dos únicos ciclos sin enlaces del catálogo y solo uno rima.

Alcanza también a las unidades que se repiten sin ser cíclicas: la estancia de la canción vuelve
con la misma **distribución** de rimas, no con las mismas rimas, y decirlo despeja una lectura
equivocada de `abCabC:cdeeDfF` que la figura invita a hacer.

## Modalidad: frecuencia reconocida, no prescripción

Lo dice **`modalidad`**, con la misma escala en las cinco tablas que la usan, y reporta lo que
sostiene la bibliografía declarada, no lo que muestre el corpus:

| Valor         | Qué dice                                                        |
| ------------- | --------------------------------------------------------------- |
| `definitoria` | Se da **siempre**: sin esto, la arquitectura no sería la que es |
| `habitual`    | Las fuentes la dan como la corriente                            |
| `admitida`    | Se da lo bastante como para que la crítica ya no la extrañe     |
| `excepcional` | Las fuentes la documentan advirtiendo que es rara               |

**Es una sola escala, y mide frecuencia.** La teoría métrica reconoce como normativo lo que el uso
ha asentado; no impone desde fuera lo que un poema deba hacer. Lo excepcional puede llegar a ser
admitido o habitual si su empleo se extiende, y toda realización reconocida fue nueva en algún
momento de su historia. Por eso `definitoria` no es otro eje sino **el tope del mismo**: lo que se
da en el cien por cien de los casos deja de poder describirse como frecuente y pasa a caracterizar
la arquitectura. Necesidad es el límite de frecuencia.

De ahí sale una propiedad que una guarda sostiene: **ninguna pregunta ofrece una realización
definitoria junto a otra modalidad**. Una definitoria no es una alternativa entre las que elegir,
sino el rasgo común que las alternativas cumplen; cuando convive con hermanas graduadas, lo que
hay no es una lista de opciones homogéneas sino **una definición y sus realizaciones**.

Una arquitectura puede quedarse sin ningún esquema de rima definitorio, y no es un hueco: hay
formas a las que define el metro y no la rima.

**Que la arquitectura no fije algo no se declara con un valor: se declara no declarándolo**, y se
comprueba. Un esquema de rima es abierto cuando no tiene ni una posición, y entonces sus límites
son sus restricciones. Y la herencia tampoco depende de que un campo sea nulo: una sección que
reutiliza otra arquitectura lo dice con `arquitectura_referenciada_id` y hereda de ella lo que no
declare por su cuenta.

_`arquitecturas_forma` no admite `definitoria`, y es coherente: una realización no define su
forma. Y `arquitectura_rasgos` usa solo `definitoria` y `admitida`, que es lo único que tiene
sentido ahí —un rasgo caracteriza la arquitectura o solo se admite en ella—._

## Grado de determinación: qué permanece estable en la arquitectura

La ficha pública presenta un eje distinto de `modalidad`: **cuánto queda determinado por la
arquitectura y cuánto concreta cada poema**. No se guarda en una columna ni se redacta forma por
forma. Se deriva en `src/lib/metrica/determinacion.ts` desde rangos, posiciones, restricciones,
grupos de elección, alcance y declaraciones de patrón inicial; el componente solo presenta el
resultado.

| Grado | Qué significa |
|---|---|
| **Fijo** | La arquitectura determina un valor o patrón único |
| **Acotado** | Determina límites o posiciones, pero no un único resultado |
| **Variable** | El poema concreta una posibilidad de un repertorio reconocido |
| **Opcional** | El elemento puede aparecer o no |
| **Permitido** | La teoría lo reconoce en esa arquitectura, sin que la caracterice siempre |
| **Abierto** | No hay repertorio cerrado; pueden existir restricciones |
| **No fijado** | Hay una realización documentada, pero su modalidad no permite presentarla como fija |
| **Fijado por la primera unidad** | La primera unidad establece un patrón que las siguientes repiten |

La derivación sigue estas reglas generales, que son más estables que el inventario actual de
formas:

- un rango exacto es `Fijo`; un intervalo es `Acotado`; la ausencia de cierre es `Abierto`;
- una posición con alternativas es `Acotado`, mientras que un repertorio elegible es `Variable`;
- `selecciones_min = 0` hace opcional la pregunta; varias opciones obligatorias la hacen variable;
- `define_norma` y `primera_realizacion_define_patron` producen `Fijado por la primera unidad`;
- un rasgo sin pregunta es `Fijo` si es `definitoria` y `Permitido` si es `admitida`;
- un esquema abierto es `Acotado` cuando declara restricciones y `Abierto` cuando no las declara;
- una única realización no definitoria es `No fijado`, no `Fijo`.

El grado puede llevar un modificador de alcance —`verso a verso`, `en cada ciclo`, `en posiciones
concretas`—, pero el alcance no cambia su significado. La modalidad sigue mostrándose junto a cada
realización: que una disposición sea `habitual` no implica que la arquitectura la fije, y que una
dimensión sea `Variable` no vuelve equivalentes sus alternativas.

La proyección pública conserva para ello los grupos de elección estructurados y clasifica los
rasgos por sus **opciones reales**. El número de filas de `arquitectura_rasgos` no sirve para inferir
cardinalidad: una sola declaración genérica puede ofrecer muchos valores obligatorios.

La lectura sigue asimismo un orden derivado y estable: la arquitectura principal aparece primero;
las demás siguen la escala de modalidad y, en caso de empate, el nombre. Las disposiciones de rima
conservan el orden estructural de sus partes y dentro de cada parte siguen modalidad y nombre. No
se depende de la posición en que las filas lleguen desde la base ni de listas de formas.

## De qué se responde una pregunta

Lo dice **`alcance`**, y son tres niveles:

| Valor         | Se responde                                                     |
| ------------- | --------------------------------------------------------------- |
| `secuencia`   | Una sola vez para todo el pasaje                                |
| `unidad`      | Una vez por unidad                                              |
| `realizacion` | Una vez por cada aparición de su sección, y exige declarar cuál |

El tercero no se deduce de la estructura, **se declara**, porque dos preguntas atadas a la misma
clase de sección repetida pueden querer cosas distintas: la medida de la estancia de la canción es
la misma en todas las estancias y se responde una vez, mientras que la vuelta del estribillo puede
darse entera tras una copla y en parte tras la siguiente. Lo que decide no es la estructura sino la
declaración del grupo de elección.

La respuesta por realización cuelga de `anotacion_elecciones.realizacion_id`, que ya
existía. _El editor V2 todavía no pregunta así y las trata como de unidad; el criterio está en un
solo sitio, `src/lib/metrica/alcance.ts`._

## Dos secciones pueden ser la misma cosa

`tipo_seccion` dice de qué clase es una parte, y es lo que permite que **una misma cosa aparezca
en sitios distintos**: la cabeza y la repetición del estribillo son el mismo estribillo, y las dos
quintillas de la copla real son quintillas las dos. El `slug` y el `nombre` distinguen qué
aparición es; el tipo dice que el contenido es uno.

De ahí sale una regla de escritura: **la clase nunca lleva un ordinal**. No hay `primera_quintilla`
ni `segunda_quintilla`, porque eso sería declarar que son dos cosas distintas; hay dos secciones
`quintilla` que se llaman «Primera quintilla» y «Segunda quintilla».

## De qué parte habla cada cosa

Un esquema métrico o de rima puede describir la unidad entera o solo una de sus partes, y lo dice
**señalando la sección**: `seccion_id`. Nulo significa que habla de la unidad. No hay un valor
aparte que lo declare, porque decir «hablo de una parte» sin decir de cuál no sirve a nadie —ni a
la ficha, que tendría que adivinarla, ni al editor, ni al registro de una secuencia observada—.

Las repeticiones no lo necesitan: su `tipo` ya dice de qué hablan, porque un estribillo y una
sección son secciones, y una palabra final es una palabra.

## Un esquema abierto junto a otros concretos

Una arquitectura puede declarar un esquema abierto **y además** esquemas concretos, y eso significa
tres cosas distintas. Cuál de las tres **se reconoce por el dato**, sin una columna que lo nombre:

| Relación                   | Cómo se reconoce                                      | Qué implica                                                |
| -------------------------- | ----------------------------------------------------- | ---------------------------------------------------------- |
| **Norma y realizaciones**  | El abierto lleva restricciones y no excluye a nadie   | Los concretos tienen que cumplir el criterio               |
| **Alternativa residual**   | El abierto excluye a su hermano con `excluye_esquema` | El abierto es lo que queda fuera del concreto, no su norma |
| **Partes complementarias** | Ocupan secciones distintas                            | No compiten: completan la estrofa entre los dos            |

Solo la primera obliga, y esa obligación se comprueba: es el defecto `D13` de
`npm run audit:metrica`. La restricción se declara siempre sobre el esquema, nunca sobre la
arquitectura, porque hay restricciones que solo son ciertas de un esquema —la que excluye a un
hermano, o la que habla del cuerpo de la estrofa y no de su pareado final—.

## Las tres capas

| Capa                       | Qué guarda                                                        | Dónde                                                                                                  |
| -------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| **Catálogo formal**        | Qué formas, arquitecturas, esquemas y rasgos reconoce el proyecto | 25 tablas, modificadas mediante migraciones revisables                                                 |
| **Anotación editorial**    | Qué se identificó u observó en una secuencia concreta             | Solo en las tablas de prueba `*_editor_metrico`; las secuencias reales siguen en el vocabulario legado |
| **Proyecciones derivadas** | Qué se publica, filtra, agrega o compila                          | Vistas y artefactos regenerables                                                                       |

La base normalizada es la fuente de verdad. El catálogo del demarcador, las fichas públicas y
las redes son proyecciones: se regeneran, no se corrigen a mano.

## 1 · Qué problema resolvió aquí

El vocabulario anterior era una jerarquía de padres e hijos. Bajo un mismo árbol convivían
cosas de naturaleza distinta: formas métricas, variantes de una forma, esquemas de rima,
nombres históricos, tradiciones nacionales y propiedades que pueden aparecer en muchas formas
a la vez. `romance` era padre de `romance_e-a`; `redondilla` lo era de `redondilla_cruzada` y
de `redondilla_hexasilaba`. Pero `e-a` es un timbre observado, `cruzada` es una disposición de
rima y `hexasílaba` es una medida: tres familias distintas colgando del mismo tipo de arista.

Eso tenía tres consecuencias prácticas. Reorganizar el vocabulario cambiaba cálculos y
comportamiento editorial aunque solo se pretendiera ordenar nombres. El editor tenía que
elegir entre decenas de hijos que no eran alternativas comparables. Y cualquier recuento
—cuántas formas usa un autor, cuánto se parecen dos obras— mezclaba familias y producía cifras
que no significaban lo mismo en cada forma.

## 2 · Qué se implementa y qué no

| Plano de la ontología                                                | Estado                                                                             |
| -------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| Medida del verso y arte                                              | Implementado. El arte se deriva                                                    |
| Ley del acento final                                                 | **No implementado.** No se almacena el texto, así que no hay cómputo que verificar |
| Sinalefa, diéresis, sinéresis, hiato                                 | **No implementado.** Exigen el texto                                               |
| Verso compuesto, cesura y hemistiquios                               | Implementado en el metro                                                           |
| Ritmo: acentos, ictus, cláusulas, perfiles                           | **No implementado.** La escansión queda fuera del análisis                         |
| Rima: tipo, clase, esquema, posiciones, enlaces                      | Implementado                                                                       |
| Timbre de la rima                                                    | Implementado como propiedad observada, con valores catalogados                     |
| Unidad, secciones, repetición interna                                | Implementado                                                                       |
| Repetición léxica                                                    | Implementado                                                                       |
| Encabalgamiento y pausas                                             | **No implementado.** Exige el texto y no entra en el análisis                      |
| Forma, general y específica                                          | Implementado                                                                       |
| Realización estructural, variedad, denominación, tradición, relación | Implementado                                                                       |
| Variación admitida                                                   | Implementado como elección                                                         |
| Norma declarada por el pasaje                                        | Implementado                                                                       |
| Desviación                                                           | Implementado en el editor de pruebas; no sobre las secuencias reales               |
| Licencia métrica                                                     | **No implementado.** Exige el texto                                                |
| Procedencia y certeza de la anotación                                | **No implementado**, por decisión: rige mundo cerrado                              |
| Verso libre y fluctuante como formas                                 | **No implementados como formas.** Se tratan como tramos sin forma                  |

La mayoría de las ausencias tienen una sola causa: **el proyecto no almacena el texto de las
obras**. Sin texto no hay sílabas que contar, ni acentos que situar, ni sintaxis que
atraviese una pausa. Es la frontera que decide qué mitad de la ontología es implementable
aquí.

## 3 · Lo que el proyecto restringe

Nada de lo que sigue es un hecho de la métrica española. Son decisiones de alcance, tomadas
con el IP para el teatro del Siglo de Oro.

| Decisión                         | Qué se decidió                                                                                                                                                                                                     |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Alcance del catálogo             | Prioriza lo que necesita el teatro del Siglo de Oro, pero el modelo y el catálogo aspiran a admitir formas documentadas fuera del corpus sin presentarse todavía como repertorio exhaustivo de la métrica española |
| Repertorios cerrados             | Cuando una forma tiene un repertorio finito de esquemas o de medidas, ese cierre es decisión del corpus y está anotado en la ficha                                                                                 |
| Delimitación de formas generales | El sexteto se delimita como seis versos de arte mayor consonantes, más estricto que la definición bibliográfica                                                                                                    |
| Certeza editorial                | No se pregunta. Rige mundo cerrado                                                                                                                                                                                 |
| Ritmo                            | Fuera de alcance                                                                                                                                                                                                   |
| Agrupamientos de formas          | No se modelan. Contar por «décimas» es una categoría del estudio; se declarará en la capa de proyección                                                                                                            |
| Variantes ajenas al corpus       | Pueden incorporarse cuando la bibliografía autorizada las documenta y ayudan a mantener un modelo general; su ausencia del corpus se conserva como dato de alcance                                                 |
| Verso libre y fluctuante         | Se tratan como tramos sin forma, no como formas. Si el corpus documentara alguno, sería una forma con su norma                                                                                                     |

Las dudas todavía abiertas están en
[cuestiones para el IP](./cuestiones-para-el-ip.md).

## 4 · Cómo se recoge el dato

Aquí vive la maquinaria que la ontología no tiene: el editor, las preguntas y las respuestas.

### La secuencia

La **secuencia** es el pasaje que el editor delimita por sus versos inicial y final. Dentro
de una secuencia hay una sola forma y una sola realización estructural, que en la base se
llama **arquitectura**. Cuántas unidades contiene no se declara: se deriva del rango y de la
extensión que la arquitectura declara para su unidad.

> **Definición operativa de unidad.** La unidad es la realización que no cuelga de ninguna
> otra y no realiza ninguna sección. Todo lo demás cuelga de ella.

**Una sola arquitectura por secuencia, con una excepción declarada.** Desde el 26 de agosto de 2026
una arquitectura puede marcarse `intercalable` en `arquitecturas_forma`, y entonces una unidad
suelta puede adoptarla mediante `anotacion_realizaciones.arquitectura_id`. Es la **décima
aumentada entre décimas normales** que documentan Morley y Bruerton: no es una desviación, porque la
norma admite la estrofa larga, y registrarla como tal sería anotarla como el error que no es.

Es deliberadamente estrecho. `validar_arquitectura_de_realizacion()` exige tres cosas: que la
arquitectura declarada sea **de la misma forma** que la secuencia, que esté marcada `intercalable`,
y que se declare **solo en la realización de la unidad**, nunca en una sección. Hoy la lleva una
sola arquitectura del catálogo. *Que lo intercalado pueda ser de otra forma —un pareado cerrando una
tirada alirada— queda para cuando alguien lo necesite.*

Lo que esa declaración cambia aguas abajo:

- **Las partes de esa unidad** son las secciones de la arquitectura que declara, no las de la
  secuencia. La espinela son 4 + 2 + 4; la aumentada, 4 + 8.
- **Las dos guardas de estructura** preguntan por la unidad y no por la secuencia. La de cada fila
  sube por la cadena de realizaciones hasta encontrar la unidad; la del conjunto recorre unidad por
  unidad y le pide las secciones de la suya.
- **La regla de longitud calla.** Una tirada de décimas con una aumentada mide `10n + 2`, y exigirle
  múltiplos de diez sería avisar de lo que la norma admite. Quien comprueba el pasaje pasa a ser la
  **cobertura del rango**, como en cualquier forma con secciones.

### El procedimiento de nivel

La ontología dice que una forma fija unas cosas y admite variación en otras. Este es el
procedimiento que traduce eso a las tablas.

> **1 · ¿Admite la norma que esto varíe de una unidad a otra dentro de la misma secuencia?**
>
> - Sí → **esquema**, **variedad** o **rasgo**.
> - No, pero si cambiara seguirías llamándolo igual → **arquitectura**.
> - No, y si cambiara tendrías que abrir otra secuencia → otra **forma**.
>
> **2 · ¿Lo fija la norma o lo declara el pasaje?**
> Catálogo o respuesta del editor.
>
> **3 · Si vive en el catálogo, ¿es constante en la secuencia o posicional dentro de la
> unidad?**
> Constante → **arquitectura**. Posicional → **esquema**.

De aquí sale el **alcance** de cada pregunta: lo que puede variar se pregunta por unidad; lo
que es constante ya lo dice la arquitectura y no se pregunta. El alcance de secuencia queda
reservado a los rasgos, que describen el pasaje sin cambiar su estructura.

| Hecho                                        | Ejemplo                             | Dónde vive                                |
| -------------------------------------------- | ----------------------------------- | ----------------------------------------- |
| Medida de una forma isosilábica              | la redondilla octosilábica          | arquitectura                              |
| Extensión de la unidad                       | la redondilla doble, de ocho versos | arquitectura                              |
| Sucesión de medidas que la norma fija        | la lira, `7-11-7-7-11`              | esquema métrico `secuencia`               |
| Medida única repetida                        | el soneto, `11-repetido`            | esquema métrico `ciclo`                   |
| Conjunto de medidas que la norma admite      | la silva, 7 y 11 sin orden          | esquema métrico `conjunto`                |
| Esquema de rima que la norma fija            | la espinela, `abbaaccddc`           | esquema de rima                           |
| Esquema de rima entre los admitidos          | `abba` o `abab` en la redondilla    | respuesta por unidad                      |
| Esquema que inventa el pasaje                | la estancia de una canción          | respuesta por unidad, con norma declarada |
| Posición de un quebrado que la norma no fija | la copla castellana                | respuesta por unidad                      |
| Medida de una sección que puede variar       | la cabeza del villancico            | respuesta por unidad, por sección         |
| Grado de organización en pareados            | endecasílabo suelto, silva, pareado | rasgo con valores ordenados               |

**La medida es arquitectura cuando la forma es isosilábica, y solo entonces.** El romance, la
redondilla, la sextilla, el sexteto y el terceto encadenado tienen una arquitectura por
medida. Solo se pregunta cuando lo que varía es una **posición** dentro de la unidad —dónde
cae un quebrado y cuánto mide— o la medida de una **sección**.

El pareado es la excepción: su norma dice que dos versos riman y nada más, así que no tiene
repertorio de medidas y la declara el pasaje.

**El tipo del esquema métrico dice si es un ciclo o una secuencia, no cuántos versos abarca.**
Un esquema isosilábico se declara con una sola posición repetida —`11-repetido`— y cuántas
veces se repite lo dice la extensión de la unidad. `secuencia` queda para los esquemas en que
las medidas cambian, como la lira. Los ciclos heterométricos que sí se repiten —`8-8-4` de la
sextilla de pie quebrado, `7-5` de la seguidilla— se declaran desarrollados, porque conviven con
esquemas hermanos que no son cíclicos.

En la sextilla de pie quebrado y en la quintilla, las alternativas de posición se declaran
como esquemas métricos completos. El editor permite elegir una disposición y medir sus
quebrados; conserva las posiciones y medidas en las elecciones existentes, sin guardar un
identificador redundante de disposición. La rima se elige de manera independiente. Mientras
se mide, `q` señala cada quebrado pendiente y el resto mantiene la medida de base. La pauta
pendiente vive en el estado de edición y debe completarse antes de guardar.

La migración `20261126130000` declara las posiciones de la copla real de base octosilábica para
admitir el hexasílabo únicamente en el décimo verso, como en las cinco coplas de la glosa de
*El caballero de Olmedo*, vv. 1113–1162. Conserva el tetrasílabo y el pentasílabo en las diez
posiciones y el requisito de que quede al menos un octosílabo pleno. El editor deriva del esquema
la medida disponible en cada posición.

### La elección

Una **elección** es lo que el catálogo pregunta cuando la respuesta no se puede derivar y la
diferencia tiene valor analítico. Es una decisión de recogida de datos, no una entidad de la
métrica: si otro proyecto infiriera lo mismo con un algoritmo, el modelo del objeto sería
idéntico y no habría ninguna pregunta.

> **Toda opción apunta por clave foránea a una entidad ya normalizada** —un metro, un
> esquema, una sección, una repetición, una variedad, un valor de rasgo—. Nunca a texto
> libre.

Una elección **nunca es una desviación**: `abba` y `abab` son dos respuestas ordinarias a la
misma pregunta.

La migración `20261126140000` declara por separado la rima de las dos secciones de la
seguidilla compuesta. La cuarteta conserva la medida de la simple y ofrece su propio repertorio
de rima, con `-a-a` asonante y `abab` consonante. El bordón conserva la asonancia entre sus
extremos. Cada esquema lleva su régimen y empieza a nombrar sus clases de rima dentro de su
propia sección. La elección de la cuarteta se responde por unidad y señala la sección mediante
`seccion_tratada_id`. La migración `20261126150000` usa esa misma referencia para las vocales:
las del bordón se piden siempre y las de la cuarteta se piden cuando su propia rima es asonante.
La condición se comprueba en la misma unidad, también cuando la respuesta de rima se escribe.

La décima antigua declara dos arquitecturas de diez versos, `4 + 6` y `6 + 4`. Cada una
delimita los dos bloques y ofrece una sola elección consonante por estrofa. La misma letra
en ambos bloques representa la misma rima. El editor ofrece esquemas documentados y permite
escribir otra disposición. La medida de base es el octosílabo y el pie quebrado se registra
por posición, con el mismo control de elección que en la copla real. La coincidencia de un
bloque con la redondilla o la sextilla depende de su rima y sus medidas. Por eso la
arquitectura declara la extensión y el orden de los bloques. La ficha agrupa los dos
órdenes bajo «Décima antigua» y enlaza la Redondilla al describir el bloque de cuatro.

Los ejemplos de `4 + 6` incluyen los vv. 1–10 y 89–98 de la [edición de *Visitação* del Centro de
Estudos de Teatro](https://ceteatro.pt/wp-content/uploads/2018/01/visitacao-d8c.pdf) y los
ejemplos de Navarro Tomás, *Métrica española*, §§ 66 y 68. Para `6 + 4`, véanse también el
cierre de *Los siete gozos de amor* de Rodríguez del Padrón en Baehr, *Manual de versificación
española*, «La estrofa de diez versos», y «Cabsa fue vuestra mudanca» de Fernando de la Torre en Paraíso, *La métrica
española en su contexto románico*, § 12.3.

**Y un esquema que el catálogo no recoge tampoco lo es.** La desviación es para un fallo evidente
—un verso que no rima donde la forma exige que rime, una unidad a la que le faltan versos—, no para
una disposición que sencillamente es otra. Por eso la salida abierta se ofrece en todas las
preguntas de rima y no solo donde el repertorio esté abierto: lo escrito es la misma notación en
los dos casos, y **si se aparta de la norma se sabe comparándolo con el repertorio**, que ya está en
el catálogo. Para corregir la rima en versos concretos respecto al patrón aplicado, la desviación de
rima admite `anotacion_desviaciones.notacion_rima_observada`. Guarda una letra o un guion por verso
del rango, con las clases de la secuencia o unidad. El editor y la ficha superponen esas posiciones
sobre el esquema que se conoce. Los análisis de rima observada usan esa misma lectura y cuentan
pares consecutivos que incluyen algún verso anotado y cierres observados que riman o quedan sueltos.
Si una corrección cae dentro de una forma integrada, se aplica sobre su esquema local. Una letra
del tramo se compara con las de ese tramo. La compatibilidad con las clases de la tirada
requiere una indicación aparte.

La ficha y el análisis compacto incluyen, con el rango de cada desviación, el valor de catálogo
elegido para el metro, la rima, la sección, la repetición o el rasgo. La medida observada lleva el
número de sílabas. El análisis compacto también recibe los patrones de base cuando la ficha los
proyecta. Así conserva los datos para calcular sobre los versos observados.

En `estructura / extension_excepcional`, `anotacion_desviaciones.posiciones_del_patron` puede
guardar una posición de la unidad normativa por cada verso del fragmento. La base exige una
arquitectura de extensión fija, posiciones dentro de la unidad y en orden creciente. Un valor
nulo deja por determinar la correspondencia. El editor y el detalle de la ficha muestran la
medida y la rima que fija el patrón en las posiciones elegidas. Si la rima queda abierta, el
fragmento puede guardar un esquema en `notacion_rima_del_tramo`, con un signo por verso
conservado. La ficha recibe ese campo como parte del tramo. `rima_del_tramo_heredada` distingue
la notación calculada a partir de las unidades completas, que se vuelve a deducir al editar.
Una desviación de rima escrita
prevalece al resolver la rima por verso. Los agregados de rima observada siguen usando las
desviaciones de rima explícitas. [Criterio para reconocer las posiciones](./contratos-del-registrador.md).

### La norma declarada por el pasaje

Para las formas cuyo esquema lo fija su primera realización, el editor no elige entre
alternativas catalogadas: **declara la norma de ese pasaje**, con una respuesta abierta
validada contra la extensión de la unidad. No se crea una entidad nueva por cada esquema
observado.

Se marca con el booleano `define_norma`, y no con un alcance nuevo, porque lo que distingue
esa respuesta de una elección ordinaria es **cuántas veces puede responderse distinto**, no
dónde se guarda. Cuando además `estructuras_secciones.primera_realizacion_define_patron` es
verdadero, la primera realización es el único control editable: declara también la extensión y
las demás heredan el patrón.

El almacenamiento conserva una respuesta por realización para que la norma sea comprobable y
las proyecciones no dependan de una herencia implícita. Una realización que se aparte no se
edita como otra respuesta normativa: se registra como desviación localizada.

### Mundo cerrado

Una secuencia guardada sin desviaciones se considera conforme con su norma y con las
respuestas registradas. La ausencia no significa pendiente, desconocido ni sin revisar; por
eso no se pide certeza y los resultados únicos se derivan en lugar de preguntarse.

La ausencia de una respuesta **obligatoria**, en cambio, impide guardar: eso no se interpreta
como conformidad.

La comprobación de longitud del editor y de la API descuenta las posiciones declaradas en
`anotacion_desviaciones` como `dimension = estructura` y `relacion_norma = sobra`, sin cambiar
los extremos de la secuencia. Se cuenta la unión de los rangos válidos, no la suma de filas.
Las realizaciones se reparten sobre las posiciones de la norma y recuperan la numeración real;
la cobertura incluye las adiciones entre unidades sin crear unidades ficticias. Una laguna
(`falta`) conserva su posición dentro del rango y no se vuelve a sumar ni a descontar. Son
reglas del comprobador de la aplicación, sin cambio de esquema SQL. Ejemplos y límites en los
[contratos del registrador](./contratos-del-registrador.md).

El editor registra una extensión atestiguada excepcional en `anotacion_desviaciones`,
con dimensión `estructura`, relación `extension_excepcional` y los extremos inclusivos
del tramo. La forma y la arquitectura pertenecen a la secuencia. La marca cuenta todos los
versos en el rango editorial. Al confirmar el guardado, el editor añade la marca para toda la
secuencia. Desde Desviaciones se puede localizar un tramo dentro de la secuencia y precisar
la sección observada del catálogo.

### Cómo se registra una secuencia

```text
forma
+ arquitectura
+ elecciones entre alternativas admitidas
+ realizaciones de las secciones, cuando la unidad tenga partes
+ desviaciones localizadas
```

Y si no hay forma reconocible:

```text
tramo sin forma + rango + observación directa
```

Un **tramo sin forma** declara que el análisis no reconoce una norma en ese pasaje. Es una
categoría operativa: `versificación irregular` para dos o más versos, `verso aislado` para
uno solo. No compite como candidato ni entra en los recuentos de diversidad de formas.

**Tiene arquitecturas, y ninguna declara norma.** Son el sitio del que cuelgan sus preguntas
—la medida de cada verso y, solo en la irregular, la rima observada; las dos escritas de una vez, y
la rima no se pregunta de un verso solo porque un verso solo no rima con nada— y, en la versificación
irregular, la manera de conservar el arte que el vocabulario legado ya distinguía: menor, mayor y
mixta, cada una reclamando su término. Que no declaren norma se comprueba: `arquitectura_declara_norma`
lista todo lo que una arquitectura puede afirmar, dos disparadores lo exigen en la propia fila y otros
seis impiden que nada normativo cuelgue de ella. **No se publican**: ni el catálogo, ni la ficha, ni
el demarcador las enseñan.

## 5 · Cinco arquetipos del catálogo

### Estrofa repetible · redondilla

```mermaid
flowchart TD
    F["FORMA · Redondilla<br/>unidad: la estrofa"]
    F --> A1["ARQUITECTURA · octosilábica<br/>unidad de 4 versos"]
    F --> A2["ARQUITECTURA · heptasilábica"]
    F --> A3["ARQUITECTURA · hexasilábica"]
    F --> A4["ARQUITECTURA · doble enlazada<br/>unidad de 8, dos bloques"]
    A1 --> R["ESQUEMAS DE RIMA<br/>abba · abab"]
    R -.-> D["DENOMINACIÓN posterior<br/>Cuarteta → abab"]
    R --> E["ELECCIÓN por unidad<br/>¿abrazada o cruzada?"]
    A4 --> RD["ESQUEMA FIJO<br/>abba:acca"]
```

La medida es constante en la tirada, así que es arquitectura. Ninguna declara una sección: la
unidad es la estrofa y cuántas hay se deriva del rango.

### Serie no estrófica · romance

```mermaid
flowchart TD
    F["FORMA · Romance<br/>unidad: la serie"]
    F --> A1["ARQUITECTURA · octosilábica"]
    F --> A2["ARQUITECTURA · hexasilábica"]
    F --> A3["ARQUITECTURA · heptasilábica"]
    F --> A4["ARQUITECTURA · endecasilábica"]
    A1 --> R["ESQUEMA DE RIMA<br/>ciclo repetible: impar suelto + par en clase a"]
    A1 --> RA["RASGO · vocales de la asonancia<br/>por secuencia"]
```

La secuencia contiene una sola unidad, de extensión libre. El timbre de la asonancia se
registra como rasgo observado: no crea subformas.

### Composición cerrada · soneto

```mermaid
flowchart TD
    F["FORMA · Soneto<br/>unidad: el poema, 14 versos"] --> A["ARQUITECTURA · endecasílabo consonante"]
    A --> S1["SECCIÓN · cuarteto ×2<br/>reutiliza la arquitectura del cuarteto"]
    A --> S2["SECCIÓN · terceto ×2<br/>reutiliza la arquitectura del terceto"]
    S1 --> R1["ESQUEMA · ABBA"]
    A --> R2["ESQUEMAS de los tercetos<br/>dos bloques de tres<br/>CDC·DCD · CDE·CDE · CDE·DCE · CDC·EDE"]
    R2 --> E["ELECCIÓN por unidad<br/>¿qué esquema de tercetos?"]
```

Las repeticiones `×2` son internas a la unidad. Que un pasaje contenga tres sonetos seguidos
se deriva del rango, y cada uno conserva su elección de tercetos.

El esquema de los tercetos cuelga de la arquitectura y no de la sección, y es el único caso de
los arquetipos en que eso ocurre: describe cómo se entrelazan las rimas de un terceto con las
del otro, así que habla de las dos realizaciones a la vez. **Sus posiciones van en dos bloques
de tres**, no en una tirada de seis: el soneto no tiene un pasaje de seis versos seguidos, y
declararlo así hacía saltar como anomalía el blanco que separa los tercetos. Que una pregunta
abarque las dos realizaciones de una sección no obliga a fundirlas.

#### La regla de reutilización

Sale de este caso y vale para todo el catálogo.

> **Una sección que remite a otra arquitectura hereda de ella lo que la hace esa forma** —su
> medida, su extensión, su identidad—. Lo que la arquitectura contenedora declara para esa
> sección gana sobre lo heredado; lo heredado es el valor por defecto.

Los tercetos del soneto _son_ tercetos: de ahí sale que midan once sílabas y tengan tres versos.
Lo que no heredan es la rima, porque riman entre sí y la forma Terceto pregunta otra cosa —qué
verso queda suelto—. Para eso no hace falta ninguna pieza nueva: el esquema específico se declara
en el soneto y se reparte en bloques.

La reutilización estructural y la relación ontológica son dos declaraciones complementarias:

| Declaración | Pregunta que responde | Dirección y lectura |
| --- | --- | --- |
| `forma_relaciones` | ¿Qué formas componen, derivan o contrastan con esta forma? | Se guarda una sola dirección semántica y la ficha la lee desde ambos extremos |
| `estructuras_secciones.arquitectura_referenciada_id` | ¿Qué arquitectura exacta realiza esta sección? | Va de la sección contenedora a la arquitectura reutilizada |

El soneto declara por ello `compuesta_por` cuarteto y terceto, y además cada una de sus dos
secciones remite a la arquitectura endecasilábica correspondiente. La primera declaración permite
navegar también desde el cuarteto y el terceto; la segunda aporta medida, extensión y repertorio
concretos. **Una no sustituye a la otra**: el auditor marca como defecto cualquier reutilización
entre formas que no tenga alguna relación ontológica entre ellas (**D16**).

No se usa una tabla general de relaciones entre arquitecturas para expresar esta composición: la
sección ya es el vínculo estructural preciso. Un vínculo directo entre arquitecturas solo tendría
sentido para relaciones que no pasen por una sección —por ejemplo, que una realización sea
variante o ampliación de otra— y no forma parte del modelo actual.

Y hay que distinguir **dónde se responde** de **de qué trata**, que son dos cosas y hasta el 10
de agosto de 2026 viajaban en una:

| Campo                                | Qué dice                                                                                |
| ------------------------------------ | --------------------------------------------------------------------------------------- |
| `grupos_eleccion_metrica.seccion_id` | Dónde se responde: el editor plantea la pregunta **en cada realización** de esa sección |
| `esquemas_rima.seccion_id`           | De qué trata la respuesta, sin decir dónde se pregunta                                  |

Los tercetos necesitan las dos por separado: la respuesta es una sola por soneto —si el grupo
declarase la sección, el editor preguntaría dos veces— pero habla de los tercetos, y de ahí toma
su sujeto el enunciado, «Tercetos · Esquema de rima».

### Composición con estribillo · villancico

```mermaid
flowchart TD
    F["FORMA · Villancico<br/>unidad: la composición"] --> A["ARQUITECTURA · estribillo inicial"]
    A --> C["SECCIÓN · cabeza<br/>2–4 versos"]
    A --> Z["SECCIÓN · ciclo de copla y repetición<br/>repetible dentro de la unidad"]
    Z --> CO["SECCIÓN · copla"]
    Z --> RE["SECCIÓN · repetición del estribillo<br/>opcional"]
    CO --> MU["SECCIÓN · mudanza<br/>4 versos"]
    CO --> EN["SECCIÓN · enlace o vuelta<br/>opcional"]
    MU --> ER["ELECCIÓN por unidad<br/>abba · abab · -a-a asonantado"]
    RE --> REP["REPETICIÓN DEL ESTRIBILLO<br/>total · parcial"]
```

Las secciones opcionales solo se materializan si aparecen. La medida se declara en la sección
que aporta los versos y la repetición del estribillo la deriva de su primera aparición: una
cabeza hexasílaba con coplas octosílabas es un villancico, no dos secuencias. La edición crítica
ofrece los versos repetidos, de modo que el editor solo distingue repetición total o parcial. En
la arquitectura sin cabeza, la secuencia inicial agrupa la primera copla y la primera aparición
del estribillo; la continuación agrupa los ciclos posteriores sin convertir esos contenedores en
partes métricas nuevas.

Desde el 14 de octubre de 2026, el conjunto métrico de la arquitectura activa del villancico
admite los seis metros catalogados de arte menor, de tres a ocho sílabas. Las preguntas de
cabeza, mudanza, enlace y vuelta conservan una respuesta por parte (`medida_uniforme = true`,
`selecciones_min = selecciones_max = 1`). La ampliación conserva los identificadores de las
opciones de seis y ocho sílabas y no modifica las anotaciones ni la arquitectura retirada.

### Estrofa con variedades · sexteto-lira

```mermaid
flowchart TD
    F["FORMA · Sexteto-lira<br/>unidad: la estrofa, 6 versos"] --> A["ARQUITECTURA · heterométrica consonante"]
    A --> M["5 ESQUEMAS MÉTRICOS"]
    A --> R["3 ESQUEMAS DE RIMA"]
    M --> T["7 VARIEDADES<br/>parejas reconocidas"]
    R --> T
    T --> E["ELECCIÓN por unidad<br/>¿qué variedad reconocida?"]
```

Sin variedades, dos preguntas independientes ofrecerían quince parejas y once no existen.

## 6 · Distancias conocidas entre diseño e implementación

Además de lo que el apartado 2 declara fuera de alcance, hay decisiones tomadas que el dato
todavía no refleja.

| Diseño                                                                 | Estado                                                                                                                                                                                                                                                                                                                                                                                                                                |
| ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| La realización se registra por verso, con la procedencia de cada hecho | **No implementada.** Hoy la realización guarda punteros al catálogo y lo que fija la arquitectura no se escribe: hay que resolverlo uniendo por el catálogo                                                                                                                                                                                                                                                                           |
| Capa de desviaciones sobre las secuencias reales                       | Solo existe en el editor de pruebas                                                                                                                                                                                                                                                                                                                                                                                                   |
| Error de transmisión distinto de desviación del autor                  | No modelado                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Denominación de un valor de rasgo                                      | No soportada: un nombre solo puede colgar de una forma, arquitectura, esquema, sección, repetición o variedad, nunca de un valor de rasgo. **Los dos ejemplos que se citaban aquí ya no lo son**: «silva libre» nombra la arquitectura `Silva · Libre` y «romance heroico» es denominación de `Romance · Endecasilábica`. Comprobado el 9 de agosto de 2026: la limitación sigue existiendo, pero hoy no deja ningún nombre sin sitio |
| Marca de procedencia normativa en el dato                              | La separación entre métrica española y decisión del corpus vive en prosa, no en el catálogo                                                                                                                                                                                                                                                                                                                                           |

La primera es la más importante: incumple la
[regla de comparabilidad](./ontologia-verso-espanol.md#comparabilidad) de la ontología, que
exige que un hecho quede registrado igual venga de la norma, de una elección o de una
desviación.

## 7 · Los seis errores que este modelo evita

1. **Convertir una variante en una forma.** Un esquema de rima distinto no es otra forma; una
   medida distinta, casi nunca.
2. **Convertir una observación en una definición.** Que una forma admita octosílabos no
   significa que un pasaje los tenga.
3. **Confundir la unidad con el pasaje.** Una tirada de redondillas no es una forma distinta
   de la redondilla.
4. **Hacer que la taxonomía gobierne el comportamiento.** Reordenar nombres no puede cambiar
   cálculos ni lo que el editor puede elegir.
5. **Usar la herencia para no decidir.** Un campo vacío no significa «lo mismo que el padre».
6. **Codificar el mismo fenómeno en niveles distintos según la forma.** Es lo que hace
   incomparables las cifras entre obras y autores, y el que más cuesta detectar: exige
   contrastar el catálogo por rasgos y no por nombres.

## 8 · Correspondencia con la base

| Concepto                                 | Tabla                                                                                               |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Forma · tramo sin forma                  | `formas_metricas`                                                                                   |
| Realización estructural · arquitectura   | `arquitecturas_forma`                                                                               |
| Esquema métrico                          | `esquemas_metricos` · `esquema_metrico_posiciones` · `esquema_metrico_opciones`                     |
| Esquema de rima                          | `esquemas_rima` · `esquema_rima_posiciones` · `esquema_rima_enlaces` · `esquema_rima_restricciones` |
| Variedad                                 | `variedades_arquitectura`                                                                           |
| Metro                                    | `metros` · `metro_segmentos`                                                                        |
| Sección                                  | `estructuras_secciones`                                                                             |
| Repetición métrica o léxica              | `repeticiones_metricas` · `repeticion_posiciones`                                                   |
| Rasgo                                    | `rasgos_metricos` · `rasgo_valores` · `arquitectura_rasgos`                                         |
| En qué se cuenta un rasgo                | `rasgos_metricos.escala_recuento`                                                                   |
| Si un rasgo construye o se añade         | `rasgos_metricos.naturaleza`                                                                        |
| Elección                                 | `grupos_eleccion_metrica` · `opciones_eleccion_metrica` (vista derivada)                            |
| Norma declarada por el pasaje            | `grupos_eleccion_metrica.define_norma` · `estructuras_secciones.primera_realizacion_define_patron`  |
| Denominación                             | `denominaciones_metricas`                                                                           |
| Tradición                                | `tradiciones_metricas` · `formas_tradiciones`                                                       |
| Relación entre formas                    | `forma_relaciones`                                                                                  |
| Arquitectura reutilizada por una sección | `estructuras_secciones.arquitectura_referenciada_id`                                                |
| Realización de la unidad y sus secciones | `anotacion_realizaciones`                                                                      |
| Respuesta registrada                     | `anotacion_elecciones`                                                                         |
| Desviación                               | `anotacion_desviaciones`                                                                       |

**Cada rasgo dice en qué se cuenta** (`escala_recuento`, obligatoria desde el 24 de septiembre de
2026). `verso`: su valor caracteriza los versos que cubre y se puede sumar en versos —la asonancia,
que cuenta los versos de la tirada, y el pie quebrado, anotado verso a verso como metro con
posición—. `secuencia`: es un juicio sobre la secuencia entera —densidad de rima, final acentual,
organización en pareados, dístico final, encadenamiento interior— y solo se cuentan secuencias.
Sumar los versos de un rasgo de secuencia afirmaría de cada verso lo que solo se dijo del conjunto.
Un rasgo nuevo tiene que declararla: la columna no tiene valor por defecto.

El **final acentual predominante** es una observación transversal en
`anotaciones_metricas.final_acentual_predominante`. El editor lo ofrece en las fichas detalladas
para secuencias de dos o más versos e incluye la versificación irregular. Se rellena al observar
más de la mitad de los finales agudos o esdrújulos. El valor nulo deja la mayoría sin dato.
Un cambio del tramo invalida la observación. Los cierres específicos conservan sus preguntas.

`final_acentual_de_secuencia` resuelve un solo valor efectivo por tramo. Los esdrújulos
sistemáticos de los endecasílabos sueltos y encadenados acreditan mayoría cuando la respuesta
abarca la secuencia. El detalle de la ficha, los recuentos de obra y autor y el índice usan ese
valor. El laboratorio usa los rangos documentados de fichas detalladas en el artefacto privado de
comparativas y los cuenta por secuencia. El recuento representa observaciones positivas.

**Y dice si construye la secuencia o se le añade** (`naturaleza`, obligatoria desde el mismo día).
`construccion`: describe cómo está hecha —densidad de rima, organización en pareados, dístico final,
encadenamiento interior, asonancia, pie quebrado—, y la combinación de estos es el tipo de la
secuencia. `capa`: se añade encima sin cambiar su tipo —el final acentual—. En la octava aguda el
final agudo es definitorio, pero de esa arquitectura: el rasgo sigue siendo una capa.

Dos avisos de vocabulario. **Combinación** significa en la tradición hispánica la estrofa
misma —Domínguez Caparrós titula así el capítulo dedicado a las estrofas castellanas— y
**patrón métrico** significa en la métrica computacional el patrón acentual del verso.
Ninguno de los dos se usa aquí con esos sentidos, y por eso el catálogo dice _arquitectura_ y
_esquema_.

## 9 · Qué garantiza la base

_Contrastado contra los disparadores vivos el 10 de agosto de 2026. La versión anterior de este
apartado enumeraba nueve garantías «implementadas como restricciones y disparadores» y **varias
no existían**: no hay control de ciclos para `subtipo_de` —que además no se usa en ninguna fila—
ni una regla que impida borrar una forma en uso._

Lo que de verdad valida un disparador, y solo eso:

| Qué se impide                                                                                                | Dónde                                                       |
| ------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------- |
| Que una forma con norma no tenga arquitectura, o que la arquitectura de un tramo sin forma declare norma      | `arquitecturas_forma`, `formas_metricas`, y las seis tablas normativas |
| Que un grupo de elección pregunte algo incoherente con su dimensión o su alcance                             | `grupos_eleccion_metrica`                                   |
| Que una variedad apunte a esquemas de otra arquitectura                                                      | `variedades_arquitectura`                                   |
| Que una respuesta del editor no esté entre las que su pregunta ofrece, o caiga en una posición que no existe | `anotacion_elecciones`                                 |
| Que un esquema escrito no tenga tantas posiciones como versos describe: los de su sección si la respuesta trata de una (`seccion_tratada_id`, el soneto), y si no los de su realización. Desde `20261113120000`; antes el soneto se medía entero y unos tercetos escritos no se podían guardar | `anotacion_elecciones` |
| Que los quebrados de una sextilla o quintilla mezclen disposiciones o dejen incompleto el esquema elegido | Disparadores diferidos en `anotacion_elecciones`, `anotacion_realizaciones` y `anotaciones_metricas` |
| Que una unidad se salga del rango de su secuencia o rompa la estructura declarada                            | `anotacion_realizaciones`, `anotaciones_metricas` |
| Que una unidad declare una arquitectura que no sea de su forma, que no sea intercalable, o que la declare una sección | `anotacion_realizaciones`, `arquitecturas_forma`       |
| Que una desviación no se apoye en las entidades normalizadas del catálogo                                    | `anotacion_desviaciones`                               |

Y dos automatismos que no impiden sino que mantienen: `sincronizar_posiciones_esquema_rima_fijo`
deriva las posiciones de un esquema desde su notación, y `marcar_catalogo_metrico_actualizado`
sube la revisión del catálogo en las veinte tablas que lo componen.

La garantía de disposiciones completas se incorporó y ejecutó contra todas las anotaciones
el 26 de octubre de 2026. `admite_disposicion_quebrados` compara las medidas posicionales
con cada esquema completo de la arquitectura; `comprobar_disposiciones_quebrados` la aplica
a las unidades principales de sextilla quebrada y quintilla octosilábica consonante.
Los disparadores comprueban el estado final de la transacción, después de escribir todas
las medidas, y rechazan combinaciones como 2.º/6.º. Los comprobadores internos no se exponen
como RPC a los roles anónimo y autenticado.

La corrección de rendimiento `20261110130000` está **aplicada al Supabase compartido el 10 de
noviembre de 2026**, tras ensayarla en copia aislada a raíz del timeout comunicado para
*El prado de Valencia*. Se contrastaron las siete funciones desplegadas con las ensayadas y se
comprobó que el tramo 1–1236 seguía conservado. El 18 de noviembre se confirmó que la editora
pudo guardar sin problemas. La corrección deriva las opciones una vez por petición, materializa
las preguntas antes de contrastarlas con las unidades y evita
recorrer unidades cuya arquitectura no tiene secciones que comprobar. La derivación SQL permite
que el planificador aplique filtros, con referencias cualificadas. Cuatro comprobadores de
trigger diferidos ejecutan las mismas reglas con los permisos de su propietario; la autorización
de escritura continúa en RLS y en `guardar_anotacion_metrica`.

El caso sintético usa el rango real 1–1236, con 309 redondillas **sin atribuir esa forma a la
obra**: reproduce el timeout anterior y comprueba guardado, reintento sin duplicación, rechazo de
respuestas obligatorias ausentes y denegación a otro editor. La regresión contrasta 23 casos de
formas distintas: 21 conservan su contenido y dos conservan el mismo rechazo previo por
respuestas obligatorias ausentes. Se ejecuta únicamente sobre la restauración aislada mediante
`scripts/control-obras/probar-guardado-prado-local.mjs --integridad` y
`scripts/control-obras/regresion-guardado-local.mjs`; todas las escrituras de prueba se deshacen.
La guarda de la propia migración compara el catálogo completo y ejecuta un guardado transitorio
cuyos datos también se deshacen. No se cambian límites globales de tiempo ni datos editoriales.

**Lo demás son claves foráneas y `CHECK`**, que es donde vive la mayor parte de la integridad: la
unicidad de cada `slug` en su ámbito, que una arquitectura pertenezca a una sola forma, que una
restricción excluya un esquema hermano y no ajeno, que una respuesta guarde exactamente una
entidad. Se leen del volcado del esquema, no de aquí.

## 10 · Proyecciones y consumidores

**Los recursos públicos** reúnen la lectura humana del dominio: el catálogo está en
`/recursos/catalogo-metrico`, el demarcador en `/recursos/demarcador` y la guía en
`/recursos/guia`. La antigua página `/dashboard/metrica` se retiró porque ya no editaba ni auditaba
el catálogo y duplicaba validaciones menos fiables que los scripts. Todo cambio —estructural o de
prosa— pasa por una migración revisable.

**El registrador de secuencias** pregunta lo mínimo: forma, arquitectura cuando hay más de una,
las elecciones que el catálogo declara, las unidades internas donde la estructura las exige y las
diferencias si las hay. El formulario es adaptativo y **las preguntas proceden del catálogo, no
del componente**: desde el 10 de agosto se derivan también sus enunciados.

**Las fichas públicas y el buscador** se alimentan de proyecciones, no de las tablas crudas. Las
facetas se separan —formas, tradiciones, metros, regímenes de rima, arquitecturas y rasgos— y no
se presenta una lista combinada de formas y subtipos.

**El laboratorio de autoría y datación** calcula sobre formas canónicas, con arquitecturas y
rasgos como dimensiones separadas, para que dos obras no parezcan distintas solo porque una
codificó un esquema como hijo y otra no. La convención de mundo cerrado permite derivar
distribuciones, transiciones y tasas; que eso alimente un modelo de atribución no garantiza una
conclusión, porque hay que controlar forma, género, extensión, cronología y dependencia entre
secuencias de una misma obra.

**El demarcador** compila su catálogo **desde la base y en cada carga**, con la procedencia de
cada regla. Ordena sus preguntas por capacidad de separar candidatas, solo pregunta lo observable
y conserva candidatas ante un «no sé».

**Los grafos y la interoperabilidad** se calculan, no se almacenan como relaciones canónicas.
Para el tamaño del catálogo no hace falta una base de grafos.

## 11 · Cuándo caduca un dato derivado

`catalogo_metrico_estado.revision` sube con cada cambio del catálogo, y sirve para saber con qué
revisión se calculó un resumen y marcar como obsoletas las proyecciones afectadas. El demarcador
no hace falta recompilarlo: se compila al cargarse.

Un cambio editorial —una etiqueta— se resuelve en lectura. Un cambio semántico obliga a invalidar
o regenerar. **Pendiente: ninguna anotación registra todavía con qué revisión se guardó**, de
modo que hoy no se puede saber si una anotación es anterior a la norma que la juzga.

## 12 · Quién puede qué

|            | Catálogo                | Anotación                   |
| ---------- | ----------------------- | --------------------------- |
| Público    | Lee lo publicado        | —                           |
| Editor     | Lee                     | Escribe dentro de sus obras |
| Admin o IP | Edita, revisa y aprueba | Escribe                     |

Las trece tablas del catálogo están restringidas a admin/IP con la misma política, y las vistas
derivadas la conservan con `security_invoker`.
