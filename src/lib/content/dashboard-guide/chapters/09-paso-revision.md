La pestaña **Revisión** te sirve para cerrar el ciclo de la obra.

## Qué haces aquí

- revisar las comprobaciones necesarias y las recomendaciones editoriales;
- dejar o responder comentarios internos;
- actualizar el estado de la obra cuando tu rol lo permita.

Las **comprobaciones necesarias** revisan:

- que estén completos el título, el género y la edición base;
- que haya al menos un cuadro y que cada jornada registrada tenga cuadros;
- que existan secuencias, que cada una tenga forma anotada y que no conserven caracterizaciones sin responder;
- que los rangos sean coherentes;
- que las secuencias cubran la obra entera, del primer verso de la estructura al último, sin huecos entre ellas;
- que la inauguración de espacio esté revisada: la primera secuencia de la obra la inaugura siempre, y si ninguna secuencia lo hace es que esa caracterización no se ha mirado;
- que todas las secuencias tengan sinopsis;
- que exista al menos una propuesta de autoría documentada. Una autoría disputada también es válida si sus propuestas están correctamente registradas.

Las **recomendaciones editoriales** recuerdan revisar la fecha o datación y su fuente y la asignación del responsable de edición. Orientan la revisión, pero no bloquean el cambio de estado. Las observaciones de obra y la bibliografía métrica aparecen como opcionales: pueden quedarse vacías.

Si una comprobación está pendiente, el botón **Revisar** abre directamente la pestaña donde puede corregirse.

Al revisar la ficha pública en `vista_previa`, abre **Análisis** para comprobar el reparto métrico. **Secuencias por forma** permite abrir las secuencias desde sus rangos. En **Españolas e italianas**, puedes consultar el reparto de toda la obra o por jornadas, cuando estén disponibles ambas vistas.

## Estados y transiciones

Como editor asignado a una obra, puedes mover estos estados:

- `borrador` → `vista_previa` (para revisar la ficha pública).
- `vista_previa` → `borrador` (para volver a editar).
- `vista_previa` → `listo_para_publicar` (cuando la revisión está cerrada).
- `listo_para_publicar` → `borrador` (si necesitas retomar la edición).

> [!NOTE]
> Publicar la obra (hacerla visible al público) y otras transiciones no listadas quedan reservadas a los roles `admin` e `IP`.

> [!TIP]
> Todo el contenido de la obra debe quedar completo antes de pasarla a revisión. Antes de terminar, revisa las dudas abiertas: si una decisión sigue siendo discutible, deja un comentario interno en el punto exacto que deba revisarse.

**Rangos coherentes** comprueba solapamientos, cuadros que cruzan un límite de jornada y secuencias que rebasan el final registrado de la obra. El final es el último verso de las jornadas o cuadros, el que esté más lejos. Pulsa **Revisar** para abrir **Estructura** o **Secuencias** y ver los rangos afectados. Las opciones `vista_previa`, `listo_para_publicar` y `publicado` quedan deshabilitadas mientras exista una comprobación necesaria pendiente.

Los cruces de jornada de una secuencia se indican en **Recomendaciones editoriales**. Puedes comprobarlos al lado del rango en **Secuencias**.

Los rangos solo pueden corregirse en `borrador`. Si la obra ya está en otro estado, devuélvela primero a `borrador`, ajusta los elementos señalados en rojo y vuelve después a la pestaña **Revisión**.
