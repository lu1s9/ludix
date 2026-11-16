# Tada — rediseño visual: traspaso a implementación

Este documento es la fuente de verdad del rediseño. Las maquetas en `mockups/` son
**referencia visual** (markup y estilos en línea); no son código para copiar tal cual:
usan un formato de prototipo (`<x-dc>`, `{{ }}`, `<sc-for>`, `<sc-if>`) y no se ejecutan fuera del lienzo.

La funcionalidad no cambia salvo donde se marca **[NUEVO]**. Ante cualquier duda de
comportamiento, manda la especificación funcional: `docs/FUNCIONALIDADES.md`.

---

## 0. Principios

1. **Dos estilos, una marca.**
   - Aplicación = **Estudio**: sobria, para una persona adulta que trabaja.
   - Reproductor = **Bloques**: juguetón, para quien juega (a menudo niñas y niños).
   - Comparten íconos SVG y el logo.
2. **El reproductor no carga nada de internet** y pesa < 150 KB por tipo: sin fuentes web, sin Tailwind, íconos SVG en línea.
3. **Acierto y error nunca solo por color:** siempre ícono (✓/✗) + texto.
4. **Toques:** mínimo 44 px en la aplicación, 56 px en el reproductor. Foco visible siempre.
5. **Sin animaciones** (se respeta la especificación). Celebrar con color, ícono y texto.
6. **Nunca se bloquea el guardado.** Lo incompleto se marca y se omite al jugar.
7. **Todo mensaje responde:** qué pasó · qué está a salvo · qué puedes hacer.

---

## 1. Tokens

- `tokens/app.css` → `@theme` de Tailwind v4 para la aplicación.
- `tokens/player.css` → CSS propio del reproductor, con variables por `[data-theme]`.
- `tokens/limits.ts` → límites por tipo (una sola fuente; la usan editor, importación y carga masiva).

Fuentes de la aplicación (Google Fonts):
- **Bricolage Grotesque** (títulos, 700–800).
- **Inter** (texto, 400–600).

Reproductor: `ui-rounded, "SF Pro Rounded", system-ui, sans-serif` (0 KB; en Windows y Android cae a la fuente del sistema, es aceptable).

Color de la aplicación:
- Las acciones principales van en **tinta** `#1C1B1F`.
- El **coral** `#E8553D` es solo marca (logo, detalles), nunca un botón; así no compite con los temas del reproductor.

### Íconos por tipo (SVG 24×24, trazo 2, `stroke-linecap: round`, `currentColor`)

| Tipo | Fondo / ícono | Paths |
|---|---|---|
| Opción múltiple | `#DBEAFE` / `#1D4ED8` | `<circle cx="6" cy="7" r="2.5"/><path d="M11.5 7H20M11.5 17H20"/><circle cx="6" cy="17" r="2.5"/><path d="M4.8 17l1 1 1.7-2"/>` |
| Falso o verdadero | `#DCFCE7` / `#15803D` | `<path d="M3 12.5l3 3 5-6.5"/><path d="M15 8.5l6 6M21 8.5l-6 6"/>` |
| Relacionar | `#EDE9FE` / `#6D28D9` | `<circle cx="5" cy="6" r="2"/><circle cx="19" cy="18" r="2"/><circle cx="5" cy="18" r="2"/><circle cx="19" cy="6" r="2"/><path d="M7 6c6 0 4 12 10 12M7 18c6 0 4-12 10-12"/>` |
| Memorama | `#FCE7F3` / `#BE185D` | `<rect x="2.5" y="5" width="9" height="13" rx="2"/><rect x="12.5" y="5" width="9" height="13" rx="2"/><path d="M5.5 10a1.5 1.5 0 1 1 2 1.4V12.5M7 15h.01"/>` |
| Agrupar | `#FEF3C7` / `#B45309` | `<path d="M3 13h7v7H3zM14 13h7v7h-7z"/><path d="M6.5 3v6M4.5 7l2 2 2-2M17.5 3v6M15.5 7l2 2 2-2"/>` |
| Sopa de letras | `#CCFBF1` / `#0F766E` | `<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18" stroke-width="1.2"/><path d="M5.5 5.5l13 13" stroke-width="3"/>` |
| Crucigrama | `#FFEDD5` / `#C2410C` | `<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/><path d="M9 9h6v6H9z" stroke-width="1.2"/>` |

