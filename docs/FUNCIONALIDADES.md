# Tada — Inventario de funcionalidades

Documento de referencia para explorar nuevos diseños. Describe **qué hace** el
sistema hoy, pantalla por pantalla y actividad por actividad, con sus textos,
estados y reglas. No describe cómo está programado.

Los textos entre comillas son los que muestra la interfaz en español. La
interfaz también está completa en inglés.

Sitio en producción: https://creador-recursos-educativos.pages.dev

---

## 1. Contexto

### Qué es

Tada es una herramienta web gratuita y de código abierto para crear
actividades educativas interactivas. Quien la usa escribe el contenido
(preguntas, palabras, parejas), y la herramienta lo convierte en una actividad
que se puede jugar en pantalla, imprimir como hoja de trabajo, descargar como
un archivo que funciona sin internet, o compartir con un enlace.

El nombre tiene doble sentido: en japonés, _tada_ (ただ) significa "gratis";
y "¡ta-da!" es lo que se dice al mostrar algo recién hecho.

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
**reproductor** (lo que ve quien juega).

### Principios del producto

- **Gratis y sin límites de funciones.** No hay planes de pago ni anuncios.
- **Funciona sin cuenta.** Se puede crear, jugar, imprimir y exportar sin
  registrarse. La cuenta solo agrega guardar en la nube y compartir con enlace.
- **Lo que creas es tuyo.** Las actividades exportadas son archivos propios.
- **Sin jerga.** La interfaz debe entenderse sin conocimientos técnicos.

### Plataforma e idiomas

- Aplicación web, usable en celular, tableta y escritorio.
- Interfaz en español e inglés. El idioma se elige con un selector y se
  recuerda. Agregar más idiomas está previsto.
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

- Nombre del proyecto, "Tada", que lleva al Inicio.
- Enlace "Mis actividades".
- "Iniciar sesión", o "Cerrar sesión" si hay una sesión abierta. Solo aparece
  si la instalación tiene cuentas activadas.
- Selector de idioma de la interfaz: dos botones, "ES" y "EN".
- Enlace oculto "Saltar al contenido", visible al navegar con teclado.

**Pie de página**

- "Software libre bajo licencia AGPL-3.0."

**Título de la pestaña del navegador:** nombre de la pantalla seguido de
"· Tada" (por ejemplo, "Mis actividades · Tada").

Al imprimir, el encabezado y el pie no salen en el papel.

---

## 3. Pantallas

### 3.1 Inicio

Cumple dos papeles: punto de partida para crear, y explicación del proyecto.

1. **Presentación**
   - Título: "Crea actividades educativas interactivas".
   - Texto: "Gratis, sin cuenta y sin límites. Crea, juega, imprime y exporta
     tus actividades como un archivo HTML que funciona sin internet."
2. **"Tipos de actividad"**: siete tarjetas, una por tipo. Cada una tiene un
   ícono (hoy un emoji), nombre, una línea de descripción y el botón "Crear".
   - Al tocar "Crear" se crea una actividad nueva de ese tipo, en el idioma en
     que esté la interfaz, y se abre directamente en el Editor.
   - Existe una etiqueta "Próximamente" para tipos aún no disponibles; hoy
     ningún tipo la usa.
3. **"Cómo funciona"**: tres pasos numerados.
   - "Crea": elegir un tipo y escribir, o importar desde una hoja de cálculo.
   - "Juega o imprime": probarla en la vista previa, jugarla o imprimirla.
   - "Comparte": descargarla como HTML, o compartirla con un enlace.
4. **"Por qué existe"**: cuatro puntos (gratis y sin límites; sin cuenta
   obligatoria; lo que creas es tuyo; código abierto) y el enlace
   "Ver el código en GitHub".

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

- **Sin sesión:** muestra las guardadas en ese navegador.
- **Con sesión:** muestra las de la cuenta, con la línea
  "Guardadas en tu cuenta (correo)".

**Elementos**

- Título "Mis actividades".
- Botón "Importar actividad (JSON)": abre un selector de archivo; la
  actividad importada se agrega como copia y se abre en el Editor.
