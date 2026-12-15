# Importar y gestionar una ficha básica

## Extraer y preparar

1. Fotografiar la declaración métrica y todas sus notas. Enviar las imágenes de una sola obra
   a la IA con el [prompt correspondiente](../../../prompts/importador-metrico/README.md).
   Los metadatos pueden facilitarse con las fotos o rellenarse después; no se necesita un DOCX.
2. Pegar el JSON en el dashboard y pulsar **Preparar importación**. Hasta entonces no aparecen
   metadatos ni tablas. Cambiar el JSON oculta la preparación anterior hasta volver a prepararla.
3. Cotejar las filas con las fotos y completar los metadatos obligatorios para guardar. Los datos
   facilitados se precargan; los que faltan no impiden preparar y revisar la métrica.

Con la migración `20261112170000`, admin e IP disponen de **Datos de la obra** y **Autoría**
dentro del importador. Al abrirlo desde **Obras**, estas pestañas consultan y guardan los
metadatos del registro elegido. Tras cambiar los metadatos, se comprueba de nuevo la importación.
Al preparar una obra nueva, las pestañas trabajan con un borrador. **Guardar ficha básica**
crea juntos el registro, sus propuestas de autoría y la ficha métrica.

La datación de referencia admite un solo límite, límites exclusivos y fechas aproximadas.
La edición base y los datos de la extracción se introducen en **Fuente de la importación**.
El selector y la comprobación de la importación consultan los géneros activos del vocabulario
editorial.

El rótulo literal del género es opcional y conserva la denominación de la fuente. Se puede
corregir durante la preparación, de forma independiente del género de catálogo. Al confirmar
la importación, se guarda en la copia confirmada y se incorpora a la obra si su campo está
vacío. Si la obra ya tiene un rótulo editorial, sigue siendo el que figura en su ficha.
Las piezas breves iniciales en verso se registran desde el editor de obras.

La forma original y las notas de la edición se conservan. La tabla muestra lo que se registrará:
forma, arquitectura y datos estructurados adicionales, separados de los textos de notas y fuente.
No hay estados de «propuesta» o «revisada» que deba aprobar quien importa.

## Revisar la métrica

El lápiz al final de la fila permite cambiar la identificación, arquitectura, remates y datos
adicionales admitidos. Lo ya extraído debe quedar visible; «Añadir datos» es para incorporar
información que aún no está registrada. No se exige la exhaustividad de la ficha normal.

- Un cambio de forma produce otra secuencia. Dividir requiere límites explícitos; la nota de
  la edición puede proponer un corte, pero no autoriza a inventar posiciones.
- Una forma sin resolver conserva su literal y extensión. No se asigna una arquitectura
  habitual ni un remate solo porque la longitud encaje. Una nota puede justificar más precisión.
  Si identifica «tercetos encadenados» y el cierre está recortado, se reconoce la forma sin
  determinar el remate. La regla que registra el cierre exige además su declaración explícita.
- En sueltos con pareados localizados se reconoce la forma independientemente del detalle.
  Solo se anota Dístico final si los dos versos declarados cierran el rango; una localización
  imposible conserva el literal y muestra un aviso. Las notas generales con excepciones
  exigen comprobar su alcance completo antes de distribuir el rasgo.
- La prosa es presencia y localización entre versos, nunca extensión. Dos tramos consecutivos
  de la misma forma y jornada, separados por prosa no numerada, pueden formar una sola secuencia
  con esa caracterización. No se unen si hay incompatibilidades que requieren revisión.
  Una fila sin numeración propia puede declarar su lugar dentro de otra, como «Carta en prosa
  entre los vv. 2025–2026». Se registra en la fila que contiene ambos versos consecutivos y se
  conserva el literal.
- Las lagunas y adiciones declaradas se tienen en cuenta al comprobar la norma de la forma.
  Esta longitud de comprobación no reescribe la numeración de la edición.
- **Pasajes cantados.** Si una nota de la edición enlazada a una fila dice que es cantada (por
  ejemplo, los asteriscos de *Fuenteovejuna*), se propone la caracterización por rango
  «cantado» sobre toda la fila. Una nota que lo niega («no cantado») no la propone, y el nombre
  de la estrofa nunca basta. Al dividir la fila, cada parte conserva su tramo cantado.
