# Ludix — Inventario de funcionalidades

Documento de referencia del producto. Describe **qué hace** el sistema hoy,
pantalla por pantalla y actividad por actividad, con sus textos, estados y
reglas. No describe cómo está programado.

Los textos entre comillas son los que muestra la interfaz en español. La
interfaz también está completa en inglés. Donde un texto incluye un dato que
cambia (un número, un título, un correo), aquí aparece como N, X, Y o entre
paréntesis.

Sitio en producción: https://ludix.mx

---

## 1. Contexto

### Qué es

Ludix es una herramienta web gratuita y de código abierto para crear
actividades educativas interactivas. Quien la usa escribe el contenido
(preguntas, palabras, parejas), y la herramienta lo convierte en una actividad
que se puede jugar en pantalla, imprimir como hoja de trabajo, descargar como
un archivo que funciona sin internet, o compartir con un enlace.

Ludix nace de la unión entre lo lúdico (aprender disfrutando, sin fricciones)
y la X como símbolo de intercambio, conexión y conocimiento abierto.

### A quién va dirigido

- **Quien crea:** docentes de educación básica y media, principalmente. No
  son personas técnicas. Preparan material para su clase, muchas veces con
  poco tiempo, desde una laptop o un celular. También madres, padres, tutores
  y talleristas.
- **Quien juega:** estudiantes, desde niñas y niños que apenas leen hasta
  adolescentes. Juegan en el celular, en una tableta, en la computadora del
  aula o en un proyector frente al grupo. A veces sin internet.

Son dos públicos con necesidades distintas, y el sistema tiene dos mitades que
les corresponden: la **aplicación** (crear, organizar, exportar) y el
**reproductor** (lo que ve quien juega). Cada mitad tiene su propio estilo
visual: sobrio la aplicación, de bloques grandes el reproductor.

### Principios del producto

- **Gratis y sin límites de funciones.** No hay planes de pago ni anuncios.
- **Funciona sin cuenta.** Se puede crear, jugar, imprimir y exportar sin
  registrarse. La cuenta solo agrega guardar en la nube y compartir con enlace.
- **Lo que creas es tuyo.** Las actividades exportadas son archivos propios.
- **Sin jerga.** La interfaz debe entenderse sin conocimientos técnicos.
- **Nunca se impide guardar.** Lo que está incompleto se marca y se deja fuera
  al jugar; los límites solo impiden agregar más.

### Plataforma e idiomas

- Aplicación web, usable en celular, tableta y escritorio.
- Interfaz en español e inglés. El idioma se elige con un selector y se
  recuerda.
- Las actividades las escribe su autor en español, en inglés o en ambos.

---

## 2. Mapa del sistema

| Pantalla        | Dirección     | Para qué sirve                                         | Quién la ve |
| --------------- | ------------- | ------------------------------------------------------ | ----------- |
| Inicio          | `/`           | Presenta el proyecto y permite crear una actividad     | Todos       |
| Mis actividades | `/activities` | Lista, abre, imprime, borra e importa actividades      | Quien crea  |
| Editor          | `/edit/:id`   | Escribe la actividad, con vista previa en vivo         | Quien crea  |
| Jugar           | `/play/:id`   | Juega una actividad, propia o compartida               | Todos       |
| Insertar        | `/embed/:id`  | Solo la actividad, para mostrarla dentro de otro sitio | Quien juega |
| Imprimir        | `/print/:id`  | Hoja de trabajo para papel                             | Quien crea  |
| Iniciar sesión  | `/login`      | Entrar con un enlace enviado por correo                | Quien crea  |

Una dirección desconocida lleva al Inicio.

### Elementos presentes en todas las pantallas (menos Insertar)

**Encabezado**

- El logotipo y el nombre "Ludix", que llevan al Inicio.
- Enlace "Mis actividades".
- "Iniciar sesión", o "Cerrar sesión" si hay una sesión abierta. Solo aparece
  si la instalación tiene cuentas activadas. Al cerrar sesión se vuelve al
  Inicio.
- Selector de idioma de la interfaz: un control de dos posiciones, "ES" y
  "EN".
- Enlace oculto "Saltar al contenido", visible al navegar con teclado.

El enlace de la pantalla en la que se está queda resaltado. En pantallas
angostas los elementos del encabezado pasan a una segunda línea.

**Pie de página**

- "Software libre bajo licencia AGPL-3.0."
- Enlace "Ver el código en GitHub".

**Título de la pestaña del navegador:** nombre de la pantalla seguido de
"· Ludix" (por ejemplo, "Mis actividades · Ludix"). El Inicio muestra solo
"Ludix".

**Avisos breves.** Algunos resultados se anuncian con un aviso que aparece
abajo, sobre la página (abajo al centro en el celular, abajo a la izquierda en
pantallas más anchas). Los de éxito desaparecen solos a los 4 segundos. Los de
error se quedan hasta cerrarlos con el botón "Cerrar aviso" y, cuando la
acción se puede repetir, traen el botón "Reintentar".

**Ancho.** El contenido va centrado con un ancho máximo de 1120 px; el Editor
usa hasta 1360 px.

Al imprimir, el encabezado, el pie y los avisos no salen en el papel.

---

## 3. Pantallas

### 3.1 Inicio

Es el punto de partida para crear. La explicación del proyecto queda resumida
al final y se despliega solo si se pide.

1. **Presentación**
   - Etiqueta: "Gratis · Sin cuenta · Sin límites".
   - Título: "Crea una actividad para tu clase en minutos." y, en una segunda
     línea con el color de la marca, "Aprender jugando.".
   - Texto: "Ludix: donde el aprendizaje lúdico se encuentra con el
     conocimiento libre. Escribe tus preguntas y conviértelas en un juego para
     pantalla, papel o sin internet."
   - A un lado, un dibujo decorativo de una pregunta a medio jugar. No es
     interactivo y no se muestra en pantallas angostas.
2. **"¿Qué vas a crear?"**: siete tarjetas, una por tipo. Cada una tiene el
   ícono del tipo sobre un recuadro de color, el nombre, una línea de
   descripción y "Crear" con una flecha.
   - Toda la tarjeta es el botón: al tocarla se crea una actividad nueva de
     ese tipo, en el idioma en que esté la interfaz, y se abre directamente en
     el Editor.
   - Si no se puede crear (por ejemplo, con cuenta y sin conexión), aparece
     el aviso "No se pudo crear la actividad." con "Reintentar". Lo mismo
     pasa al crear desde Mis actividades.
   - Existe una etiqueta "Próximamente" para tipos aún no disponibles; hoy
     ningún tipo la usa.
   - Una octava tarjeta, oscura, titulada "¿Primera vez?", con tres pasos
     numerados:
     1. "Elige un tipo y escribe, o pega desde tu hoja de cálculo."
     2. "Pruébala en la vista previa."
     3. "Juégala, imprímela o compártela."