- Cada actividad es una fila con: ícono del tipo, título (o "Sin título"),
  tipo y fecha ("Opción múltiple · Editada el 13 nov 2026"), y cuatro
  acciones: "Jugar", "Editar", "Imprimir" y "Borrar".
- "Borrar" pide confirmación: "¿Borrar «título»? Esta acción no se puede
  deshacer."

**Aviso de actividades en el dispositivo** (solo con sesión, si quedaron
actividades guardadas en el navegador antes de entrar):

- "Tienes N actividades guardadas solo en este dispositivo." con el botón
  "Pasarlas a mi cuenta".

**Estados**

- Cargando: "Cargando…".
- Vacío: "Todavía no has creado ninguna actividad." y el enlace
  "Crear mi primera actividad", que lleva al Inicio.
- Error al cargar: "No se pudieron cargar tus actividades."
- Error al importar: "No se pudo importar el archivo. Debe ser un JSON
  descargado desde esta aplicación."
- Error al pasar a la cuenta: "No se pudieron pasar todas. Las que faltan
  siguen en este dispositivo."

### 3.3 Editor

Es la pantalla central y la más densa. Reúne escribir, previsualizar,
exportar y compartir. De arriba hacia abajo:

**A. Barra superior**

- "← Mis actividades".
- Estado del guardado: "Guardando…", "Guardado" o "No se pudo guardar".
- Enlace "Imprimir".
- Botón principal "Jugar".

No existe un botón "Guardar": todo se guarda solo, poco después de dejar de
escribir.

**B. Exportar** (fila de botones)

- "Descargar HTML": baja un archivo que contiene la actividad completa y
  funciona sin internet, con doble clic.
- "Descargar JSON": baja una copia editable, que se puede volver a importar.
- "Código para insertar": despliega un panel con una explicación, el campo
  "Dirección del archivo que subiste", el código resultante y el botón
  "Copiar código" (confirma con "Copiado"). Sirve para quien sube el HTML a
  su propio sitio.
- Error: "No se pudo generar el archivo. Inténtalo de nuevo."

**C. "Compartir con un enlace"** (solo si la instalación tiene cuentas)

- Sin sesión: "Para compartir con un enlace necesitas una cuenta." y el
  enlace "Iniciar sesión".
- Con sesión: una casilla "Cualquier persona con el enlace puede jugar". Al
  activarla aparecen:
  - "Enlace para jugar", con "Copiar enlace".
  - "Código para insertarla en otra página", con "Copiar código".
- Error: "No se pudo cambiar. Inténtalo de nuevo."

**D. Zona de trabajo**: dos partes, edición y vista previa.

- En pantallas anchas se ven lado a lado; la vista previa se queda fija al
  desplazarse.
- En pantallas angostas se ve una a la vez, con dos pestañas: "Editar" y
  "Vista previa".

**D1. Datos generales** (iguales para todos los tipos)

- "Idiomas": dos casillas, "Español" e "English". Siempre queda al menos uno.
- Si están los dos, aparecen dos pestañas para elegir en cuál se está
  escribiendo. Todo lo que se escribe abajo corresponde a ese idioma.
- "Título" (ejemplo: "Capitales de Europa").
- "Instrucciones (opcional)": texto de varias líneas.
- "Tema": lista con cinco opciones (ver sección 6).

**D2. Contenido del tipo de actividad**: distinto para cada tipo (sección 4).
Todos comparten el mismo patrón: una lista de bloques (preguntas, parejas,
palabras…), cada uno con sus campos y un enlace para quitarlo, y al final un
botón ancho para agregar otro.

**D3. "Importar desde una hoja de cálculo"** (panel plegable)

- Explicación: "Copia las celdas de tu hoja de cálculo y pégalas aquí, o
  elige un archivo CSV. Cada fila agrega un elemento a la actividad."
- "Columnas:" seguido del orden esperado para ese tipo.
- Un área de texto "Filas", con un ejemplo como texto de ayuda.
- Enlace "Elegir un archivo CSV".
- Casilla "La primera fila son encabezados".
- Botón "Importar filas".
- Resultado: "Se agregaron N elementos." y, si aplica, "Se omitieron N filas
  incompletas."