- **Desviaciones declaradas en nota.** Si una nota enlazada a la fila declara versos
  irregulares, el importador propone la desviación, enlazada a esa nota y sin comentario del
  editor. Solo lo hace cuando se lee sin interpretar:
  - Listas encabezadas: «Versos cortos: 881, 2046» (metro menor que la norma), «Versos largos»
    (mayor), «Versos que faltan» (falta) y «Versos que sobran» (sobra). Cada verso va a la fila
    que lo contiene.
  - Un verso de otra medida citado uno a uno: «aparece un verso heptasílabo (v. 2172)». Solo
    se propone si la norma de la fila tiene una única medida, por su arquitectura o por su
    nombre, como «endecasílabos sueltos». Si mide igual que la norma y la nota lo llama
    «suelto», es un verso que sobra.

  Lo demás, como «los vv. 140-150 son de otra mano» o un soneto sin arquitectura, se queda en
  la nota para el editor. La redondilla y la quintilla se proponen octosílabas por defecto, así
  que en ellas un octosílabo suelto se lee como verso que sobra (*Locos*, v. 2666). Las
  propuestas se quitan o corrigen en el lápiz de la fila.
  Las notas citan la numeración de la edición, y en una edición numerada por jornada se suma el
  mismo desplazamiento que a la fila.
- **Asonancia del romance.** Se reconoce escrita de cualquiera de estas maneras: «romance en
  -ae», «romance á-e», «romance asonante en é-a», «romance de asonancia femenina en á/e» o
  «masculina en ó». La femenina, de palabra llana, tiene dos vocales y la masculina, aguda,
  una. Si la clase no cuadra con las vocales, la fila no se identifica. Lo mismo vale para el
  romancillo.
- **Numeración por jornada.** Si la edición vuelve a numerar desde el v. 1 en cada jornada (el
  *Alcalde* de Castalia, el *Peribáñez* de Cátedra), el importador pasa a numeración continua:
  cada jornada empieza tras el último verso de la anterior, y un aviso dice cuánto se ha sumado
  a cada una. La transcripción original conserva la numeración de la edición, y al guardar se
  recalculan los desplazamientos desde ella y sus correcciones justificadas. Solo se reconoce el caso claro: todas las filas
  numeradas tienen jornada, no se mezclan y cada jornada, salvo la primera, empieza en el v. 1.

## Comprobar y guardar

**Comprobar cambios** indica si ha terminado sin incidencias o cuántos avisos/errores hay;
las incidencias deben poder localizarse en sus filas. La comprobación se invalida al modificar
los datos. Incluye rangos, cobertura y norma métrica, pero no certifica la edición ni la lectura.
Un aviso de longitud no identifica por sí mismo la causa ni bloquea automáticamente todo guardado.

- Si la tabla completa carece de encabezados de jornada, se prepara la tabla métrica con jornadas
  pendientes. Coteja la edición y escribe el último verso de cada jornada, en orden e incluido el
  último de la tabla. Si un límite cruza una secuencia, divide la fila en la vista previa antes
  de asignar las jornadas. El guardado exige que la obra completa quede repartida sin huecos.
- **Corregir rangos o recuentos de la fuente** permite elegir la fila, ver sus cifras y página
  originales y aplicar otros valores con un motivo. Se pueden acumular varias correcciones antes
  de comprobarlas juntas. La copia debe cuadrar y cubrir rangos consecutivos para poder guardarse.
  La ficha conserva el motivo junto a la referencia de la fila, y las cifras impresas siguen en
  la transcripción original.
- Un porcentaje mayor de 100 en la fila «Total» del resumen se conserva literalmente con un aviso.
  La fila agregada no suma versos ni entra en el perfil métrico. Un porcentaje fuera de rango en
  las otras filas sigue bloqueando la preparación.

