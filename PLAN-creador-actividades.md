# Ludix — Plan de implementación

> Proyecto personal, open source y gratuito. Inspirado en la idea del CREA, pero **hecho desde cero** (sin código institucional).
> Nombre del proyecto: **Ludix** (`ludix.mx`). Nace de la unión entre lo lúdico (aprender disfrutando, sin fricciones) y la X como símbolo de intercambio, conexión y conocimiento abierto.

---

## 1. Visión

Herramienta web (y después móvil) para que **cualquier persona, en cualquier parte del mundo**, cree actividades educativas interactivas, las juegue, las imprima y las **exporte como HTML autónomo** o las embeba en otros sitios.

**Principios**

- **Gratis y sin límites de funciones.** La cuenta solo agrega persistencia y la opción de compartir, no desbloquea nada.
- **Funciona sin cuenta.** Se puede crear, previsualizar y exportar sin registrarse.
- **Un avance visible por fase.** Cada fase termina con algo publicado y usable.
- **Pragmático.** Nada de sobreingeniería ni de cientos de tests; se prueba lo que más duele si se rompe.

**Fuera de alcance (por ahora)**

- Juegos multijugador.
- Modos de juego en aula (para después de V1).
- Monetización y anuncios.

---

## 2. Decisiones técnicas (y por qué)

| Decisión | Elegido | Alternativas | Razón |
|---|---|---|---|
| Frontend | Vue 3 + TypeScript + Vite + Tailwind | React, Nuxt | Es tu stack. Nuxt (SSR) no hace falta: es una app tipo herramienta, no un sitio de contenido. |
| Hosting | Cloudflare Pages | GitHub Pages, Vercel | Ancho de banda ilimitado, previews por rama, `_headers` para CSP/`frame-ancestors` (necesario para los embeds) y `_redirects` para rutas SPA. |
| Backend (Fase 4) | Supabase (free tier) | Django, auto-hospedado | Auth + Postgres + Storage sin mantener servidor; fácil de escalar. Sin Django, por decisión del proyecto. |
| Persistencia inicial | IndexedDB (`idb-keyval`) con interfaz async | `localStorage`, Supabase desde el día 1 | Permite avanzar sin bloquearse con auth, RLS ni migraciones. `localStorage` se descarta: su límite (~5 MB) se llena con pocas imágenes y es síncrono, lo que obligaría a reescribir los llamados en la Fase 4. |
| i18n | `vue-i18n` desde la Fase 0 | Agregarlo después | Cuesta poco al inicio; agregarlo después obliga a tocar todos los textos. |
| Player | Build separado (Vite lib, formato IIFE), un bundle por tipo de actividad | El mismo bundle de la app; un solo bundle con los 7 tipos | Necesario para meterlo inline en un HTML autónomo, ligero y sin dependencias externas. El HTML exportado solo incluye el player de su tipo. |
| Licencia | AGPL-3.0 + excepción para actividades exportadas | MIT, GPL-3.0 | Evita que alguien ofrezca una versión cerrada como servicio web. La excepción aclara que los HTML exportados pertenecen al usuario y no heredan la licencia. |
| Móvil (Fase 6) | Capacitor | Nativo / React Native | Reutiliza el 100% del código web. Nativo no aporta ventajas que compensen dos bases de código. |
| Tests | Vitest, solo lógica pura | Cobertura amplia, E2E | Se prueban validación, generadores y exportación. La UI se prueba a mano. |

---

## 3. Modelo de datos (el contrato central)

El JSON de una actividad es lo que comparten **editor, player, exportación y base de datos**. Si este contrato queda bien desde el inicio, el resto se puede cambiar sin romper nada.

```ts
// src/core/types.ts
export type ActivityType =
  | 'multiple-choice'
  | 'true-false'
  | 'matching'
  | 'memory'
  | 'grouping'
  | 'word-search'
  | 'crossword'

export type Locale = 'es' | 'en'

export interface Activity<T extends ActivityType = ActivityType> {
  id: string              // uuid
  schemaVersion: 1        // para migrar formatos en el futuro
  type: T
  title: string
  instructions?: string
  locales: Locale[]       // idiomas de la actividad (bilingüe = ['es','en'])
  theme: ThemeId          // plantilla visual
  content: ContentByType[T]
  createdAt: string
  updatedAt: string
}

// Ejemplo de contenido
export interface MultipleChoiceContent {
  questions: {
    id: string
    prompt: LocalizedText
    image?: string        // URL o data URI
    options: { id: string; text: LocalizedText; correct: boolean }[]
  }[]
  shuffle: boolean
}

export type LocalizedText = Partial<Record<Locale, string>>
```