**D4. "Vista previa"**: la actividad tal como la verá quien juegue, y se
puede jugar ahí mismo. Refleja cada cambio al instante. Se reinicia cuando se
agregan o quitan elementos, no al corregir un texto.

**Estados del Editor**

- Cargando: "Cargando…".
- No encontrada: "No encontramos esta actividad en este dispositivo." y el
  enlace "Mis actividades".

**Imágenes** (donde el tipo las admite)

- "+ Agregar imagen" abre el selector de archivos del dispositivo (en el
  celular, también la cámara).
- Con imagen: una miniatura y "Quitar imagen".
- Error: "No se pudo leer la imagen. Prueba con otro archivo."
- La imagen se reduce y comprime sola; quien crea no elige tamaño ni formato.

### 3.4 Jugar

Muestra la actividad en el reproductor (sección 5), centrada.

- Si quien la abre es su autor, ve arriba "← Mis actividades" y "Editar".
- Si es una actividad compartida por otra persona, no ve nada más que la
  actividad, con el encabezado y el pie del sitio.
- Empieza en el idioma de la interfaz si la actividad lo tiene; si no, en el
  primer idioma de la actividad.
- No disponible: "No encontramos esta actividad en este dispositivo." y
  "Ir al inicio".

### 3.5 Insertar

Solo el reproductor, sin encabezado, pie ni navegación. Es lo que se ve
dentro de un `<iframe>` en el sitio de otra persona (un blog, una plataforma
escolar). Es la única pantalla que puede mostrarse dentro de otro sitio.

- No disponible: "Esta actividad no está disponible."

### 3.6 Imprimir

Versión para papel de la actividad, en blanco y negro.

**Controles** (se ven en pantalla, no salen en el papel)

- Botón "Imprimir".
- Casilla "Incluir hoja de respuestas" (no aparece en Memorama).
- "Idioma": lista para elegir el idioma de la hoja, solo en actividades
  bilingües.
- Enlace "Jugar".

**La hoja**

- Título e instrucciones de la actividad.
- Una línea "Nombre: ____" y otra "Fecha: ____".
- El contenido, según el tipo (sección 4).
- La hoja de respuestas va en una página aparte, titulada
  "título — Respuestas".
- Los textos de la hoja ("Nombre", "Fecha", "Respuestas") salen en el idioma
  elegido para imprimir, no en el de la interfaz.

### 3.7 Iniciar sesión

- Título "Iniciar sesión" y la explicación: "La cuenta es opcional. Sirve para
  guardar tus actividades en la nube, abrirlas en otros dispositivos y
  compartirlas con un enlace."
- Campo "Correo electrónico" y botón "Enviarme un enlace de acceso".
- Nota: "Sin contraseña: te enviamos un enlace para entrar."
- Botón "Continuar con Google": existe, pero hoy está oculto.
- Tras enviar: "Revisa tu correo. Enviamos un enlace de acceso a (correo).
  Ábrelo en este dispositivo para entrar."
- Error: "No se pudo iniciar sesión. Inténtalo de nuevo en unos minutos."
- Si la instalación no tiene cuentas: "Las cuentas no están disponibles en
  esta instalación. Todo lo demás funciona sin cuenta."
- Al entrar desde el enlace del correo, se llega a Mis actividades.

No hay contraseñas, ni registro aparte, ni perfil, ni recuperación de cuenta.

---

## 4. Los siete tipos de actividad

Para cada tipo: qué escribe quien crea, cómo se juega, cómo se imprime y qué
columnas acepta al importar desde una hoja de cálculo.

Textos del reproductor comunes a varios tipos: "Comprobar", "Siguiente",
"Ver resultado", "Volver a jugar", "¡Correcto!", "Incorrecto",
"¡Completado!", "Acertaste X de Y", "Errores: N", "Movimientos: N", y el
avance "2 de 5". Si la actividad no tiene contenido: "Esta actividad todavía
no tiene contenido."

### 4.1 Opción múltiple

**Al crear**