Logo (relleno blanco sobre cuadro coral de 34 px, radio 10):
`<path d="M12 3l1.9 5.6L19.5 10.5l-5.6 1.9L12 18l-1.9-5.6L4.5 10.5l5.6-1.9z"/><circle cx="19" cy="4.5" r="1.4"/><circle cx="5" cy="19" r="1.1"/>`

Sugerencia: un componente `TypeIcon` con un mapa `type → { bg, fg, paths }`, compartido por la aplicación y el reproductor.

---

## 2. Pantallas (maqueta de referencia entre paréntesis)

### Encabezado común
- Logo + "Tada", "Mis actividades", "Iniciar sesión" / "Cerrar sesión".
- Selector ES/EN como control segmentado.
- Ancho máximo de 1120 px; el del Editor es de 1360 px.

### Inicio (`Main.html`)
- **Presentación:** dos columnas. A la izquierda, etiqueta "Gratis · Sin cuenta · Sin límites", título "Crea una actividad para tu clase en minutos. ¡Ta‑da!" y el texto. A la derecha, una ilustración hecha con HTML que imita una pregunta del reproductor.
- **"¿Qué vas a crear?":** cuadrícula `auto-fill minmax(240px)`. Cada tarjeta completa es un enlace (sin botón "Crear" aparte), con ícono, nombre, descripción y "Crear →" en el color del tipo. La 8.ª celda es la tarjeta oscura "¿Primera vez?" con 3 pasos.
- **"Por qué existe":** se reduce a una franja con 4 checks y el enlace "Por qué existe Tada →".

### Editor (`Editor.html`)
- **Barra superior fija:** "← Mis actividades" | ícono del tipo + título + "Crucigrama · ✓ Guardado" | Imprimir (fantasma) · **Compartir** (secundario) · **Jugar** (principal).
- **Compartir** abre un panel flotante que reemplaza las filas de Exportar y Compartir:
  - "Con un enlace" (o el aviso de iniciar sesión).
  - "Descargar":
    - **Para jugar sin internet** (antes "Descargar HTML").
    - **Copia editable** (antes "Descargar JSON").
    - **Insertar en tu sitio** (antes "Código para insertar").
- **Datos generales** en una tarjeta compacta:
  - Título grande, editable en su lugar.
  - Instrucciones.
  - Idiomas como pastillas ("✓ Español", "+ English").
  - **Tema como 5 muestras de color** en lugar de una lista; la vista previa cambia al instante.
- **Lista de bloques:**
  - Encabezado "Palabras · 5" + indicador de límite + botón "Pegar desde una hoja de cálculo". El panel de importar se mueve arriba.
  - Filas compactas: número, campos y botón de papelera (ícono gris que se pone rojo al pasar el cursor o con foco, con `aria-label="Quitar palabra N"`).
  - Botón punteado "+ Agregar …".
- **Vista previa:** columna derecha fija, con la etiqueta "Vista previa · así lo verá quien juegue".
- En pantalla angosta todo se apila; se mantienen las pestañas Editar / Vista previa de la especificación.

### Mis actividades (`Actividades.html`, `Actividades-vacio.html`)
- **Encabezado:** título, línea de dónde se guardan, "Abrir una copia editable" (antes "Importar actividad (JSON)") y **"Crear actividad"**.
- **Aviso ámbar** de actividades en el dispositivo, con "Pasarlas a mi cuenta".
- **Cada fila:** ícono del tipo, título (enlace al Editor), "Tipo · Editada …", **Jugar** visible y menú **⋯** con Editar, Imprimir y, separado, Borrar en rojo.
- **Borrar:** pide confirmación con `alertdialog`, con la nota "Si quieres conservar una copia, descárgala antes desde el Editor".
- **Estado vacío:** ilustración, el texto de la especificación y **los 7 tipos como accesos directos** al Editor, más "¿Te pasaron una copia editable? Ábrela aquí".

### Imprimir (`Imprimir.html`)
- **Barra de pantalla:** "Volver al Editor", interruptor **"Incluir hoja de respuestas"** con indicador "1 página / 2 páginas", "Pensada para blanco y negro", "Jugar" y "Imprimir".
- **Hoja:**
  - Encabezado con el ícono del tipo en negro, el nombre del tipo y "✦ Tada".
  - Línea de 3 px, título y Nombre / Fecha.
  - Contenido y pie "Hecho con Tada · N".