**Reglas**

- `schemaVersion` desde el día 1: si el formato cambia, se escribe una función `migrate(v1 → v2)`.
- Los textos son `LocalizedText` desde el inicio. Así las actividades bilingües no requieren rediseño.
- Las imágenes se guardan como data URI en local y exportación, y como URL de Supabase Storage en la Fase 4. Siempre se redimensionan y comprimen al subirlas.
- En sopa de letras y crucigrama, la grilla generada se guarda dentro de `content`. No se regenera al cargar: lo que se imprime debe coincidir con lo que se juega.
- El contenido de las actividades pertenece a quien las crea; la licencia del código no lo cubre.

**Reglas del player (aplican desde la Fase 1)**

- Un `Player.vue` solo recibe props: `activity`, `locale` y los textos de UI. No importa nada de la app: ni `vue-i18n`, ni router, ni stores, ni estilos globales.
- Sus estilos viven con el componente y usan variables CSS para los temas.
- El texto del usuario nunca se renderiza con `v-html`.

---

## 4. Estructura del proyecto

```
src/
  core/                 # lógica pura, sin Vue (testeable)
    types.ts
    validate.ts         # validación del JSON (zod o valibot)
    storage.ts          # interfaz Storage async: IndexedDB → Supabase
    images.ts           # redimensiona y comprime imágenes al subirlas
    export.ts           # genera HTML autónomo
    generators/
      wordSearch.ts
      crossword.ts
  activities/           # un folder por tipo de actividad
    multiple-choice/
      Editor.vue
      Player.vue
      defaults.ts       # contenido vacío inicial
    true-false/
    ...
  player/               # entrada del build del player (IIFE, un bundle por tipo)
    main.ts
  pages/                # Home, Biblioteca, Editor, Preview
  components/           # UI compartida
  i18n/
    es.json
    en.json
  themes/
```

**Patrón clave:** registrar cada tipo de actividad en un solo lugar.

```ts
// src/activities/registry.ts
export const registry = {
  'multiple-choice': { Editor, Player, defaults, icon, label },
  // ...
}
```

Agregar una actividad nueva = crear su carpeta + una línea en el registro.

---

## 5. Fases

Cada fase termina con: **deploy en producción + demo visible + checklist cumplido**.

### Fase 0 — Base (1–2 días)

**Tareas**
- [x] Crear proyecto: Vite + Vue 3 + TS + Tailwind + Vue Router + `vue-i18n`.
- [x] ESLint + Prettier (configuración mínima).
- [x] Archivo `LICENSE` (AGPL-3.0) y nota de excepción para actividades exportadas, antes del primer commit público.
- [x] Repo en GitHub y conexión a Cloudflare Pages (deploy en cada push a `main`, previews por rama).
- [x] `_redirects` para rutas SPA: `/* /index.html 200`.
- [x] Definir `types.ts` y `validate.ts` (con valibot; solo opción múltiple tiene contenido definido).
- [x] Layout base: header, selector de idioma ES/EN, página de inicio.

**✅ Avance visible:** URL pública con la home bilingüe y la lista de tipos de actividad (todavía "próximamente").

---

### Fase 1 — Primera actividad de punta a punta (1 semana)

**Tareas**
- [x] Opción múltiple: `Editor.vue` (agregar/quitar preguntas y opciones, marcar la correcta, imagen opcional).
- [x] `Player.vue`: responder, feedback, puntaje final, reiniciar. Cumple las reglas del player (sección 3): solo props, sin dependencias de la app.
- [x] Vista previa en vivo (editor y player lado a lado en pantallas grandes, con toggle en móvil).
- [x] `storage.ts` con IndexedDB e interfaz async: crear, listar, editar y borrar.
- [x] `images.ts`: redimensionar y comprimir cada imagen al subirla (JPEG, lado máximo 1024 px).
- [x] Página "Mis actividades".
- [x] Autoguardado (debounce).

