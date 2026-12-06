# Contratos del registrador

**Qué tiene que cumplir el editor al anotar una secuencia**, sea cual sea la forma. Separa tres
cosas: lo que el catálogo **deriva sin preguntar**, lo que el editor **responde** y lo que se
registra como **desviación**.

**Lo que hace cada forma en concreto no se escribe aquí.** Se genera con `npm run audit:editor`, que
recorre el catálogo vivo y da, forma por forma, cuántas preguntas caen una vez, cuántas en cada
unidad y cuánto ahorra el atajo: [informe del editor V2](./informe-editor-v2.md). Hasta el 16 de
septiembre de 2026 esa tabla estaba aquí a mano, y llevaba desde julio sin las formas nuevas: le
faltaban dieciséis de cuarenta y dos.

## Las preguntas salen del catálogo, no del componente

Una forma no está lista para el registrador solo por tener el dato normalizado. El editor no puede
contener reglas filológicas escritas únicamente en el componente: **cada pregunta y cada
posibilidad procede del catálogo**, y si una forma se anota mal, lo que hay que corregir es el
catálogo.

De ahí que un cambio en el catálogo se verifique en la pantalla y no solo en el dato.

## El recorrido mínimo

Anotar una tirada de cuarenta redondillas no puede costar cuarenta respuestas iguales. El patrón,
que vale para toda forma que se repita:

1. El editor responde **la primera unidad**.
2. La aplica **a todas** las que coincidan.
3. **Corrige solo las excepciones.**

Lo que ese atajo no es: **un segundo domicilio de la pregunta**. La respuesta sigue viviendo en cada
realización, una por una; el atajo solo evita teclearla cuarenta veces. Cuando las filas coinciden,
la pantalla las recoge en un resumen y «Cambiar» abre únicamente la excepción.

Y todo lo que la norma fija **no se pregunta**: la décima espinela, la lira o la seguidilla se
anotan eligiendo la forma y guardando, porque no queda nada que decidir.

Desde el despliegue de `128312f3` del 18 de noviembre, un esquema escrito inválido impide guardar y
deja sin letras sus posiciones en «Qué se va a registrar». La disposición habitual se consulta en
la norma. Si hay un régimen explícito, se muestra con la notación y se guarda en la misma
respuesta, fuera del recuento de posiciones. En el soneto, los esquemas escritos se cuentan y se
muestran en el bloque que describen desde `ecebdca2`.

La migración de la copla real reúne las dos respuestas locales ordinarias en un esquema de diez
posiciones con una barra entre las quintillas. Las letras tienen alcance de una copla y vuelven a
empezar en la siguiente. Durante la transición, las coplas con incidencias conservan las dos
respuestas locales. El editor y la base comprueban que cada copla tenga uno de los dos registros.
En producción se comprobó al reabrir *El prado de Valencia*, vv. 1356–1365, que el resumen
representaba las dos quintillas del esquema guardado.

## Criterio de las desviaciones

Una opción admitida **nunca** se registra como desviación. Se usa una desviación cuando un tramo
incumple la arquitectura o la elección realizada: medida distinta, ruptura de rima, ausencia o
adición estructural, repetición anómala o rasgo observado no previsto. **La ausencia de desviaciones
significa conformidad con la norma seleccionada**, no que nadie haya mirado.

La desviación de rima permite escribir cómo suenan las posiciones de su rango, con la misma letra
para cada clase de rima y un guion por verso suelto. Los tramos con notación observada no se solapan.
La rejilla y el análisis aplican esa notación a los versos afectados.

**Laguna textual** señala posiciones vacías que cuentan en el patrón. Cuando se conoce la
extensión de la pérdida, la numeración de trabajo reserva esa cantidad de posiciones, ya sea
porque la edición las numera o mediante una renumeración editorial. Los versos restituidos e
impresos se anotan como versos presentes. Si se desconoce cuántos faltan, se puede consignar
la hipótesis en observación pública.

**La extensión excepcional se avisa al editar el rango y se confirma al guardar.** El aviso es
común a las formas del catálogo y toma la longitud esperada de la arquitectura. La confirmación
conserva la forma, el rango y las respuestas de secuencia. Si los límites ya anotados permiten
conservar unidades completas con su reparto, el aviso indica cuáles se conservan y en qué versos
se registra la desviación. Si los límites son inciertos, la excepción abarca toda la secuencia.
Cuando el editor reconoce el tramo excepcional dentro de una tirada, puede acotarlo en
**Registrar una desviación → Estructura y número de versos**, eligiendo el caso antes de delimitarlo. Cada tramo restante
debe cumplir la regla aplicable. Una tirada de 25 versos con una quintilla suelta en 11–15 puede
conservar dos coplas reales, en 1–10 y 16–25. El comentario interpretativo se consigna en la
observación pública.

**Otra forma dentro de la tirada** identifica una estrofa integrada. La arquitectura y el
esquema del catálogo se guardan en la desviación que delimita el tramo. También se puede
escribir la rima observada o dejarla por precisar. **Tramo incompleto de la misma forma** abre la
selección de posiciones del patrón. **Extensión excepcional, lectura por determinar** conserva
el tramo y permite indicar si pertenece a la misma forma.
La ficha muestra el tramo en el detalle de la secuencia. La tirada aporta una
secuencia al recuento y a las transiciones. El perfil toma la forma principal y el análisis
conserva el dato del tramo para consultarlo.