3. **Resumen del proyecto**: una franja con cuatro puntos marcados con una
   palomita ("Gratis y sin límites.", "Sin cuenta obligatoria.", "Lo que creas
   es tuyo.", "Código abierto.") y el botón "Por qué existe Ludix", que
   despliega debajo el origen del nombre y la explicación de cada punto, y los
   vuelve a plegar.

Los siete tipos, con el texto de su tarjeta:

| Tipo              | Descripción en la tarjeta                                       |
| ----------------- | --------------------------------------------------------------- |
| Opción múltiple   | Preguntas con varias opciones y una o más respuestas correctas. |
| Falso o verdadero | Afirmaciones para decidir si son ciertas o falsas.              |
| Relacionar        | Une cada imagen con la palabra que le corresponde.              |
| Memorama          | Encuentra las parejas de cartas iguales.                        |
| Agrupar           | Arrastra cada elemento a su categoría.                          |
| Sopa de letras    | Encuentra las palabras escondidas en la cuadrícula.             |
| Crucigrama        | Completa la cuadrícula a partir de las pistas.                  |

### 3.2 Mis actividades

Lista de las actividades guardadas, de la más reciente a la más antigua.

**Cabecera**

- Título "Mis actividades".
- Debajo, dónde están guardadas:
  - Sin sesión: "Se guardan en este navegador." y, si la instalación tiene
    cuentas, el enlace "Inicia sesión para verlas también en otros
    dispositivos."
  - Con sesión: "Guardadas en tu cuenta (correo)."
- Dos botones, que no aparecen cuando la lista está vacía (el estado vacío
  ofrece lo mismo con sus propias palabras):
  - "Abrir una copia editable": abre un selector de archivo; la actividad del
    archivo se agrega como copia nueva y se abre en el Editor.
  - "Crear actividad": lleva al Inicio, donde se elige el tipo.

**Cada actividad es una fila con:**

- El ícono del tipo.
- El título (o "Sin título") y, debajo, el nombre del tipo y la fecha, por
  ejemplo "Editada el 13 nov 2026". Tocar esta zona abre la actividad en el
  Editor.
- El botón "Jugar".
- Un botón de tres puntos que abre un menú con "Editar", "Imprimir" y,
  separado por una línea y en rojo, "Borrar". El menú se recorre con las
  flechas del teclado, se cierra con Escape o al tocar fuera.

**Borrar** abre un cuadro de confirmación sobre la página:

- Título: "¿Borrar «título»?"
- Texto: "Esta acción no se puede deshacer." "Si quieres conservar una copia,
  descárgala antes desde el Editor."
- Botones "Cancelar" (donde empieza el foco) y "Sí, borrar" (rojo). Escape o
  tocar fuera del cuadro equivale a cancelar.
- Mientras se borra, los dos botones esperan. Si falla, el cuadro sigue
  abierto con "No se pudo borrar. La actividad sigue en tu lista; inténtalo de
  nuevo."

**Aviso de actividades en el dispositivo** (solo con sesión, si quedaron
actividades guardadas en el navegador antes de entrar):

- "Tienes N actividades guardadas solo en este dispositivo." con el botón
  "Pasarlas a mi cuenta", que mientras trabaja dice "Pasando…".
- Si pasan todas, un aviso breve: "Se pasaron N actividades a tu cuenta."
- Si pasan solo algunas: "Se pasaron X de Y. Las N que faltan siguen en este
  dispositivo."
- Si no pasa ninguna: "No se pudo pasar ninguna. Todas siguen en este
  dispositivo."
- Si la cuenta ya tiene la misma actividad con una edición igual o más
  reciente, se conserva la de la cuenta.

**Estado vacío** (un recuadro de borde punteado con un dibujo decorativo)

- "Todavía no has creado ninguna actividad."
- "Tu primera actividad está a unos minutos. Elige un tipo para empezar:"
- Siete botones, uno por tipo, con su ícono y su nombre. Cada uno crea la
  actividad y la abre en el Editor, sin pasar por el Inicio.
- "¿Te pasaron una copia editable? Ábrela aquí": abre el selector de archivo.

**Otros estados**

- Cargando: si la espera se nota, se dibujan tres filas grises con la forma de
  la lista. Una carga rápida no muestra nada.
- Error al cargar: un recuadro con "No se pudieron cargar tus actividades.",
  "Revisa tu conexión a internet." "Tus actividades no se perdieron." y los
  botones "Reintentar" e "Ir al inicio". Si vuelve a fallar, el consejo cambia
  a "Sigue sin responder. Si sigue fallando, intenta en unos minutos." Cuando
  un reintento funciona, un aviso breve dice "Listo: se cargaron N
  actividades."
- El archivo no es una copia de Ludix: "Este archivo no es una copia de Ludix.
  Elige el archivo que descargaste con «Copia editable»." con el botón "Elegir
  otro archivo".
- El archivo es válido pero no se pudo guardar: "No se pudo guardar la copia.
  No se agregó nada." con el botón "Reintentar", que no pide el archivo otra
  vez.

### 3.3 Editor

Es la pantalla central. A la izquierda se escribe; a la derecha se ve la
actividad tal como se jugará. Todo lo que afecta a la actividad entera
(imprimir, compartir, descargar, jugar) está en una barra arriba.

**A. Barra superior**

Se queda fija arriba al desplazarse (en pantallas angostas se desplaza con la
página). De izquierda a derecha:

- Una flecha con "Mis actividades".
- El ícono del tipo, el título de la actividad (o "Sin título") y, debajo, el
  nombre del tipo y el estado del guardado.
- "Imprimir".
- "Compartir", que abre el panel descrito en B.
- Si hay elementos incompletos, un botón ámbar con la cuenta ("1 incompleto",
  "N incompletos"). Lleva al primero. Ver "Elementos incompletos" más abajo.
- El botón principal "Jugar".

No existe un botón "Guardar": todo se guarda solo, poco después de dejar de
escribir. El estado del guardado dice una de estas cosas:

| Estado                                     | Cuándo                                                          |
| ------------------------------------------ | --------------------------------------------------------------- |
| "Guardando…"                               | Hay un cambio esperando o en camino                             |
| "Guardado" (con una palomita)              | Todo está guardado                                              |
| "No se pudo guardar · reintentando en N s" | Falló; se reintenta solo (ver sección 7)                        |
| "No se pudo guardar"                       | Se agotaron los reintentos automáticos                          |
| "Sin conexión"                             | Con cuenta y sin internet; se sigue guardando en el dispositivo |

Cuando se agotan los reintentos aparece además una franja roja bajo la barra,
con el botón "Reintentar" y uno de estos textos:

- Con cuenta: "No se pudo guardar. Tus cambios siguen en este dispositivo."
- Sin cuenta: "No se pudo guardar. Tus cambios siguen en esta pestaña: no la
  cierres."

Sin conexión, la franja es ámbar: "Sin conexión. Se guarda en este dispositivo
y se sube cuando vuelva el internet."

Si se intenta cerrar la pestaña con cambios sin guardar, el navegador pregunta
antes de cerrar.

**B. Panel "Compartir"**

Un panel flotante bajo la barra, con el título "Compartir" y un botón
"Cerrar". También se cierra con Escape o al tocar fuera. Lo que se haya
escrito dentro se conserva al cerrarlo. Tiene dos partes.

_"Con un enlace"_ (solo si la instalación tiene cuentas)

- Sin sesión: "Para compartir con un enlace necesitas una cuenta." y el
  enlace "Iniciar sesión".
- Con sesión: una casilla "Cualquier persona con el enlace puede jugar". Al
  activarla aparecen:
  - "Enlace para jugar", con "Copiar enlace".
  - "Código para insertarla en otra página", con "Copiar código".
  - Al copiar, el botón dice "Copiado" unos segundos.
- Si no se pudo cambiar: "No se pudo cambiar. Inténtalo de nuevo.", y la
  casilla vuelve a mostrar lo que realmente está guardado.
- Si no se pudo consultar el estado actual: "No se pudo consultar si está
  compartida." con "Reintentar"; la casilla espera hasta saberlo.

_"Descargar"_: tres filas, cada una con un ícono, un nombre, una línea de
explicación y un botón.

| Fila                      | Explicación                                  | Botón        | Qué hace                                                             |
| ------------------------- | -------------------------------------------- | ------------ | -------------------------------------------------------------------- |
| "Para jugar sin internet" | "Un archivo que se abre con doble clic."     | "Descargar"  | Baja un archivo con la actividad completa, que funciona sin internet |
| "Copia editable"          | "Para respaldarla o dársela a otra persona." | "Descargar"  | Baja una copia que se puede volver a abrir desde Mis actividades     |
| "Insertar en tu sitio"    | "Para un blog o plataforma escolar."         | "Ver código" | Despliega la ayuda para quien sube el archivo descargado a su sitio  |

- Mientras se prepara un archivo, su botón dice "Generando…".
- Si falla, un aviso breve: "No se pudo generar el archivo. La actividad no
  cambió.", con "Reintentar".
- "Ver código" despliega: la explicación "Descarga el HTML y súbelo a tu sitio
  web o plataforma. Luego pega aquí la dirección donde quedó para obtener el
  código que lo inserta en otra página.", el campo "Dirección del archivo que
  subiste", el campo "Código" y el botón "Copiar código" (confirma con
  "Copiado").

**C. Zona de trabajo**: dos partes, edición y vista previa.