Notas de implementación:
- Los textos del player viven en `src/player/strings.ts`, no en `vue-i18n`, para que el player funcione dentro del HTML exportado.
- `src/player/PlayerShell.vue` es el marco común (título e instrucciones) que usarán la vista previa, `/play/:id` y la exportación.
- `validate.ts` solo revisa la forma del JSON. Una pregunta sin respuesta correcta es trabajo en curso: el editor avisa, pero no se descarta al leerla.
- Por ahora cada actividad se escribe en un solo idioma (el de la app al crearla). La edición bilingüe llega en la Fase 5.

**✅ Avance visible:** creas una actividad de opción múltiple con imágenes, la juegas, recargas la página y sigue ahí.

> Por qué una sola actividad: validas toda la arquitectura (modelo, editor, player, storage) con algo real antes de multiplicar el trabajo.

---

### Fase 2 — Exportación HTML autónomo + embed (1 semana)

**Tareas**
- [x] Segundo build de Vite para `src/player/main.ts` en modo lib, formato IIFE, con CSS inline. Un bundle por tipo de actividad.
- [x] `export.ts`: genera un `.html` con el player de ese tipo inline y el JSON de la actividad en un `<script type="application/json">`.
- [x] Escapar el JSON al incrustarlo (`<` como `<`) para que un texto con `</script>` no rompa el archivo ni inyecte código.
- [x] Botón "Descargar HTML". El archivo debe funcionar **offline, con doble clic, sin servidor**.
- [x] Botón "Copiar código de embed": un `<iframe>` que apunta al HTML que el usuario aloje.
- [x] Revisar el tamaño del bundle del player (meta: < 150 KB por tipo, sin gzip, porque el archivo se abre sin compresión). Opción múltiple pesa 65 KB.

Notas de implementación:
- `pnpm build:player` (`scripts/build-players.mjs`) genera un bundle por cada carpeta de `src/activities/` que tenga `Player.vue`, en `public/players/` (no se versiona). Falla si alguno supera los 150 KB.
- `pnpm dev` y `pnpm build` lo ejecutan solos. Al exportar, la app descarga ese bundle y lo incrusta en el HTML.

**✅ Avance visible:** descargas un `.html`, lo abres sin internet y la actividad funciona.

> Por qué tan pronto: es el diferenciador y define cómo se construye el player. Si lo dejas para el final, probablemente tendrás que reescribirlo.
> Nota: el embed **alojado por link** llega en la Fase 4 (requiere guardar el JSON en un servidor).

---

### Fase 3 — Resto de actividades (2–4 semanas)

Orden de menor a mayor complejidad. Cada actividad es un mini-entregable:

- [x] Falso / verdadero
- [x] Relacionar (imágenes ↔ palabras)
- [x] Memorama
- [x] Agrupar (drag & drop a categorías)
- [x] Sopa de letras (generador en `core/generators/wordSearch.ts`)
- [x] Crucigrama (generador en `core/generators/crossword.ts`)

**Por cada actividad:** editor, player, defaults, registro, que se pueda exportar a HTML y textos ES/EN.

**✅ Avance visible:** al terminar cada actividad, deploy y demo. Al cerrar la fase hay 7 tipos funcionando y exportables.

Notas de implementación:
- Agrupar y sopa de letras usan Pointer Events nativos, sin librería. Ambas tienen además el modo "tocar para elegir, tocar para colocar", que funciona con teclado.
- Relacionar y memorama se juegan tocando; no necesitan arrastre.
- La sopa y el crucigrama guardan su cuadrícula por idioma (`grids` / `layouts`). Solo se regeneran cuando cambian las palabras o las opciones, nunca al abrir el editor.
- El crucigrama avisa en el editor qué palabras no se pudieron cruzar; la sopa, cuáles no cupieron.
- Cada player pesa entre 65 y 68 KB.

> Drag & drop: probar primero con Pointer Events nativos. Usar una librería solo si la experiencia táctil lo exige.
> Cada actividad con arrastre incluye desde su primera versión el modo "tocar para elegir, tocar para colocar". Resuelve táctil y teclado a la vez, y evita rehacer los players en la Fase 5.

---

### Fase 4 — Supabase: cuenta, nube y compartir (1–2 semanas)