- **Hoja de respuestas:** etiqueta "Hoja de respuestas · solo para el docente". En el crucigrama, además de la cuadrícula resuelta, lista las palabras por pista.

### Iniciar sesión (`Login.html`)
- Tarjeta con el formulario y panel oscuro "Con una cuenta puedes…" (3 beneficios + "Sin cuenta también puedes…").
- **"Revisa tu correo"** agrega 3 pasos, incluido revisar spam. El botón de Google sigue oculto.

---

## 3. Reproductor — estilo Bloques (`Jugar-*.html`)

- **"Bloque":** borde de 2 px más 5 px abajo, radio 16 y alto mínimo de 56 px. Es la identidad visual: estático, sin animar.
- **Estados de un elemento:**
  - Normal: borde `#CBD5E1`.
  - Seleccionado: borde de 3 px del acento + fondo del tinte.
  - Correcto: verde + ✓ + texto "Correcta".
  - Incorrecto: rojo + ✗ + "Tu respuesta".
  - Bloqueado: opacidad 0.6.
- **Opción múltiple:** etiqueta con letra A–D en cada opción.
- **Avance:** segmentos de colores (verde = acertada, rojo = fallada, acento = actual) **además** del texto "2 de 5".
- **Mensaje de resultado:** tarjeta con un círculo de ícono, "¡Correcto!" / "Incorrecto" y una línea de ánimo **[NUEVO, opcional]**.
- **Botón principal:** ancho completo, 58 px, borde inferior oscurecido.
- **Pantalla final:** medalla con estrella, "¡Lo lograste!" **[texto NUEVO]**, "Acertaste X de Y", un bloque ✓/✗ por pregunta, confeti estático decorativo (`aria-hidden`) y "Volver a jugar".
- **Falso o verdadero:** dos bloques grandes (120 px) con círculo de ícono.
- **Relacionar:** bloques de 104 px; contadores "Parejas: X de N" **[NUEVO]** y "Errores: N".
- **Memorama:** cartas tapadas en el color del acento con "?", volteadas en blanco, encontradas en verde; contadores "Parejas" **[NUEVO]** y "Movimientos".
- **Agrupar:** zona "Por colocar · N" en gris claro; grupos con borde punteado y "Toca para colocar aquí" cuando hay un elemento seleccionado; "Comprobar" inactivo con la explicación "Coloca todos para comprobar".
- **Sopa de letras:**
  - Encontradas en verde dentro de la cuadrícula y tachadas con ✓ en la lista; la selección en curso en el acento relleno.
  - Pendiente de decidir: en 16×16 a 320 px las celdas miden ~18 px. Propuesta: permitir zoom en la cuadrícula.
- **Tema Noche:** tiene sus propios pares de verde y rojo (ver `player.css`).

---

## 4. Estados de las peticiones (`Estados.html`)

- **Esqueleto** con la forma del contenido, solo si la espera pasa de 300 ms.
- **Botones que envían:** el texto cambia ("Enviando…") y quedan inactivos.
- **Guardado automático:**
  - Secuencia de estados: `Guardando…` → `✓ Guardado` → (si falla) `No se pudo guardar · reintentando en 5 s` → tras 3 intentos, `No se pudo guardar [Reintentar]`.
  - Reintenta solo a los **2 s, 5 s y 15 s**; después queda el botón manual y, sin cambiar el aviso, un reintento cada 30 s (cambio del 2026-11-16: el navegador no siempre avisa que volvió la conexión).
  - Con cuenta, cada cambio se guarda primero en el navegador y después se sube.
  - Si hay cambios sin subir, aviso del navegador al cerrar la pestaña (`beforeunload`).
  - Sin conexión: "Sin conexión. Se guarda en este dispositivo y se sube cuando vuelva el internet." Al volver (`online`), se reintenta solo.
- **Error al cargar:**
  - Mensaje + Reintentar + una salida alternativa.
  - En el 2.º fallo, el texto cambia a "Si sigue fallando, intenta en unos minutos".
- **Avisos breves:**
  - Éxito: `role="status"`, se va a los 4 s.
  - Error: `role="alert"`, se queda hasta cerrarlo o reintentar.
- **Criterio de reintento:** solo lo que puede salir bien sin que la persona cambie nada (red, servidor). Un archivo inválido o un enlace inexistente no se reintenta.