- En pantallas anchas se ven lado a lado; la vista previa se queda fija al
  desplazarse, bajo el rótulo "Vista previa" seguido de "así lo verá quien
  juegue".
- En pantallas angostas se ve una a la vez, con un control de dos posiciones:
  "Editar" y "Vista previa".

**C1. Datos generales** (una tarjeta, igual para todos los tipos)

- "Título": un campo grande (ejemplo: "Por ejemplo: Capitales de Europa").
- "Instrucciones (opcional)": texto de varias líneas (ejemplo: "Lo que debe
  hacer quien juegue").
- "Idiomas": dos botones, "Español" e "English". El que está activo se ve
  oscuro con una palomita; el otro, claro con un signo de más. Siempre queda
  al menos uno.
- "Tema": cinco muestras de color, una por tema (sección 6). La elegida lleva
  una palomita y un marco, y su nombre se escribe junto al rótulo (por
  ejemplo, "Clásico").
- Si la actividad tiene los dos idiomas, aparece "Idioma que estás
  escribiendo", con un control para elegir en cuál se escribe. Todo lo que se
  escribe abajo corresponde a ese idioma.

**C2. Contenido del tipo de actividad**: distinto para cada tipo (sección 4).
Todos comparten el mismo patrón, una **lista de bloques**:

- Un encabezado con el nombre de la lista ("Preguntas", "Parejas",
  "Palabras"…) y el botón "Pegar desde una hoja de cálculo" (ver C3).
- El **indicador del límite**: cuántos hay y cuántos caben (ver "Límites" más
  abajo).
- Una fila por bloque, numerada, con sus campos y un botón con un bote de
  basura para quitarla.
- Al final, un botón ancho para agregar otro ("+ Agregar pregunta", "+ Agregar
  pareja"…).

La Sopa de letras no usa filas: sus palabras se escriben como etiquetas (ver
4.6).

**C3. "Pegar desde una hoja de cálculo"** (se despliega dentro de la lista)

- Explicación: "Copia las celdas de tu hoja de cálculo y pégalas aquí, o
  elige un archivo CSV. Cada fila agrega un elemento a la actividad."
- "Columnas:" seguido del orden esperado para ese tipo.
- Un área de texto "Filas", con un ejemplo como texto de ayuda.
- Enlace "Elegir un archivo CSV".
- Casilla "La primera fila son encabezados".
- Botón "Importar filas".
- Resultado: "Se agregó 1 elemento." o "Se agregaron N elementos." (o "No se
  agregó nada."). Si aplica, "Se omitieron N filas incompletas." y "No
  cupieron N filas porque la actividad llegó a su máximo: (nombres).", que
  nombra las filas que quedaron fuera.
- Los bloques vacíos con los que empieza una actividad nueva se reemplazan por
  lo importado.
- Lo que se pegó se conserva aunque se pliegue el panel.

**C4. Vista previa**: la actividad tal como la verá quien juegue, y se puede
jugar ahí mismo. Refleja cada cambio al instante. Se reinicia cuando se
agregan o quitan elementos, no al corregir un texto.

**Límites**

Cada lista tiene un máximo (los valores están en la sección 7). El indicador
muestra:

- A la izquierda, la cuenta: "6 de 12 parejas".
- A la derecha, lo que queda: "Caben N más"; cuando se llega al 80 % del
  máximo, "Quedan N" en ámbar; al llegar al máximo, "Máximo" en rojo.
- Una barra que se llena con el mismo color.

Al llegar al máximo, el botón de agregar se desactiva y dice "Llegaste al
máximo de 12 parejas" (con el número y el nombre que correspondan). Un límite
solo impide agregar: una actividad que ya lo supera (hecha antes, o abierta
desde una copia) se abre, se guarda y se juega completa, y el indicador
explica "Ya hay más de 12 parejas. Se conservan todos; solo no se pueden
agregar más."

**Campos de texto**

- Cada campo tiene un máximo de caracteres (sección 7) y no admite más.
- Cuando el texto llega al 90 % del máximo, bajo el campo aparece un contador
  en ámbar, por ejemplo "72 / 80".
- Algunos campos avisan si se dejan vacíos, pero solo después de haber pasado
  por ellos: por ejemplo "Falta la pista: al jugar aparecerá vacía." Un
  texto escrito en el otro idioma de la actividad cuenta como escrito.

**Elementos incompletos**

Un elemento que se empezó a escribir pero al que le falta algo para poder
jugarse se marca como incompleto. La regla es la misma que usa el reproductor,
así que lo marcado es exactamente lo que no aparecerá.

- El bloque lleva borde ámbar y la etiqueta "Incompleta · no aparece al
  jugar", con la explicación de lo que le falta.
- Sobre la lista: "N elementos incompletos no aparecerán al jugar." con el
  botón "Ir a la primera".
- En la barra superior, junto a "Jugar": el botón "N incompletos".
- Los bloques que nadie ha tocado (como los vacíos de una actividad nueva) no
  se marcan.

Qué cuenta como incompleto, por tipo:

| Tipo              | Se marca cuando…                                                                                            |
| ----------------- | ----------------------------------------------------------------------------------------------------------- |
| Relacionar        | A la pareja le falta el elemento (texto o imagen) o el texto de su pareja                                   |
| Memorama          | A la pareja le falta la carta 1 (texto o imagen)                                                            |
| Agrupar           | Al elemento le faltan texto e imagen                                                                        |
| Sopa de letras    | La palabra no quedó dentro de la cuadrícula                                                                 |
| Crucigrama        | La palabra no tiene respuesta, o no se pudo cruzar con las demás                                            |
| Opción múltiple   | A la pregunta le falta el texto y la imagen, o tiene menos de dos opciones escritas                         |
| Falso o verdadero | Nunca: una afirmación empezada siempre tiene texto o imagen. Las vacías no se marcan y no aparecen al jugar |

**Menos elementos que el mínimo del tipo.** Cuando una actividad ya empezada
tiene menos elementos jugables que el mínimo de su tipo, sobre la lista
aparece un aviso ámbar: "Para jugar bien hacen falta al menos 3 parejas; por
ahora hay 1." Es solo un consejo: no impide guardar ni jugar. Los mínimos son
3 parejas en Relacionar, 2 parejas en Memorama, 2 grupos con algún elemento en
Agrupar y 3 palabras en Crucigrama. Los demás tipos no tienen este aviso.

**Imágenes** (donde el tipo las admite)

El campo de imagen tiene cuatro estados:

- **Vacío:** "Agregar imagen" y "o arrástrala aquí". Abre el selector de
  archivos del dispositivo (en el celular, también la cámara); también se
  puede soltar un archivo encima.
- **Ajustando:** "Ajustando imagen…" mientras la imagen se reduce.
- **Con imagen:** la imagen, con "Cambiar" y "Quitar".
- **Error:** "No se pudo leer «nombre del archivo». Prueba con un JPG o PNG."
  con el botón "Elegir otro archivo".

Tiene dos presentaciones. En Opción múltiple y Falso o verdadero ocupa una
línea propia bajo el texto. En Relacionar, Memorama y Agrupar es una miniatura
cuadrada al inicio de la fila; tocar la miniatura ("Imagen: cambiar, quitar o
describir") despliega "Cambiar", "Quitar" y la descripción.

La imagen se reduce y comprime sola (como máximo 1024 px por lado); quien crea
no elige tamaño ni formato.

**Descripción de la imagen.** Con una imagen puesta aparece el campo opcional
"Descripción de la imagen", con la ayuda "Opcional. Di qué se ve en la imagen:
la escucha quien usa un lector de pantalla." Admite hasta 120 caracteres y se
escribe por idioma, como los demás textos. Al jugar, es el texto alternativo
de la imagen. Al cambiar o quitar la imagen, su descripción se borra.

**Peso de las imágenes.** Si la actividad tiene imágenes, al final de la zona
de edición aparece un indicador: "Imágenes: X MB de 4 MB" y la cantidad ("N
imágenes"). Al llegar a 4 MB explica: "Las imágenes ya pesan lo máximo
recomendado, así que la actividad tardará en abrir en un celular. Nada se
pierde; puedes quitar o cambiar alguna." Es solo un aviso: no impide agregar
más imágenes.

**Agregar varias imágenes** (solo en Memorama y Relacionar)

Sobre la lista de parejas hay una zona para subir muchas imágenes de una vez.
Cada imagen se convierte en una pareja nueva.

- Textos de la zona: "Arrastra aquí varias imágenes", "Cada imagen se
  convierte en una pareja." seguido de lo que cabe ("Caben N más"), el botón
  "Elegir varias imágenes" y "También puedes pegarlas (Ctrl + V). En el
  celular, elige varias de tu galería."
- Tres maneras de agregarlas: con el botón, soltando los archivos en cualquier
  parte de la página, o pegándolas. Al arrastrar archivos sobre la página, toda
  la pantalla se cubre con "Suelta para agregar N imágenes" (o "Suelta para
  agregar las imágenes") y "Cada imagen será una pareja nueva".
- Una casilla, activada de inicio, decide qué texto recibe la pareja:
  - Memorama: "Usar el nombre de cada archivo como texto de la segunda carta".
    La imagen queda en la carta 1.
  - Relacionar: "Usar el nombre de cada archivo como texto de su pareja". La
    imagen queda en el elemento.
  - En ambos, con el ejemplo "(«vaca.jpg» → «vaca»)": se quita la extensión, y
    los guiones y guiones bajos se vuelven espacios.
- Las imágenes se agregan en orden de nombre de archivo, una por una.
  Mientras tanto se ve "Agregando imágenes…", "Se ajustan solas para que la
  actividad pese poco.", el avance "Ajustando imágenes… 2 de 5" con una barra,
  "Puedes seguir editando" y la lista de archivos con su estado.
- Las parejas vacías con las que empieza la actividad se reemplazan.
- Las parejas recién agregadas llevan borde verde y la etiqueta "Nueva" hasta
  que se cierra el resultado con "Entendido".
- Resultado, si entraron todas: "Se agregaron N parejas." seguido de "Revisa
  los textos de la segunda carta." (Memorama) o "Revisa el texto de cada
  pareja." (Relacionar). En Memorama agrega: "Si prefieres dos cartas iguales,
  borra el texto de la carta 2."
- Si no entraron todas: "Se agregaron X de Y imágenes: el memorama admite
  hasta 12 parejas." o "Se agregaron X de Y imágenes: la actividad de
  relacionar admite hasta 8 parejas." cuando se llegó al máximo; "Se agregaron
  X de Y imágenes." cuando alguna no se pudo leer; o "No se agregó ninguna
  imagen." Debajo,
  la lista "No se agregaron:" con el motivo de cada archivo: "(nombre): no
  cupo." o "(nombre): no se pudo leer. Prueba con un JPG o PNG."

**Estados del Editor**

- Cargando: si la espera se nota, se dibuja en gris la forma del Editor.
- Error al abrir: "No se pudo abrir esta actividad.", "Revisa tu conexión a
  internet." "Sigue guardada: nada se perdió.", con "Reintentar" y el enlace
  "Mis actividades".
- No encontrada: "No encontramos esta actividad en este dispositivo." y el
  enlace "Mis actividades".

### 3.4 Jugar

Muestra la actividad en el reproductor (sección 5), centrada, dentro de una
tarjeta del ancho del reproductor.

- Si quien la abre es su autor, ve arriba "← Mis actividades" y "Editar".
- Si es una actividad compartida por otra persona, no ve nada más que la
  actividad, con el encabezado y el pie del sitio.
- Empieza en el idioma de la interfaz si la actividad lo tiene; si no, en el
  primer idioma de la actividad.
- Cargando: si la espera se nota, se dibuja en gris la forma del reproductor.
- No se pudo saber si existe (sin conexión, servidor caído): "No se pudo
  cargar la actividad." con "Reintentar" e "Ir al inicio".
- No existe o ya no está compartida: "Esta actividad ya no está disponible.
  Pide a quien te la compartió un enlace nuevo." e "Ir al inicio". En una
  instalación sin cuentas el texto es "No encontramos esta actividad en este
  dispositivo."

### 3.5 Insertar

Solo el reproductor, sin encabezado, pie ni navegación. Es lo que se ve
dentro de un `<iframe>` en el sitio de otra persona (un blog, una plataforma
escolar). Es la única pantalla que puede mostrarse dentro de otro sitio.

- No disponible: "Esta actividad ya no está disponible. Pide a quien te la
  compartió un enlace nuevo."
- Error al cargar: "No se pudo cargar la actividad." con "Reintentar".

### 3.6 Imprimir

Versión para papel de la actividad, en blanco y negro. En pantalla cada hoja
se ve como una página sobre el fondo, con su sombra.

**Barra de controles** (se ve en pantalla, no sale en el papel; se queda fija
arriba al desplazarse, salvo en pantallas angostas)

- "Volver al Editor".
- Interruptor "Incluir hoja de respuestas" (no aparece en Memorama).
- "Idioma": lista para elegir el idioma de la hoja, solo en actividades
  bilingües.
- La nota "Pensada para blanco y negro" y la cantidad de hojas: "1 página", o
  "2 páginas" con la hoja de respuestas.
- Enlace "Jugar".
- Botón principal "Imprimir", que abre el diálogo de impresión del navegador.

**La hoja**

- Una franja superior con el ícono y el nombre del tipo de actividad a la
  izquierda y "Ludix" a la derecha, sobre una línea gruesa.
- Título e instrucciones de la actividad.
- Una línea "Nombre" y otra "Fecha", para llenar a mano.
- El contenido, según el tipo (sección 4).
- Un pie con "Hecho con Ludix" y el número de hoja.
- La hoja de respuestas va en una página aparte. Su franja dice "Hoja de
  respuestas · solo para el docente" y su título es "título — Respuestas".
- Los textos de la hoja salen en el idioma elegido para imprimir, no en el de
  la interfaz.
- Las líneas y recuadros se dibujan con bordes, no con fondos, para que salgan
  aunque el navegador no imprima fondos.

**Estados:** "Cargando…" mientras se abre; si no se encuentra, "No encontramos
esta actividad en este dispositivo." Si no se pudo cargar (sin conexión,
servidor caído), "No se pudo cargar la actividad." con "Reintentar" y el
enlace a Mis actividades.

### 3.7 Iniciar sesión

Dos paneles lado a lado (uno sobre otro en pantallas angostas).

**Panel del formulario**

- Título "Iniciar sesión" y la explicación: "La cuenta es opcional. Sirve para
  guardar tus actividades en la nube, abrirlas en otros dispositivos y
  compartirlas con un enlace."
- Campo "Correo electrónico" y botón "Enviarme un enlace de acceso". Mientras
  se envía dice "Enviando…".
- Nota: "Sin contraseña: te enviamos un enlace para entrar."
- Botón "Continuar con Google": solo aparece si la instalación lo tiene
  activado.
- Si el envío falla: "No se pudo enviar. Puedes volver a pedirlo en 60 s." El
  correo escrito se conserva y el botón cuenta hacia atrás: "Volver a enviar
  en N s".
- Si falla la entrada con Google: "No se pudo iniciar sesión. Inténtalo de
  nuevo en unos minutos."
- Si la instalación no tiene cuentas: "Las cuentas no están disponibles en
  esta instalación. Todo lo demás funciona sin cuenta."

**Tras enviar**, el panel cambia a "Revisa tu correo", "Enviamos un enlace de
acceso a (correo). Ábrelo en este dispositivo para entrar." y tres pasos:

1. "Abre tu correo en este mismo dispositivo."
2. "Busca el mensaje de Ludix (revisa también la carpeta de spam)."
3. "Toca el enlace y llegarás a Mis actividades."

**Panel de beneficios** (oscuro)

- "Con una cuenta puedes…"
- "Guardar tus actividades en la nube."
- "Abrirlas desde la escuela, la casa o tu celular."
- "Compartirlas con un enlace que tu grupo abre sin cuenta."
- Al pie: "Sin cuenta también puedes crear, jugar, imprimir y descargar."

Al entrar desde el enlace del correo se llega a Mis actividades. Quien ya
tiene la sesión abierta y abre esta pantalla va directo a Mis actividades.

No hay contraseñas, ni registro aparte, ni perfil, ni recuperación de cuenta.

---

## 4. Los siete tipos de actividad

Para cada tipo: qué escribe quien crea, cómo se juega, cómo se imprime y qué
columnas acepta al importar desde una hoja de cálculo. Los máximos de cada
tipo están reunidos en la sección 7.

Textos del reproductor comunes a varios tipos: "Comprobar", "Siguiente",
"Ver resultado", "Volver a jugar", "¡Correcto!", "Incorrecto",
"¡Completado!", "¡Lo lograste!", "Acertaste X de Y", "Errores: N",
"Movimientos: N", "Parejas: X de Y", y el avance "1 de 3". Si la actividad
no tiene contenido que mostrar: "Esta actividad todavía no tiene contenido."

### 4.1 Opción múltiple

**Al crear**

- Lista "Preguntas". Cada pregunta tiene:
  - El texto de la pregunta ("Escribe la pregunta"). Si se deja vacío y no hay
    imagen: "Escribe la pregunta, o agrégale una imagen, para que aparezca al
    jugar."
  - Una imagen opcional, con su descripción.
  - "Opciones · toca ✓ para marcar las correctas": cada opción tiene un botón
    redondo con una palomita, su texto y un botón para quitarla. Al marcarla
    como correcta, el botón y el campo se ponen verdes. Puede haber más de una
    correcta.
  - Una pregunta empezada a la que le falta el texto y la imagen, o que tiene
    menos de dos opciones escritas, se marca como incompleta y dice qué le
    falta ("Escribe al menos dos opciones para que la pregunta aparezca al
    jugar."). No aparece al jugar ni en la hoja impresa.
  - Una opción sin texto no aparece al jugar ni en la hoja impresa; las letras
    (A, B, C…) siguen el orden de las que sí se muestran.
  - Mínimo dos opciones (con dos, el botón de quitar se desactiva) y máximo
    seis.
  - Aviso si ninguna está marcada: "Marca al menos una opción como correcta."
  - "+ Agregar opción", seguido de la cuenta "(3 de 6)". Con seis dice
    "Llegaste al máximo de 6 opciones".
- "+ Agregar pregunta".
- Casilla "Mezclar el orden de preguntas y opciones al jugar".
- Una actividad nueva empieza con una pregunta y dos opciones vacías.

**Al jugar**

- Una pregunta por pantalla. Arriba, el avance ("1 de 3") y una barra de
  segmentos, uno por pregunta: el actual resaltado, y los ya contestados en
  verde o rojo según el resultado.
- La pregunta, su imagen y las opciones como bloques grandes, cada uno con su
  letra (A, B, C…).
- Con una sola respuesta correcta: "Elige una opción." y se elige una. Con
  varias: "Elige todas las opciones correctas." y se marcan varias.
- "Comprobar" se activa al elegir algo. Al comprobar:
  - Las correctas se ponen verdes, con una palomita en lugar de la letra y la
    etiqueta "Correcta".
  - La elegida equivocada se pone roja, con una cruz y la etiqueta "Tu
    respuesta".
  - Aparece una tarjeta con "¡Correcto!" y "¡Muy bien, sigue así!", o con
    "Incorrecto" y "La respuesta correcta está marcada."
  - Con varias correctas, solo cuenta como acierto marcar exactamente todas.
- El botón pasa a "Siguiente", o "Ver resultado" en la última.
- Pantalla final: una medalla, "¡Lo lograste!", "Acertaste X de Y", una fila
  de marcas (palomita o cruz) con el resultado de cada pregunta, y "Volver a
  jugar".
- Una pregunta sin texto se muestra igual, vacía.

**Impresa:** preguntas numeradas, cada opción con una casilla y una letra:
"☐ a) París". Respuestas: la letra y el texto de las correctas.

**Columnas:** pregunta, respuesta correcta, y después las respuestas
incorrectas. Si una fila trae solo la correcta, se agrega una segunda opción
vacía para completarla.

### 4.2 Falso o verdadero

**Al crear**

- Lista "Afirmaciones". Cada una tiene su texto ("Escribe una afirmación"),
  una imagen opcional con su descripción y "La afirmación es:" con un control
  de dos posiciones, "Verdadera" (con palomita) o "Falsa" (con cruz).
- Si el texto se deja vacío y no hay imagen: "Escribe la afirmación, o
  agrégale una imagen, para que aparezca al jugar." Una afirmación así no
  aparece al jugar ni en la hoja impresa.
- "+ Agregar afirmación".
- Casilla "Mezclar el orden de las afirmaciones al jugar".
- Una actividad nueva empieza con una afirmación vacía.

**Al jugar**

- Una afirmación por pantalla, con el avance, la barra de segmentos y la
  imagen.
- Dos bloques grandes lado a lado: "Verdadero" (con palomita) y "Falso" (con
  cruz).
- La respuesta es inmediata, sin botón "Comprobar": el correcto se pone verde
  con palomita y la etiqueta "Correcta"; el elegido equivocado, rojo con cruz
  y "Tu respuesta". Aparece la misma tarjeta de resultado que en Opción
  múltiple.
- "Siguiente" o "Ver resultado". La pantalla final es la misma que en Opción
  múltiple.
- Una afirmación sin texto se muestra igual, vacía.

**Impresa:** afirmaciones numeradas, cada una con "V ☐ F ☐" a la derecha.
Respuestas: V o F por número.

**Columnas:** afirmación, y V o F (también acepta verdadero, falso, sí, no).

### 4.3 Relacionar

**Al crear**

- Lista "Parejas". Cada una tiene dos lados:
  - "Elemento (texto, imagen o ambos)": una miniatura para la imagen y un
    texto (ejemplo: "Por ejemplo: Perro").
  - "Su pareja": solo texto (ejemplo: "Por ejemplo: Dog").
- Una pareja incompleta explica qué le falta: "Escribe el elemento, o agrégale
  una imagen, para que la pareja aparezca al jugar." o "Escribe su pareja para
  que aparezca al jugar."
- La zona para agregar varias imágenes (sección 3.3).
- "+ Agregar pareja". Empieza con dos parejas vacías.

**Al jugar**

- Indicación: "Toca un elemento y después su pareja."
- Dos columnas de bloques: a la izquierda los elementos, en orden; a la
  derecha las parejas, mezcladas.
- Se toca uno de cada lado, en cualquier orden.
  - Si coinciden, los dos quedan en verde con palomita y bloqueados.
  - Si no, los dos se ponen rojos con cruz un instante, aparece "Incorrecto" y
    se suma un error.
  - Si dos parejas tienen el mismo texto de respuesta, cualquiera de las dos
    vale.
- Abajo, dos contadores: "Parejas: X de Y" y "Errores: N".
- Al unir todas: la medalla, "¡Lo lograste!", "¡Completado!" y "Volver a
  jugar".
- No se arrastra ni se dibujan líneas; todo es por toques.
- Las parejas incompletas no aparecen.

**Impresa:** dos columnas; los elementos numerados con un paréntesis vacío, y
las parejas con letras, en orden alfabético. Respuestas: la letra de cada
número.

**Columnas:** elemento y su pareja.

### 4.4 Memorama

**Al crear**

- Aviso: "Cada pareja son dos cartas. Deja la segunda vacía para usar dos
  cartas iguales."
- Lista "Parejas". Cada una tiene "Carta 1" y "Carta 2", y cada carta puede
  llevar texto ("Texto de la carta"), imagen o ambos. Así sirve para cartas
  idénticas o para parejas distintas (una imagen y su nombre, una palabra y su
  traducción).
- Una pareja sin carta 1 explica: "Escribe la carta 1, o agrégale una imagen,
  para que la pareja aparezca al jugar."
- La zona para agregar varias imágenes (sección 3.3).
- "+ Agregar pareja". Empieza con dos parejas vacías.

**Al jugar**

- Indicación: "Voltea dos cartas para encontrar las parejas."
- Cuadrícula de cartas cuadradas boca abajo, que muestran "?".
- Se voltean dos. Si son pareja, quedan boca arriba en verde con palomita. Si
  no, se vuelven a tapar solas tras un instante.
- Dos contadores: "Parejas: X de Y" y "Movimientos: N" (cada par volteado es
  un movimiento).
- Al encontrar todas: la medalla, "¡Lo lograste!", "¡Completado!" y "Volver a
  jugar".
- Las parejas sin carta 1 no aparecen.
- La imagen de una carta usa su descripción como texto alternativo; si no
  tiene, usa el texto de la carta.

**Impresa:** todas las cartas en una cuadrícula con borde punteado, con la
indicación "Recorta las cartas y juega a encontrar las parejas." No tiene
hoja de respuestas.

**Columnas:** primera carta y, opcionalmente, segunda carta.

### 4.5 Agrupar

**Al crear**

- Lista "Grupos". Cada grupo tiene un nombre ("Nombre del grupo") y una lista
  de elementos; cada elemento lleva una miniatura para la imagen, un texto y
  un botón para quitarlo.
- Dos indicadores de límite: uno para los grupos y otro para los elementos,
  que se cuentan entre todos los grupos.
- Avisos: "Falta el nombre del grupo: al jugar aparecerá sin nombre." y
  "Escribe el elemento, o agrégale una imagen, para que aparezca al jugar."
- "+ Agregar elemento" dentro de cada grupo y "+ Agregar grupo" al final.
- Empieza con dos grupos, cada uno con un elemento vacío.

**Al jugar**

- Indicación: "Arrastra cada elemento a su grupo, o tócalo y después toca el
  grupo."
- Arriba, una zona "Por colocar" con la cuenta de lo que falta y todos los
  elementos mezclados. Debajo, una zona por cada grupo, con su nombre.
- Dos maneras de mover, siempre disponibles:
  - Arrastrar el elemento hasta la zona.
  - Tocar el elemento (queda resaltado) y luego tocar la zona. Mientras hay
    uno elegido, las zonas a las que puede ir muestran "Toca para colocar
    aquí".
- Un elemento ya colocado se puede mover a otro grupo o devolver.
- Mientras quede algo por colocar, "Comprobar" está desactivado y se lee
  "Coloca todos para comprobar." Al comprobar, cada elemento muestra una
  palomita en verde o una cruz en rojo, y aparece "Acertaste X de Y".
- "Volver a jugar".
- Los elementos sin texto ni imagen no aparecen.

**Impresa:** todos los elementos en recuadros, en orden alfabético, y debajo
un recuadro grande vacío por grupo para escribirlos. Respuestas: cada grupo
con sus elementos.

**Columnas:** nombre del grupo y elemento.

### 4.6 Sopa de letras

**Al crear**

- "Palabras a encontrar": las palabras se escriben como etiquetas dentro de
  un solo recuadro. Se escribe una ("Escribe y presiona Enter") y se confirma
  con Enter o con una coma. "Puedes pegar varias a la vez, separadas por coma
  o salto de línea." Cada etiqueta tiene un botón para quitarla.
- El máximo de palabras depende del tamaño de la cuadrícula (sección 7). Al
  llegar, el indicador dice "Máximo en 10×10" (con el tamaño elegido), el
  campo deja de admitir texto y, si hay un tamaño mayor, se ofrece: "Para
  agregar más, cambia a 12×12 (hasta 12 palabras)." Las que no cupieron al
  pegar se nombran: "No cupieron N palabras: (palabras)."
- Una palabra que no se jugará tal como se escribió queda en ámbar, con su
  motivo debajo:
  - "«palabra» necesita al menos 2 letras para aparecer al jugar."
  - "«palabra» tiene N letras y no cabe en 10×10, así que la cuadrícula crece.
    Usa 12×12 o una palabra más corta."
  - "«palabra» no cupo en la cuadrícula y no aparece al jugar. Usa 12×12 o
    quita alguna palabra."
- En una tarjeta aparte:
  - "Tamaño": 8×8, 10×10, 12×12, 14×14 o 16×16. Empieza en 10×10.
  - Interruptores "Incluir palabras en diagonal" e "Incluir palabras escritas
    al revés", apagados de inicio.
  - "Generar otra cuadrícula": vuelve a acomodar las mismas palabras.
- La cuadrícula se arma sola y se ve en la vista previa. No se edita letra por
  letra.
- Las palabras se escriben en la cuadrícula en mayúsculas, sin acentos ni
  espacios; la Ñ se conserva.
- La cuadrícula queda guardada: lo que se juega y lo que se imprime es
  siempre el mismo acomodo.

**Al jugar**

- Indicación: "Arrastra sobre una palabra, o toca su primera y su última
  letra."
- Cuadrícula cuadrada de letras, y debajo la lista de palabras.
- Dos maneras de marcar: arrastrar de la primera a la última letra, o tocar
  la primera y luego la última. Con teclado, las flechas mueven entre letras y
  Enter o la barra espaciadora las marcan.
- Mientras se selecciona, las letras se resaltan. Al acertar, quedan marcadas
  y la palabra se marca en la lista. Si no es una palabra, no pasa nada.
- Avance: "Encontradas: X de Y". Al terminar: "¡Completado!", la medalla con
  "¡Lo lograste!" y "Volver a jugar".

**Impresa:** la cuadrícula y la lista de palabras. Respuestas: la misma
cuadrícula con las letras de las palabras sombreadas.

**Columnas:** una palabra por fila.

### 4.7 Crucigrama

**Al crear**

- Lista "Palabras". Cada una tiene "Respuesta" (ejemplo: "Por ejemplo: Luna")
  y "Pista" (ejemplo: "Por ejemplo: Satélite natural de la Tierra").
- Avisos: "Escribe la respuesta para que la palabra aparezca al jugar." y
  "Falta la pista: al jugar aparecerá vacía."
- "+ Agregar palabra". Empieza con tres palabras vacías.
- El crucigrama se arma solo, cruzando las respuestas, y se ve en la vista
  previa. No se acomoda a mano.
- Una palabra que no pudo cruzarse se marca como incompleta, con: "Esta
  palabra no se pudo cruzar con las demás, así que no aparece en el
  crucigrama."

**Al jugar**

- Indicación: "Escribe una letra en cada casilla."
- La cuadrícula, con casillas numeradas donde empieza cada palabra, y debajo
  dos listas de pistas: "Horizontales" y "Verticales". Cada pista muestra su
  número y la cantidad de letras: "4. Brilla con luz propia (8)".
- Tocar una pista lleva a su primera casilla. La palabra activa se resalta en
  la cuadrícula y en la lista.
- Al escribir una letra, el cursor avanza solo a la siguiente casilla. Borrar
  en una casilla vacía retrocede. Las flechas del teclado mueven entre
  casillas.
- Tocar de nuevo una casilla donde se cruzan dos palabras cambia entre
  horizontal y vertical.
- "Comprobar" marca con una cruz las casillas equivocadas o vacías y muestra
  "Incorrecto". Se puede seguir corrigiendo.
- Cuando todo está bien: la medalla, "¡Lo lograste!", "¡Completado!" y "Volver
  a jugar".

**Impresa:** la cuadrícula vacía con sus números y las dos listas de pistas.
Respuestas: la cuadrícula resuelta y, en las listas, la palabra de cada pista.

**Columnas:** respuesta y pista.

---

## 5. El reproductor

Es lo que ve quien juega. Aparece en cuatro lugares y se ve igual en todos: la
vista previa del Editor, la pantalla Jugar, la pantalla Insertar y el archivo
descargado para jugar sin internet.

**Marco común a todos los tipos**

- Selector de idioma, solo en actividades bilingües: un control de dos
  posiciones, "Español" y "English", arriba a la derecha.
- Título de la actividad.
- Instrucciones, si las hay.
- La actividad.

**Estilo de bloques**

- Todo lo que se toca (opciones, cartas, elementos, botones) es un bloque
  grande con borde marcado y la orilla inferior más gruesa.
- Usa la tipografía del sistema, redondeada donde el sistema la ofrece. No
  carga fuentes, imágenes ni íconos de internet.
- Los íconos (palomita, cruz, medalla) son dibujos incluidos en el propio
  reproductor.
- Los colores salen del tema elegido (sección 6).

**Elementos que se repiten entre tipos**

- Texto de ayuda discreto (indicaciones, avance).
- Barra de avance por segmentos (Opción múltiple y Falso o verdadero).
- Contadores (Relacionar y Memorama: parejas y errores o movimientos; Sopa de
  letras: encontradas).
- Botón principal ("Comprobar", "Siguiente", "Volver a jugar").
- Tarjeta de resultado: "¡Correcto!" o "Incorrecto", con un ícono.
- Etiquetas "Correcta" y "Tu respuesta" sobre las opciones ya comprobadas.
- Imagen de apoyo.
- Estados de un bloque: normal, seleccionado, correcto, incorrecto, bloqueado.

**Pantallas finales**

| Tipo                               | Qué muestra al terminar                                                                |
| ---------------------------------- | -------------------------------------------------------------------------------------- |
| Opción múltiple, Falso o verdadero | Pantalla propia: medalla, "¡Lo lograste!", "Acertaste X de Y" y una marca por pregunta |
| Relacionar, Memorama, Crucigrama   | Bajo el tablero: medalla, "¡Lo lograste!" y "¡Completado!"                             |
| Sopa de letras                     | El avance pasa a "¡Completado!" y, bajo la lista, medalla y "¡Lo lograste!"            |
| Agrupar                            | La tarjeta de resultado con "Acertaste X de Y"; no hay medalla                         |

La medalla va acompañada de confeti dibujado, que no se mueve. En todos los
casos el botón final es "Volver a jugar".

**Reglas de comportamiento**

- Acierto y error nunca se distinguen solo por el color: llevan palomita o
  cruz y un texto.
- Todo se puede jugar tocando y con teclado. Arrastrar es siempre opcional.
- No hay tiempo límite, ni vidas, ni sonido, ni animaciones ni transiciones.
- No se guarda el avance: al recargar, la actividad empieza de nuevo.
- No se registran intentos ni puntajes en ningún lado.
- Lo que el Editor marca como incompleto no aparece (sección 3.3).
- Las imágenes llevan como texto alternativo la descripción que escribió quien
  creó la actividad. Sin descripción, la imagen se trata como decorativa,
  salvo en Memorama, donde se usa el texto de la carta.

---

## 6. Temas

Quien crea elige un tema por actividad. El tema cambia solo los colores del
reproductor; no afecta a la aplicación.

| Tema      | Carácter                  | Color de acento       | Fondo                     |
| --------- | ------------------------- | --------------------- | ------------------------- |
| Clásico   | Neutro, el predeterminado | Índigo `#4f46e5`      | Blanco                    |
| Océano    | Fresco                    | Azul `#0369a1`        | Blanco                    |
| Bosque    | Natural                   | Verde oliva `#3f6212` | Blanco                    |
| Atardecer | Cálido                    | Naranja `#c2410c`     | Blanco                    |
| Noche     | Oscuro                    | Lila `#a5b4fc`        | Azul muy oscuro `#0f172a` |

Un tema define estos colores, y solo estos: acento, texto, texto secundario,
borde, fondo, relleno suave, tinte del acento, texto sobre el acento, y para
acierto (verde) y error (rojo): el color, su fondo, el texto sobre ese fondo y
el ícono sobre el color pleno.

- Océano, Bosque y Atardecer cambian solo el acento y su tinte; el resto es
  igual a Clásico.
- Noche tiene sus propios verdes y rojos, porque los de los temas claros no se
  leen sobre fondo oscuro.
- El borde de los bloques se eligió lo bastante oscuro para distinguir un
  bloque del fondo (contraste 3:1).

---

## 7. Funciones que cruzan todo el sistema

**Guardado automático.** No hay botón de guardar. Cada cambio se guarda poco
después de dejar de escribir (algo más de medio segundo), y el Editor siempre
dice en qué estado está. También se guarda al ocultar la pestaña o salir del
Editor.

**Sin cuenta.** Las actividades se guardan en el navegador de ese
dispositivo. No se ven desde otro dispositivo, y se pierden si se borran los
datos del navegador.

**Con cuenta.** Se guardan en la nube y se ven desde cualquier dispositivo.
Al entrar, se ofrece pasar a la cuenta las que estaban en el dispositivo.

**Guardar con cuenta: primero en el navegador.** Con sesión, cada cambio se
escribe primero en una copia dentro del navegador y después se sube a la
cuenta. Así un fallo al subir no pierde nada.

- La copia del navegador se borra en cuanto la subida termina bien.
- Si la pestaña se cierra antes, la copia queda pendiente. Se sube la próxima
  vez que se abre esa actividad en el Editor o que se carga Mis actividades.
- Estas copias pendientes son de cada cuenta: no cuentan como actividades
  guardadas solo en el dispositivo ni se ofrecen en "Pasarlas a mi cuenta", y
  una cuenta no ve las de otra.
- **Qué copia gana.** Se comparan las fechas de la última edición. Si la copia
  pendiente es más reciente que la de la cuenta, se sube. Si la cuenta tiene
  algo igual o más reciente (por ejemplo, se editó después en otro
  dispositivo), gana la cuenta y la copia pendiente se descarta.
- Si no se puede leer la cuenta, el Editor no abre la actividad (muestra el
  error de carga con "Reintentar"): editar la copia sin saber qué tiene la
  cuenta podría pisar trabajo más reciente. La copia se conserva.
- Si la cuenta se puede leer pero no acepta la copia más reciente, el Editor
  abre esa copia y vuelve a intentar guardarla; el estado del guardado dice lo
  que pasa.
- Al borrar una actividad desde Mis actividades se borra también su copia
  pendiente en ese navegador.
- **Actividad borrada desde otro dispositivo.** El borrado gana: los cambios
  que quedaron sin subir no la hacen reaparecer en la cuenta.
  - Si la copia pendiente es de una pestaña ya cerrada, se descarta sin avisar
    la próxima vez que se carga Mis actividades o se intenta abrir esa
    actividad (que ya no se encuentra).
  - Si el Editor la tiene abierta, al siguiente guardado deja de guardar y en
    lugar del Editor muestra "Esta actividad se eliminó desde otro
    dispositivo", con el botón "Recuperar la actividad" y el enlace a Mis
    actividades. Recuperarla la vuelve a guardar en la cuenta tal como estaba
    en pantalla y el Editor sigue; el enlace para compartir que tuviera deja
    de funcionar. Si no se puede, dice "No se pudo recuperar. Revisa tu
    conexión e inténtalo de nuevo."
  - Mientras no se pueda consultar la cuenta, la copia pendiente se conserva.

**Reintentos al guardar.** Si un guardado falla, se reintenta solo tres
veces, esperando 2, 5 y 15 segundos, con el estado "No se pudo guardar ·
reintentando en N s", donde N baja segundo a segundo. Después queda en "No se
pudo guardar" con el botón "Reintentar"; un cambio nuevo también vuelve a
intentarlo. Mientras tanto se sigue intentando cada 30 segundos sin cambiar
el aviso, porque el navegador no siempre avisa que volvió la conexión.
Siempre se guarda el estado actual, no el del intento que falló.

**Sin conexión** (con cuenta). No se intenta subir nada: los cambios se
guardan en el navegador, el estado dice "Sin conexión" y, al volver el
internet, se suben solos.

**Tiempo límite.** Toda petición a la cuenta se da por fallida a los 30
segundos, y cada subida de una actividad también. Así ninguna pantalla se
queda esperando para siempre a un servidor que no contesta.

**Esperas y errores de carga.**

- Una espera de menos de 0,3 segundos no muestra nada. Si dura más, Mis
  actividades, el Editor y Jugar dibujan en gris la forma de lo que va a
  aparecer.
- Cuando algo no se pudo cargar y reintentar puede servir, se muestra un
  recuadro con qué pasó, qué está a salvo y el botón "Reintentar". Al primer
  fallo aconseja "Revisa tu conexión a internet."; desde el segundo, "Sigue
  sin responder. Si sigue fallando, intenta en unos minutos." Mientras
  reintenta, el botón dice "Reintentando…".
- Cuando reintentar no serviría (un archivo que no es una copia de Ludix, una
  imagen ilegible, un enlace que ya no existe), no se ofrece reintentar sino
  otra salida.

**Compartir con un enlace.** Solo con cuenta. La actividad compartida se
puede jugar sin cuenta. Quien la recibe no puede editarla ni ver otras
actividades del autor. Se puede dejar de compartir en cualquier momento.

**Descargar para jugar sin internet.** Un solo archivo con todo adentro,
incluidas las imágenes. Se abre con doble clic, sin internet y sin instalar
nada.

**Copia editable.** Una copia de la actividad en un archivo. Sirve de
respaldo, para pasarla a otro dispositivo sin cuenta, o para dársela a otra
persona que quiera adaptarla. Al abrirla desde Mis actividades se crea una
actividad nueva. No se aceptan archivos de más de 20 MB.

**Insertar en otro sitio.** De dos formas: subiendo el archivo descargado al
sitio propio, o con el código de la actividad compartida.

**Pegar desde una hoja de cálculo.** Disponible en los siete tipos.

**Agregar varias imágenes.** Disponible en Memorama y Relacionar.

**Imprimir.** Disponible en los siete tipos, con hoja de respuestas en seis.

**Actividades bilingües.** Se escribe un idioma a la vez; quien juega cambia
de idioma cuando quiere. La sopa de letras y el crucigrama tienen una
cuadrícula distinta por idioma.

**Límites**

Los máximos solo impiden agregar más desde el Editor, la hoja de cálculo o la
carga de varias imágenes. No se aplican a lo ya guardado.

| Tipo              | Cuántos caben                                           | Caracteres por texto             |
| ----------------- | ------------------------------------------------------- | -------------------------------- |
| Opción múltiple   | 30 preguntas; de 2 a 6 opciones por pregunta            | Pregunta 200, opción 80          |
| Falso o verdadero | 40 afirmaciones                                         | Afirmación 160                   |
| Relacionar        | 8 parejas                                               | Elemento 40, pareja 40           |
| Memorama          | 12 parejas                                              | Carta 24                         |
| Agrupar           | 4 grupos; 24 elementos entre todos los grupos           | Nombre del grupo 30, elemento 30 |
| Sopa de letras    | Según el tamaño (ver abajo); palabras de 2 letras o más | —                                |
| Crucigrama        | 15 palabras                                             | Respuesta 15, pista 100          |

Palabras de la Sopa de letras según el tamaño:

| Tamaño | 8×8 | 10×10 | 12×12 | 14×14 | 16×16 |
| ------ | --- | ----- | ----- | ----- | ----- |
| Máximo | 8   | 10    | 12    | 15    | 18    |

Otros límites:

- Descripción de una imagen: 120 caracteres.
- Peso recomendado de las imágenes de una actividad: 4 MB. Es un aviso, no un
  tope.
- Una imagen se reduce a 1024 px por lado como máximo.
- Sopa de letras: la cuadrícula crece sola si una palabra es más larga que el
  tamaño elegido.
- Una cuenta guarda hasta 500 actividades.
- El indicador de una lista avisa al 80 % del máximo; el contador de un campo
  aparece al 90 %.
- Los máximos de caracteres se aplican al escribir en los campos. Los textos
  que llegan desde una hoja de cálculo o una copia editable no se recortan.

---

## 8. Requisitos que un diseño debe respetar

**De alcance**

- El reproductor es independiente de la aplicación. Vive también dentro de
  archivos descargados que no tienen acceso al resto del sitio, así que no
  puede depender de fuentes, imágenes ni íconos cargados desde internet.
  Todo lo que use debe poder ir dentro del archivo.
- Cada reproductor debe seguir siendo liviano: el límite es 150 KB por tipo, y
  la compilación falla si alguno lo supera. En la última compilación
  registrada pesaban entre 74,6 y 77,4 KB.
- Los colores del reproductor se definen por tema (sección 6). Un diseño
  puede cambiar los temas o agregar más, pero cada elemento debe funcionar en
  todos, incluido el oscuro.
- El reproductor no tiene animaciones ni transiciones. Un acierto o el final
  se celebran con color, ícono y texto.

**De uso**

- Debe funcionar en un celular angosto (320 px) y en un proyector.
- Las zonas que se tocan deben ser cómodas para un dedo, también para niñas
  y niños pequeños: como mínimo 44 px en la aplicación y 56 px en el
  reproductor.
- Navegable con teclado, con el foco siempre visible.
- Acierto y error no pueden depender solo del color.
- El idioma se cambia desde cualquier pantalla.
- La versión impresa es en blanco y negro y debe leerse fotocopiada.

**De datos**

- Nunca se impide guardar. Lo incompleto se marca y se deja fuera al jugar.
- Un límite solo impide agregar: nada de lo ya guardado se recorta ni se
  pierde.
- Lo que el Editor dice que no aparecerá al jugar debe coincidir exactamente
  con lo que el reproductor deja fuera.
- Todo mensaje de error dice qué pasó, qué está a salvo y qué se puede hacer.

**De tono**

- Dos públicos: la aplicación le habla a una persona adulta que trabaja; el
  reproductor, muchas veces, a una niña o un niño.
- Sin jerga técnica. Los botones de descarga ya no nombran formatos de
  archivo. Quedan estos términos: "HTML" en la ayuda de "Insertar en tu
  sitio", "CSV" en la importación desde hoja de cálculo y "JPG o PNG" en los
  errores de imagen.

---

## 9. Cómo se ve hoy y qué límites tiene

Esta sección lista también los límites conocidos del producto. Es una
valoración propia de esta documentación, hecha a partir de lo que se construyó
y se probó; no es una especificación.

**Aspecto**

- Dos estilos: la aplicación, sobria; el reproductor, de bloques grandes.
  Comparten el logotipo y los íconos de los tipos.
- Aplicación: fondo color papel (`#faf8f5`), tarjetas blancas con borde fino y
  esquinas redondeadas, texto y botones principales en un negro cálido
  (`#1c1b1f`).
- Un color de marca, coral (`#e8553d`), reservado al logotipo y a detalles;
  nunca es el color de un botón.
- Dos tipografías en la aplicación: una para títulos (Bricolage Grotesque) y
  otra para el texto (Inter). Se cargan desde internet. El reproductor usa la
  del sistema.
- Rojo para borrar y para errores; ámbar para avisos y elementos incompletos.
- Los tipos de actividad tienen cada uno un ícono dibujado sobre un recuadro
  de color propio. Ya no se usan emojis.
- Sin animaciones ni transiciones en el reproductor.
- Las capturas de `docs/screenshots/` (portada, editor e impresión) muestran
  el aspecto actual.

**Límites conocidos**

De comportamiento:

- Los mínimos por tipo solo se avisan en el Editor: se puede guardar y jugar
  una actividad con menos.
- El peso de las imágenes solo se avisa: se puede pasar de los 4 MB
  recomendados.
- Los textos que llegan desde una hoja de cálculo pueden superar el máximo de
  caracteres de su campo.
- La pantalla Imprimir indica 1 o 2 páginas según haya hoja de respuestas; no
  calcula cuántas hojas ocupará realmente una actividad larga.

Sin verificar:

- La impresión real en papel y el interruptor de la hoja de respuestas sobre
  papel.
- Dispositivos táctiles reales.
- Safari y Firefox.
- Lectores de pantalla.
- Arrastrar o pegar archivos sobre la página para agregar varias imágenes no
  tiene pruebas automáticas.

---

## 10. Lo que no existe

Para no diseñar pantallas que el sistema no tiene:

- Juego en grupo o en tiempo real, salas, códigos de acceso.
- Registro de intentos, puntajes guardados, reportes o estadísticas.
- Galería pública o búsqueda de actividades de otras personas.
- Carpetas, etiquetas, buscador u orden dentro de Mis actividades.
- Duplicar una actividad (solo descargando y abriendo su copia editable).
- Deshacer, historial de versiones o papelera.
- Perfil de usuario, ajustes de cuenta o borrado de cuenta.
- Reordenar preguntas o elementos arrastrándolos en el Editor.
- Texto con formato (negritas, listas), fórmulas, audio o video.
- Temporizador, vidas, sonidos o animaciones en el reproductor.
- Agregar varias imágenes de una vez fuera de Memorama y Relacionar.
- Un tope que impida pasar del peso recomendado de imágenes.
- Elegir qué copia conservar cuando la del navegador y la de la cuenta
  difieren: se decide sola, por fecha.
- Aplicación móvil instalable.