Si hay coincidencias de título/autor, se revisan antes de crear otra obra: un parecido no
identifica una obra. Una básica no sustituye una detallada. La confirmación reconstruye y valida
en el servidor, exige los metadatos completos y conserva el JSON original y la copia confirmada.
Quien importa confirma; no hay otro validador ni una casilla adicional de segmentación.

Los datos de ejecución de IA pueden corregirse en los metadatos. Modelo y modo son lo que
conste en la interfaz del servicio; no se presupone que el modelo conozca su identidad.
La corrección no modifica la respuesta original.

## Consultar y gestionar

Admin/IP y editores con permiso de importación pueden consultar todas las básicas y quién las
importó. Ese permiso no concede acceso al laboratorio. La tabla muestra formas pendientes,
avisos de longitud guardados e incidencias originales por separado. Una incidencia original
puede haberse corregido durante la preparación; no se presenta como error vigente sin comprobarlo.

La fecha de importación y la de modificación pertenecen a la copia básica. Las fechas no
acreditadas muestran «No consta». Consultar una copia no reaplica equivalencias ni la modifica.
Con la migración de edición métrica instalada, admin/IP y quien importó la ficha, si conserva
el permiso de importación, pueden corregir las secuencias de una básica vigente. Desde la ficha,
el lápiz de cada secuencia abre su editor. «Guardar» actualiza
la ficha, los avisos y las secuencias en una operación. Se conserva el JSON original y una sola
copia confirmada vigente. Si alguien modifica la ficha entretanto, hay que recargarla antes
de volver a editar. Los límites de jornada y la edición base quedan fuera de esta operación.

Admin/IP puede eliminar la importación desde la papelera con confirmación de título. La operación retira las
jornadas y secuencias importadas. La obra conserva su identidad, autoría, datación y corpus,
y vuelve a «Sin ficha» para poder importarla de nuevo o encargar una completa.

Campos y permisos: [referencia del modelo](../arquitectura/campos-minimos.md).
Seguimiento del piloto: [cómo regenerarlo](./seguimiento-e-informe-equivalencias.md).
Los ensayos y detalles de implementación anteriores están en el [histórico](../historico/README.md).

## Enseñar al importador un término nuevo

Cuando una fila llega como «Forma sin resolver» y quien importa la identifica en el lápiz,
puede guardar la elección en su ficha. Admin e IP tienen además el botón «Recordar para
próximas importaciones». Quien solo importa puede pedir la equivalencia por correo a admin o
IP, con el término literal, la edición y el destino propuesto.

- **Solo completa filas pendientes.** Nunca pisa una regla de
  `data/importador-metrico/equivalencias.propuestas.json` ni una ficha ya guardada.
- **Si coinciden en la forma**, se usa la arquitectura explícita cuando el otro registro
  la deja en blanco. Si hay formas distintas o dos arquitecturas explícitas distintas,
  la fila queda pendiente y el aviso desaparece al resolverla manualmente.
- **Queda quién lo señaló y de dónde salió:** edición, obra, fila, foto y página.
- **El registro entra en uso desde que se crea.** Las importaciones siguientes proponen el
  destino registrado, con arquitectura o sin ella. Mayúsculas y espacios no cuentan.

### Revisar el registro

La pantalla «Correspondencias», accesible desde el importador, está implementada
localmente para admin e IP. Muestra las pendientes primero, con su destino, la procedencia y
quién las registró. «Marcar revisada» guarda quién revisó y cuándo. «Retirar» elimina la
propuesta de futuras importaciones y conserva lo que ya se guardó en cada ficha.
El aviso del dashboard confirma ambas acciones y desaparece automáticamente.

La restricción a admin e IP está implementada en la interfaz, el servidor y la migración
`20261119120000_reserva_las_correspondencias_a_admin_e_ip.sql`, pendiente de aplicar en Supabase.

Tabla: `correspondencias_importador`
(migración `20261109180000_correspondencias_importador.sql`). Se prueba sin tocar la base
compartida con `node scripts/importador-metrico/probar-registro-local.mjs`, en un PostgreSQL
efímero sin red, y con `probar-registro-http-local.mjs` contra el Supabase local de
`backups/importador-auth`, que tiene cuentas sintéticas.