**Tareas**
- [x] Verificar la política de pausa por inactividad del free tier de Supabase. Confirmado: pausa tras 1 semana sin actividad (restaurable hasta 1 año). Se evita con un ping diario (`workers/keep-alive`).
- [x] Tabla `activities` (`id`, `owner_id`, `data jsonb`, `is_public`, timestamps) en `supabase/migrations/`.
- [x] RLS: el dueño hace CRUD. Una actividad compartida solo se lee por su id, con la función `get_public_activity`; no se pueden listar ni enumerar.
- [x] Auth: magic link. Google queda detrás de `VITE_AUTH_GOOGLE` hasta configurarlo en Supabase.
- [x] `CloudStorage` (`src/cloud/storage.ts`) con la misma interfaz que el almacenamiento local.
- [x] Al iniciar sesión, ofrecer migrar las actividades locales a la nube.
- [x] Imágenes en Supabase Storage (bucket `activity-images`, una carpeta por cuenta).
- [x] Compartir por link: `/play/:id`.
- [x] Embed alojado: `/embed/:id` (vista mínima) + `_headers` que permite iframes solo en esa ruta.
- [x] Crear el proyecto de Supabase en la nube, aplicar la migración y poner las variables en Cloudflare y GitHub. Verificado desde fuera: la función responde, la tabla rechaza a visitantes y producción usa la publishable key.
- [x] Ping diario con un Worker de Cloudflare (`workers/keep-alive`), desplegado con cron `17 6 * * *` (UTC). Reemplaza al GitHub Action, que no arrancaba por un bloqueo de facturación de Actions en la cuenta.
- [x] Confirmar en el dashboard de Cloudflare que la primera ejecución programada del Worker terminó bien (actualizado a `ludix-keep-alive` con escritura real en `public.keep_alive` vía `public.heartbeat()` y observabilidad completa).
- [x] Probar en producción el flujo real: entrar con el enlace/código del correo, pasar las actividades del dispositivo a la cuenta, compartir y jugar el link en el celular sin sesión.
- [x] Verificar en producción los encabezados: todo responde `X-Frame-Options: DENY` y `Content-Security-Policy` salvo `/embed/*`.
- [x] Configurar el inicio de sesión con Google (activo en `ludix.mx` con `VITE_AUTH_GOOGLE=true` + páginas `/privacy` y `/terms`).

Notas de implementación:
- Sin variables de Supabase la app funciona igual que antes: no aparece el inicio de sesión ni el panel de compartir.
- Con sesión iniciada, "Mis actividades" muestra las de la cuenta; las del dispositivo se ofrecen para pasarlas.
- Al guardar en la nube, las imágenes incrustadas se suben a Storage y el JSON guarda su URL. Al exportar a HTML se vuelven a incrustar, para que el archivo funcione sin conexión.
- Límites por cuenta: 500 actividades, 300 KB por actividad, 1 MB por imagen.
- `scripts/check-access.mjs` comprueba las reglas de acceso contra un Supabase local (38 casos). Conviene correrlo cada vez que cambie una migración.
- Pendientes conocidos: las imágenes que dejan de usarse no se borran de Storage; Storage solo valida el tipo declarado del archivo, no su contenido; no hay cuota de almacenamiento por cuenta.

**✅ Avance visible:** creas una actividad en la laptop, la abres en el celular y compartes un link que cualquiera puede jugar.

> Sin cuenta todo sigue funcionando como antes. La cuenta solo agrega persistencia en la nube y la opción de compartir.

---

### Fase 5 — Pulido de V1 (2–3 semanas)