| Petición | Mensaje si falla | Reintento | Qué se conserva |
|---|---|---|---|
| Guardar | No se pudo guardar. Tus cambios siguen en este dispositivo. | Auto ×3, luego manual | Todo (copia local) |
| Cargar Mis actividades | No se pudieron cargar tus actividades. | Manual | Las del dispositivo |
| Abrir actividad | No encontramos esta actividad en este dispositivo. | No aplica | Enlace a Mis actividades |
| Compartir (interruptor) | No se pudo cambiar. Inténtalo de nuevo. | Manual | El interruptor vuelve a su estado |
| Descargar sin internet | No se pudo generar el archivo. | Manual | — |
| Abrir copia editable | Este archivo no es una copia de Tada… | No aplica | Nada se agrega |
| Pasar a mi cuenta | Se pasaron 5 de 7. Las 2 que faltan siguen en este dispositivo. | Manual, solo las que faltan | Las que faltan |
| Enviar enlace de acceso | No se pudo enviar. Puedes volver a pedirlo en 60 s. | Manual con espera visible | El correo escrito |
| Agregar imagen | No se pudo leer «x.heic». Prueba con un JPG o PNG. | No aplica (por archivo) | Las demás imágenes |
| Jugar compartida | Esta actividad ya no está disponible… | Manual si es de red | — |

Sugerencia técnica: un composable `useRequest()` (estado `idle | loading | success | error`, número de intentos, `retry()`) y uno `useAutosave()` con la espera creciente.

---

## 5. Campos del editor (`Campos.html`)

- **Texto:** normal; con foco (borde tinta + halo arena); cerca del límite (desde el 90%, borde y contador ámbar `74 / 80`); falta (al salir del campo, ámbar, con "Escribe la pregunta para que aparezca al jugar.").
- **Ámbar, no rojo:** la persona no ha terminado, no se equivocó.
- **Opciones con correcta:** botón ✓ de 44 px (`aria-pressed`) en lugar de casilla; la opción correcta lleva un fondo verde suave; "+ Agregar opción (3 de 6)".
- **Verdadero / Falso y tamaño:** controles segmentados con `role="radiogroup"`.
- **Interruptores** (`role="switch"`) para diagonal y al revés.
- **Imagen:** cuatro estados.
  - Vacío: "Agregar imagen · o arrástrala aquí".
  - Ajustando: "Ajustando imagen…".
  - Con imagen: Cambiar / Quitar.
  - Error: "Elegir otro archivo".
  - **[NUEVO opcional]** Campo "Descripción de la imagen" (texto alternativo).
- **Carta / pareja:** miniatura de 64 px dentro de la fila.
- **Lista de palabras** como etiquetas:
  - Enter o pegar varias (coma o salto de línea).
  - Una palabra que no cabe se marca en ámbar con el motivo y la solución ("Usa 12×12").
- **Bloque incompleto:**
  - El bloque lleva borde ámbar y la etiqueta "Incompleta · no aparece al jugar".
  - Arriba de la lista y junto a "Jugar" va el resumen "N preguntas incompletas no aparecerán al jugar · Ir a la primera".

---

## 6. Carga masiva de imágenes (`Memorama-masivo.html`) [NUEVO]

Aplica a Memorama y Relacionar.

- **Zona de soltar** sobre la lista, con el botón **"Elegir varias imágenes"** (`<input type="file" multiple accept="image/*">`). También se puede pegar (Ctrl+V). En el celular, la selección múltiple de la galería reemplaza el arrastre.
- **Al arrastrar sobre la página:** capa completa "Suelta para agregar N imágenes · caben M más".
- **Casilla "Usar el nombre de cada archivo como texto de la segunda carta"** (marcada por defecto): `vaca.jpg` → `vaca` (sin extensión; guiones y guiones bajos pasan a espacios).
- **Ajuste en el navegador, en serie**, con una barra "Ajustando imágenes… 4 de 9" y una lista por archivo. Se puede seguir editando mientras tanto.
- **Orden:** el de los archivos (por nombre).
- **Resultado:**
  - Éxito: "Se agregaron 9 parejas. Revisa los textos de la segunda carta." Las parejas nuevas se resaltan con borde verde.
  - Si excede el límite: "Se agregaron 10 de 13 imágenes: el memorama admite hasta 12 parejas." + la lista de lo que quedó fuera y el motivo.
  - Cada archivo ilegible se reporta por nombre y no detiene a los demás.