**Un fragmento puede conservar su forma con las posiciones por determinar.** En una arquitectura
de extensión fija, indicamos una posición del patrón por verso si contamos con una prueba que
permite distinguirlas. Podemos cotejar la cita con otra aparición completa, como en *El caballero
de Olmedo*, o seguir un patrón inequívoco desde un límite conocido. El par `7– 5a` de una seguidilla
simple encaja en 1–2 y en 3–4. La medida y la rima del par, por sí solas, dejan abierta la elección.
Cuando dudamos, conservamos el rango y la forma, con las posiciones sin indicar. Si conocemos el
inicio de una serie cíclica, podemos seguir la alternancia hasta el final efectivo. Así, el verso
final del romance de 99 versos de *Olmedo* ocupa una posición suelta. Si dudamos también del inicio
del ciclo, hace falta documentar la rima que observamos en el tramo. Una forma de extensión
variable puede admitir varios repartos. En ese caso podemos anotar la medida o la rima que
conocemos en los versos conservados y explicar la lectura en una observación.

Los saltos entre posiciones indican qué partes del patrón no realiza ese fragmento. Una laguna
requiere indicios de pérdida y su propia anotación. Se guardan las posiciones y se reconstruyen la
medida y la rima que determina el patrón. En la seguidilla simple, las posiciones 3 y 4 dan
`7– 5a`. En una copla real, las posiciones 1 a 5 identifican la primera mitad, que admite varias
disposiciones de rima. Si por lo menos dos unidades completas comparables comparten el mismo
esquema en esas posiciones y todas las comparables están de acuerdo, el tramo lo hereda.
Puedes indicar un esquema propio en **Esquema de rima del tramo**. Las letras indican
coincidencias dentro del fragmento.
Si el texto se aparta de la rima o la medida de una posición identificada, anotamos la desviación
correspondiente.

Un verso suelto dentro de su secuencia puede asonar con un verso de la siguiente. Cuando la
rima enlaza dos secuencias, indicamos en la **Observación pública** los versos y las asonancias
que los unen. La rima por posición describe el patrón dentro de cada secuencia.

**Versos adicionales** delimita los versos que se añaden al patrón. Las posiciones señaladas
cuentan en el pasaje. El editor y la API comprueban la estrofa con los demás versos y conservan
la correspondencia entre las posiciones del patrón y la numeración de trabajo. Los rangos
solapados cuentan una sola vez. Las anotaciones antiguas `estructura / sobra` siguen siendo
legibles por el importador.

En la misma desviación se pueden precisar las sílabas y la rima de cada verso adicional.
El atajo toma los datos conocidos del verso contiguo. La letra conserva la clase de rima
de su estrofa, con las vocales que ya constan en la anotación. Entre dos estrofas se indica la
que corresponde. El guion marca un verso suelto y el campo vacío deja la rima por determinar.
La ficha y el análisis reciben `versos_adicionales` junto con el patrón y, si las hay, las
unidades de referencia. Los versos adicionales conservan su numeración y quedan fuera de la
comprobación del patrón.

**Repetición** señala la aparición de uno o varios versos que recuperan otros versos de la obra.
Es una caracterización por rango que puede coincidir con **Cantado**. La comprobación de la
estrofa depende de la desviación de extensión y su lectura.

Por ejemplo, los vv. 2622–2754 de *Los locos de Valencia* abarcan 133 posiciones. Declarado el
v. 2666 como adición estructural, quedan 132 de norma: 33 redondillas. El reparto conserva
11 redondillas antes de ese verso y 22 después, dentro de una sola secuencia. Una adición
entre estrofas cubre su posición sin crear una unidad; una interna queda en el rango de la
unidad y se descuenta al comprobar su extensión.

Con `estructura / falta`, la posición ausente **ya está incluida en el rango**: ocho posiciones
con un verso perdido siguen formando dos redondillas. No se suma ni se descuenta otra vez.
Si la numeración de una edición no reserva posiciones para las lagunas, hay que resolver su
correspondencia con el rango interno al normalizar, conservando la numeración de la fuente.
El comprobador no deduce automáticamente posiciones perdidas ni reconstruye el texto.

## Los tramos sin forma no tienen norma que cumplir

Versificación irregular y verso aislado se delimitan y se guardan: no se pide arquitectura ni
desviaciones. Lo que sí se registra es **lo que se ve** —la medida verso a verso, el esquema de rima
que haya—, y se escribe, no se elige de una lista: no hay repertorio del que elegir porque no se
reconoce ninguna norma. El auditor lo comprueba en D19, y comprueba en D10 lo contrario, que no
declaren norma por descuido.

## Qué se comprueba, y con qué

Cada cambio visible se revisa en el navegador con una captura del recorrido afectado. Al leer
la captura, comprueba que se entiende qué elegir y qué se guardará, también en un ancho estrecho.
En la guía del editor, añade capturas cuando ayuden a seguir un caso poco frecuente.

| Pregunta | Comando |
| --- | --- |
| Qué le pide el editor a cada forma, y qué le hace trabajar de más | `npm run audit:editor` |
| Si el catálogo cumple los criterios de nivel | `npm run audit:metrica` |
| Si lo ya anotado sigue encajando con el catálogo | `npm run audit:anotaciones` |