- Lista de preguntas ("Pregunta 1", "Pregunta 2"…). Cada una tiene:
  - El texto de la pregunta.
  - Una imagen opcional.
  - "Opciones (marca las correctas)": cada opción tiene una casilla para
    marcarla como correcta, su texto y un botón para quitarla. Mínimo dos
    opciones. Puede haber más de una correcta.
  - Aviso si ninguna está marcada: "Marca al menos una opción como correcta."
  - "+ Agregar opción" y "Quitar pregunta".
- "+ Agregar pregunta".
- Casilla "Mezclar el orden de preguntas y opciones al jugar".
- Una actividad nueva empieza con una pregunta y dos opciones vacías.

**Al jugar**

- Una pregunta por pantalla, con el avance ("1 de 3"), la pregunta, su imagen
  y las opciones.
- Con una sola respuesta correcta: "Elige una opción." y se elige una. Con
  varias: "Elige todas las opciones correctas." y se marcan varias.
- "Comprobar" se activa al elegir algo. Al comprobar:
  - Las correctas se marcan en verde con ✓.
  - La elegida equivocada se marca en rojo con ✗.
  - Aparece "¡Correcto!" o "Incorrecto".
  - Con varias correctas, solo cuenta como acierto marcar exactamente todas.
- El botón pasa a "Siguiente", o "Ver resultado" en la última.
- Final: "Acertaste X de Y" y "Volver a jugar".

**Impresa:** preguntas numeradas, cada opción con una casilla y una letra:
"☐ a) París". Respuestas: la letra y el texto de las correctas.

**Columnas:** pregunta, respuesta correcta, y después las incorrectas.

### 4.2 Falso o verdadero

**Al crear**

- Lista de afirmaciones. Cada una: su texto, una imagen opcional y
  "La afirmación es:" con dos opciones, "Verdadera" o "Falsa".
- "+ Agregar afirmación" y "Quitar afirmación".
- Casilla "Mezclar el orden de las afirmaciones al jugar".

**Al jugar**

- Una afirmación por pantalla, con avance e imagen.
- Dos botones grandes lado a lado: "Verdadero" y "Falso".
- La respuesta es inmediata, sin botón "Comprobar": el correcto se pone verde
  con ✓, el elegido equivocado rojo con ✗, y aparece "¡Correcto!" o
  "Incorrecto".
- "Siguiente" o "Ver resultado". Final: "Acertaste X de Y".

**Impresa:** afirmaciones numeradas, cada una con "V ☐ F ☐" a la derecha.
Respuestas: V o F por número.

**Columnas:** afirmación, y V o F (también acepta verdadero, falso, sí, no).

### 4.3 Relacionar

**Al crear**

- Lista de parejas. Cada una tiene dos lados:
  - "Elemento (texto, imagen o ambos)".
  - "Su pareja": solo texto.
- "+ Agregar pareja" y "Quitar pareja". Empieza con dos parejas vacías.

**Al jugar**

- Indicación: "Toca un elemento y después su pareja."
- Dos columnas: a la izquierda los elementos, en orden; a la derecha las
  parejas, mezcladas.
- Se toca uno de cada lado, en cualquier orden.
  - Si coinciden, los dos quedan en verde y bloqueados.
  - Si no, los dos se ponen rojos un instante, aparece "Incorrecto" y se
    suma un error.
- Abajo, el contador "Errores: N".
- Al unir todas: "¡Completado!" y "Volver a jugar".
- No se arrastra ni se dibujan líneas; todo es por toques.

**Impresa:** dos columnas; los elementos numerados con un paréntesis vacío, y
las parejas con letras, en orden alfabético. Respuestas: la letra de cada
número.

**Columnas:** elemento y su pareja.

### 4.4 Memorama

**Al crear**

- Aviso: "Cada pareja son dos cartas. Deja la segunda vacía para usar dos
  cartas iguales."
- Lista de parejas. Cada una tiene "Carta 1" y "Carta 2", y cada carta puede
  llevar texto, imagen o ambos. Así sirve para cartas idénticas o para
  parejas distintas (una imagen y su nombre, una palabra y su traducción).