---

## 7. Límites (`Limites.html`, `tokens/limits.ts`) [NUEVO]

- **Indicador** en el encabezado de la lista: "6 de 12 parejas" + barra.
  - Normal (tinta).
  - Cerca, desde el 80% ("Quedan 2", ámbar).
  - Lleno ("Máximo", rojo); el botón de agregar se desactiva con su razón.
- **Límite que depende de otra opción** (sopa de letras): el indicador ofrece la solución ("cambia a 12×12").
- **Peso de las imágenes:** se muestra solo si hay imágenes ("Imágenes: 1.4 MB de 4 MB").
- **Al importar o soltar:** se agrega hasta el límite y se informa exactamente qué quedó fuera.
- **Son valores para empezar:** viven en `limits.ts` para ajustarlos después.

---

## 8. Textos que cambian (agregar a i18n ES/EN)

| Clave sugerida | ES | EN |
|---|---|---|
| home.hero.title | Crea una actividad para tu clase en minutos. ¡Ta‑da! | Make an activity for your class in minutes. Ta‑da! |
| home.types.title | ¿Qué vas a crear? | What will you make? |
| home.firstTime.title | ¿Primera vez? | First time? |
| export.offline | Para jugar sin internet | Play without internet |
| export.offline.hint | Un archivo que se abre con doble clic. | A file that opens with a double click. |
| export.editable | Copia editable | Editable copy |
| export.editable.hint | Para respaldarla o dársela a otra persona. | To back it up or give it to someone else. |
| export.embed | Insertar en tu sitio | Embed on your site |
| activities.import | Abrir una copia editable | Open an editable copy |
| activities.create | Crear actividad | Create activity |
| activities.delete.note | Si quieres conservar una copia, descárgala antes desde el Editor. | To keep a copy, download it from the Editor first. |
| player.correct.sub | ¡Muy bien, sigue así! | Great, keep going! |
| player.wrong.sub | La respuesta correcta está marcada. | The correct answer is marked. |
| player.final.title | ¡Lo lograste! | You did it! |
| player.pairs | Parejas: {n} de {total} | Pairs: {n} of {total} |
| player.group.placeHere | Toca para colocar aquí | Tap to place here |
| player.group.placeAll | Coloca todos para comprobar. | Place them all to check. |
| print.answers.label | Hoja de respuestas · solo para el docente | Answer sheet · teacher only |
| print.footer | Hecho con Tada | Made with Tada |
| editor.incomplete | Incompleta · no aparece al jugar | Incomplete · won't appear when playing |
| editor.incomplete.summary | {n} elementos incompletos no aparecerán al jugar. | {n} incomplete items won't appear when playing. |
| limits.full | Llegaste al máximo de {max} {items} | You reached the maximum of {max} {items} |
| bulk.drop | Arrastra aquí varias imágenes | Drag several images here |
| bulk.choose | Elegir varias imágenes | Choose several images |
| bulk.useFilename | Usar el nombre de cada archivo como texto de la segunda carta | Use each file name as the second card's text |
| save.retrying | No se pudo guardar · reintentando en {s} s | Couldn't save · retrying in {s} s |
| save.offline | Sin conexión. Se guarda en este dispositivo y se sube cuando vuelva el internet. | Offline. Saved on this device and uploaded when you're back online. |

---

## 9. Orden de implementación sugerido

Cada fase termina con algo visible. Revisar tras cada una.

1. **Base:** tokens (`app.css`, `player.css`), fuentes, `TypeIcon`, logo y encabezado común.
2. **Reproductor:** estilo Bloques en los 7 tipos + temas + pantalla final. *Al cerrar la fase: medir que cada reproductor siga bajo 150 KB.*
3. **Inicio.**
4. **Editor:** barra superior, panel Compartir, datos generales compactos, muestras de tema, filas compactas.
5. **Mis actividades:** menú ⋯, confirmación de borrado, estado vacío.
6. **Estados:** `useRequest`, `useAutosave` con reintentos, avisos breves, esqueletos.
7. **Campos y límites:** `limits.ts`, indicador, incompletos, lista de palabras como etiquetas.
8. **Carga masiva** de imágenes (Memorama y Relacionar).
9. **Imprimir e Iniciar sesión.**