- [x] Plantillas/temas visuales: cinco temas con variables CSS y selector en el editor.
- [x] Versión imprimible (`/print/:id`), con hoja de respuestas opcional en página aparte.
- [x] Importación: filas pegadas desde una hoja de cálculo o archivo CSV para los siete tipos, y JSON de la propia app. También se puede descargar una actividad como JSON.
- [x] Actividades bilingües: se escriben un idioma a la vez y el player tiene un selector de idioma.
- [x] Revisión de accesibilidad: auditoría automática (Lighthouse 100 en inicio y en el editor de crucigrama), títulos de página, enlace "saltar al contenido", botones de quitar más grandes. La alternativa al drag & drop ya viene de la Fase 3.
- [x] Landing simple que explica el proyecto + enlace al repo.
- [x] Paquete para contribuir: los idiomas se definen en un solo lugar (`LANGUAGES` en `src/core/types.ts`), `CONTRIBUTING.md` con las guías para agregar un idioma y un tipo de actividad, plantillas de issues y PR, `SECURITY.md`, CI y README con capturas.
- [ ] Hacer público el repo (el enlace de la portada da 404 mientras sea privado). Pasos, en orden:
  1. ~~Limpiar del historial la carpeta `.atl` del primer commit.~~ Hecho: historial reescrito sin `.atl` y con el correo anónimo de GitHub como autor. El repo se recreó como `lu1s9/tada` (renombrándose a `lu1s9/ludix`) para no arrastrar los commits anteriores. Cloudflare Pages quedó conectado al repo nuevo y enlazado a `ludix.mx`.
  2. ~~Revisar el texto de `LICENSE-EXCEPTION.md`.~~ Revisado: cubre correctamente la excepción AGPL-3.0 Sección 7 solo para los HTML exportados sin modificar y aclara la propiedad del contenido del usuario.
  3. Cambiar la visibilidad del repo.
  4. Activar GitHub Actions en el repo (Settings → Actions → General), que quedó desactivado porque no arranca en repos privados de la cuenta. El CI nunca corrió, así que hay que revisar su primera ejecución.
- [ ] Prueba manual con lector de pantalla y solo teclado en los siete players.

Notas de implementación:
- El formato guardado pasó a la versión 2: `title` e `instructions` ahora tienen un texto por idioma. `src/core/migrate.ts` actualiza las actividades antiguas al leerlas; no se reescribe nada hasta el siguiente guardado.
- Al importar un JSON se crea una copia con id nuevo y se descartan las imágenes que apunten a otros servidores.
- En CSV, verdadero/falso acepta V, F, verdadero, falso, sí, no, true, false; una fila con otro valor se omite en lugar de adivinar.
- La hoja impresa ignora la opción de mezclar: respeta el orden en que se escribió.

**✅ Avance visible:** V1 pública y anunciable.

---

### Fase 6 — Apps móviles (1–2 semanas)

- [ ] Capacitor sobre el build web.
- [ ] Ajustes táctiles, safe areas e ícono/splash.
- [ ] Deep links a `/play/:id`.
- [ ] Builds de prueba (TestFlight / Play Console, pista interna).

**✅ Avance visible:** la app instalada en tu teléfono, sincronizada con tu cuenta.

---

## 6. Política de tests (mínima útil)

**Sí se prueba (Vitest):**
- `validate.ts`: JSON válido e inválido por tipo.
- Generadores: la sopa contiene todas las palabras; el crucigrama no tiene cruces inválidos.
- `export.ts`: el HTML generado contiene el player y el JSON, y se puede parsear. Un título con `</script>` no rompe el archivo.
- Migraciones de `schemaVersion` (cuando existan).

**No se prueba automáticamente:** componentes de UI ni estilos. Se valida a mano en la demo de cada fase.

**Checklist manual al cerrar cada fase:**
- [ ] Funciona en Chrome, Firefox y Safari móvil.
- [ ] Funciona en ES y EN.
- [ ] El HTML exportado abre offline.
- [ ] Sin errores en consola.

---

## 7. Flujo de trabajo

- Ramas: `main` (producción) + `feat/<algo>`. Cada rama genera un preview en Cloudflare.
- Commits: Conventional Commits en inglés (`feat:`, `fix:`, `chore:`).
- Al cerrar cada fase: tag `v0.<fase>.0` y una nota corta en `CHANGELOG.md`.
- Issues/milestones en GitHub: un milestone por fase.

---

## 8. Resumen de entregables por fase

| Fase | Duración aprox. | Lo que puedes mostrar |
|---|---|---|
| 0 | 1–2 días | Sitio bilingüe publicado |
| 1 | 1 semana | Opción múltiple: crear, jugar, guardar |
| 2 | 1 semana | HTML descargable que funciona offline |
| 3 | 2–4 semanas | 7 actividades, una demo por cada una |
| 4 | 1–2 semanas | Cuenta, sincronización y compartir por link |
| 5 | 2–3 semanas | V1 pública: temas, imprimible, importación, a11y |
| 6 | 1–2 semanas | App móvil instalada |

---

## 9. Ideas para después de V1

- Modos de juego en aula (proyectar + responder desde el celular).
- Galería pública de actividades.
- Más tipos: completar huecos, ordenar secuencias, línea de tiempo.
- Estadísticas de intentos en actividades compartidas.