- "+ Agregar pareja" y "Quitar pareja".

**Al jugar**

- Indicación: "Voltea dos cartas para encontrar las parejas."
- Cuadrícula de cartas cuadradas boca abajo, que muestran "?".
- Se voltean dos. Si son pareja, quedan boca arriba en verde. Si no, se
  vuelven a tapar solas tras un instante.
- Contador "Movimientos: N" (cada par volteado es un movimiento).
- Al encontrar todas: "¡Completado!" y "Volver a jugar".

**Impresa:** todas las cartas en una cuadrícula con borde punteado, con la
indicación "Recorta las cartas y juega a encontrar las parejas." No tiene
hoja de respuestas.

**Columnas:** primera carta y, opcionalmente, segunda carta.

### 4.5 Agrupar

**Al crear**

- Lista de grupos ("Grupo 1", "Grupo 2"…). Cada grupo tiene un nombre y una
  lista de elementos; cada elemento lleva texto y una imagen opcional.
- "+ Agregar elemento", "Quitar grupo" y "+ Agregar grupo".
- Empieza con dos grupos, cada uno con un elemento vacío.

**Al jugar**

- Indicación: "Arrastra cada elemento a su grupo, o tócalo y después toca el
  grupo."
- Arriba, una zona "Por colocar" con todos los elementos mezclados. Debajo,
  una zona por cada grupo, con su nombre.
- Dos maneras de mover, siempre disponibles:
  - Arrastrar el elemento hasta la zona.
  - Tocar el elemento (queda resaltado) y luego tocar la zona.
- Un elemento ya colocado se puede mover a otro grupo o devolver.
- "Comprobar" se activa cuando no queda nada por colocar. Al comprobar, cada
  elemento muestra ✓ en verde o ✗ en rojo, y aparece "Acertaste X de Y".
- "Volver a jugar".

**Impresa:** todos los elementos en recuadros, en orden alfabético, y debajo
un recuadro grande vacío por grupo para escribirlos. Respuestas: cada grupo
con sus elementos.

**Columnas:** nombre del grupo y elemento.

### 4.6 Sopa de letras

**Al crear**

- "Palabras a encontrar": una lista de palabras.
- "Tamaño": 8×8, 10×10, 12×12, 14×14 o 16×16.
- Casillas "Incluir palabras en diagonal" e "Incluir palabras escritas al
  revés".
- "Generar otra cuadrícula": vuelve a acomodar las mismas palabras.
- La cuadrícula se arma sola y se ve en la vista previa. No se edita letra por
  letra.
- Aviso si alguna no entra: "No cupieron en la cuadrícula: (palabras). Usa un
  tamaño mayor."
- Las palabras se escriben en la cuadrícula en mayúsculas, sin acentos ni
  espacios; la Ñ se conserva.
- La cuadrícula queda guardada: lo que se juega y lo que se imprime es
  siempre el mismo acomodo.

**Al jugar**

- Indicación: "Arrastra sobre una palabra, o toca su primera y su última
  letra."
- Cuadrícula cuadrada de letras, y debajo la lista de palabras.
- Dos maneras de marcar: arrastrar de la primera a la última letra, o tocar
  la primera y luego la última.
- Mientras se selecciona, las letras se resaltan. Al acertar, quedan marcadas
  y la palabra se tacha en la lista. Si no es una palabra, no pasa nada.
- Avance: "Encontradas: N de M". Al terminar: "¡Completado!" y
  "Volver a jugar".

**Impresa:** la cuadrícula y la lista de palabras. Respuestas: la misma
cuadrícula con las letras de las palabras sombreadas.

**Columnas:** una palabra por fila.

### 4.7 Crucigrama

**Al crear**

- Lista de palabras ("Palabra 1"…). Cada una tiene "Respuesta" y "Pista".
- "+ Agregar palabra" y "Quitar palabra".
- El crucigrama se arma solo, cruzando las respuestas, y se ve en la vista
  previa. No se acomoda a mano.
- Aviso bajo una palabra que no pudo cruzarse: "Esta palabra no se pudo
  cruzar con las demás, así que no aparece en el crucigrama."

**Al jugar**

- Indicación: "Escribe una letra en cada casilla."
- La cuadrícula, con casillas numeradas donde empieza cada palabra, y debajo
  dos listas de pistas: "Horizontales" y "Verticales". Cada pista muestra su
  número y la cantidad de letras: "4. Brilla con luz propia (8)".
- Tocar una pista lleva a su primera casilla. La palabra activa se resalta en
  la cuadrícula y en la lista.
- Al escribir una letra, el cursor avanza solo a la siguiente casilla. Borrar
  en una casilla vacía retrocede.
- Tocar de nuevo una casilla donde se cruzan dos palabras cambia entre
  horizontal y vertical.
- "Comprobar" marca en rojo las casillas equivocadas o vacías y muestra
  "Incorrecto". Se puede seguir corrigiendo.
- Cuando todo está bien: "¡Completado!" y "Volver a jugar".

**Impresa:** la cuadrícula vacía con sus números y las dos listas de pistas.
Respuestas: la cuadrícula resuelta.

**Columnas:** respuesta y pista.

---

## 5. El reproductor

Es lo que ve quien juega. Aparece en cuatro lugares y debe verse igual en
todos: la vista previa del Editor, la pantalla Jugar, la pantalla Insertar y
el archivo HTML descargado.

**Marco común a todos los tipos**

- Selector de idioma, solo en actividades bilingües: dos botones, "Español"
  y "English".
- Título de la actividad.
- Instrucciones, si las hay.
- La actividad.

**Elementos que se repiten entre tipos**

- Texto de ayuda discreto (indicaciones, avance, contadores).
- Botón principal ("Comprobar", "Siguiente", "Volver a jugar").
- Mensaje de resultado: "¡Correcto!" o "Incorrecto".
- Puntaje final.
- Imagen de apoyo.
- Estados de un elemento: normal, seleccionado, correcto, incorrecto,
  bloqueado.

**Reglas de comportamiento**

- Acierto y error nunca se distinguen solo por el color: llevan ✓ o ✗ y un
  texto.
- Todo se puede jugar tocando y con teclado. Arrastrar es siempre opcional.
- No hay tiempo límite, ni vidas, ni sonido, ni animaciones.
- No se guarda el avance: al recargar, la actividad empieza de nuevo.
- No se registran intentos ni puntajes en ningún lado.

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
borde, fondo, relleno suave, tinte del acento, texto sobre el acento, y los
pares de acierto (verde) y error (rojo) con su fondo.

Todos cumplen contraste suficiente para lectura (4,5:1 o más) entre texto y
fondo, en botones y en los mensajes de acierto y error.

---

## 7. Funciones que cruzan todo el sistema

**Guardado automático.** No hay botón de guardar. Cada cambio se guarda poco
después de dejar de escribir, y el Editor siempre dice en qué estado está.

**Sin cuenta.** Las actividades se guardan en el navegador de ese
dispositivo. No se ven desde otro dispositivo, y se pierden si se borran los
datos del navegador.

**Con cuenta.** Se guardan en la nube y se ven desde cualquier dispositivo.
Al entrar, se ofrece pasar a la cuenta las que estaban en el dispositivo.

**Compartir con un enlace.** Solo con cuenta. La actividad compartida se
puede jugar sin cuenta. Quien la recibe no puede editarla ni ver otras
actividades del autor. Se puede dejar de compartir en cualquier momento.

**Descargar HTML.** Un solo archivo con todo adentro, incluidas las imágenes.
Se abre con doble clic, sin internet y sin instalar nada.

**Descargar JSON e importar.** Una copia editable de la actividad. Sirve de
respaldo, para pasarla a otro dispositivo sin cuenta, o para dársela a otra
persona que quiera adaptarla. Al importarla se crea una copia nueva.

**Insertar en otro sitio.** De dos formas: subiendo el HTML al sitio propio,
o con el código de la actividad compartida.

**Importar desde hoja de cálculo.** Disponible en los siete tipos.

**Imprimir.** Disponible en los siete tipos, con hoja de respuestas en seis.

**Actividades bilingües.** Se escribe un idioma a la vez; quien juega cambia
de idioma cuando quiere. La sopa de letras y el crucigrama tienen una
cuadrícula distinta por idioma.

**Límites que quien usa puede encontrarse**

- Una cuenta guarda hasta 500 actividades.
- Opción múltiple: mínimo dos opciones por pregunta.
- Sopa de letras: de 8×8 a 16×16; crece sola si una palabra es más larga.

---

## 8. Requisitos que un diseño nuevo debe respetar

**De alcance**

- El reproductor es independiente de la aplicación. Vive también dentro de
  archivos descargados que no tienen acceso al resto del sitio, así que no
  puede depender de fuentes, imágenes ni íconos cargados desde internet.
  Todo lo que use debe poder ir dentro del archivo.
- Cada reproductor debe seguir siendo liviano (hoy pesa unos 70 KB por
  tipo; el límite es 150 KB). Ilustraciones pesadas o fuentes incrustadas
  comprometen eso.
- Los colores del reproductor se definen por tema (sección 6). Un diseño
  nuevo puede cambiar los temas o agregar más, pero cada elemento debe
  funcionar en todos, incluido el oscuro.

**De uso**

- Debe funcionar en un celular angosto (320 px) y en un proyector.
- Las zonas que se tocan deben ser cómodas para un dedo, también para niñas
  y niños pequeños.
- Navegable con teclado, con el foco siempre visible.
- Acierto y error no pueden depender solo del color.
- El idioma se cambia desde cualquier pantalla.
- La versión impresa es en blanco y negro y debe leerse fotocopiada.

**De tono**

- Dos públicos: la aplicación le habla a una persona adulta que trabaja; el
  reproductor, muchas veces, a una niña o un niño.
- Sin jerga técnica. Hoy quedan dos términos por resolver: "HTML" y "JSON" en
  los botones de descarga.

---

## 9. Cómo se ve hoy

Para tener el punto de partida. Hay capturas en `docs/screenshots/`.

- Estilo sobrio y funcional, sin identidad propia: no hay logotipo,
  ilustraciones ni tipografía elegida (usa la del sistema).
- Fondo gris muy claro; tarjetas blancas con borde fino y esquinas
  redondeadas.
- Un solo color de marca, índigo, para botones principales y enlaces.
- Rojo para acciones de quitar o borrar, que son enlaces de texto, no
  botones.
- Ámbar para avisos.
- Los íconos de los tipos de actividad son emojis: ☑️ ✅ 🔗 🃏 🗂️ 🔍 ✏️.
- Ancho máximo del contenido: unos 1000 px, centrado.
- Sin animaciones ni transiciones, salvo cambios de color al pasar el cursor.

**Puntos débiles conocidos del diseño actual**

- El Editor apila muchas cosas antes de llegar al contenido: exportar,
  compartir y datos generales ocupan la primera pantalla.
- Las acciones de quitar son poco visibles y todas iguales.
- El Inicio mezcla "crear" con "conocer el proyecto" en una sola página larga.
- En Mis actividades, las cuatro acciones de cada fila compiten entre sí.
- El reproductor es correcto pero plano: no celebra un acierto ni el final.
- No hay nada que haga reconocible a Tada.

---

## 10. Lo que no existe

Para no diseñar pantallas que el sistema no tiene:

- Juego en grupo o en tiempo real, salas, códigos de acceso.
- Registro de intentos, puntajes guardados, reportes o estadísticas.
- Galería pública o búsqueda de actividades de otras personas.
- Carpetas, etiquetas, buscador u orden dentro de Mis actividades.
- Duplicar una actividad (solo descargando e importando su copia).
- Deshacer, historial de versiones o papelera.
- Perfil de usuario, ajustes de cuenta o borrado de cuenta.
- Reordenar preguntas o elementos arrastrándolos en el Editor.
- Texto con formato (negritas, listas), fórmulas, audio o video.
- Temporizador, vidas, sonidos o animaciones en el reproductor.
- Aplicación móvil instalable (está en el plan, no hecha).
