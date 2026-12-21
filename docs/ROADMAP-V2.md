# Ludix — Roadmap Post-V1 (`v1.1` → `v2.0`)

Plan de evolución tras el lanzamiento público de **`v1.0.0`** en [ludix.mx](https://ludix.mx).
Mantiene intactos los principios del proyecto: **gratis, sin anuncios, conocimiento abierto, sin cuenta obligatoria y con costo operativo mínimo**.

---

## 0. Seguimiento inmediato post-V1 (primeras 2 semanas)

- [ ] Revisar indexación en **Google Search Console** (`sitemap.xml` y páginas `/crear/:slug`).
- [ ] Revisar visitas, rutas más usadas y _Core Web Vitals_ en **Cloudflare Web Analytics**.
- [ ] Confirmar en **Cloudflare Workers Logs** las ejecuciones diarias `supabase_heartbeat_ok` de `ludix-keep-alive`.
- [ ] Prueba real con 3–5 docentes preparando una clase y recoger fricciones.
- [ ] Prueba manual de accesibilidad con lector de pantalla (VoiceOver) y solo teclado en los 7 reproductores.
- [ ] Evaluar mejora táctil / zoom de la **Sopa de letras `16×16`** en pantallas de 320 px.

---

## 1. V1.1 — Galería curada, Plantillas SEO y Borrador IA sin costo

Objetivo: eliminar la "hoja en blanco", multiplicar el tráfico orgánico y crear el catálogo base que luego alimentará las **Descargas offline** de la app móvil.

### 1.1 Galería curada (`/explorar`)

- [x] Definir el contrato de catálogo estático (`src/core/curatedCatalog.json` + `public/catalog/*.json` hospedado en Cloudflare Pages para costo \$0 y latencia mínima):
  - Metadatos: `id`, `slug`, `type`, `title`, `subject` (materia), `grade` (nivel), `locales`, `tags`, `updatedAt`.
- [x] Curar y publicar las primeras 14 actividades estudiadas y revisadas (2 por cada uno de los 7 tipos; Primaria y Secundaria, en español e inglés).
- [x] Pantalla `/explorar` con filtros por tipo de actividad, materia e idioma, y acciones directas por actividad:
  - **Jugar** (sin cuenta).
  - **Usar como plantilla** (clona a _Mis actividades_ con `id` nuevo para editarla).
  - **Descargar** (archivo offline en web; almacenamiento local en app móvil).

### 1.2 Plantillas clonables y SEO _long-tail_

- [x] Conectar 2 actividades curadas reales dentro de cada landing `/crear/:slug` con botones **"Probar"** y **"Usar como plantilla"**.
- [x] Pre-renderizar páginas individuales de actividades curadas (`/explorar/:slug`) dentro de `scripts/prerender.mjs` y agregarlas a `public/sitemap.xml` (25 páginas estáticas pre-renderizadas).

### 1.3 Borrador asistido por IA (sin romper "gratis y sin cuenta")

- [x] **Nivel 1 (costo \$0, sin cuenta ni API keys):** botón **"Crear borrador con tu IA"** en el Editor (integrado en `BlockList.vue` junto a _Pegar desde una hoja de cálculo_, disponible en los 7 tipos):
  - El docente elige tema, grado y cantidad de elementos.
  - Ludix genera un _prompt_ exacto para copiar y pegar en ChatGPT/Gemini/Claude pidiendo la salida en el formato tabular que `csvImport.ts` ya importa y Valibot valida.
- [ ] **Nivel 2 (futuro, opcional):** evaluar endpoint en Cloudflare Worker con _structured outputs_ validados por Valibot + Cloudflare Turnstile + cuota diaria gratuita o _Bring Your Own Key_ (BYOK local).

---

## 2. V1.2 — Endurecimiento DevSecOps, GRC y Ciberseguridad (OWASP)

Objetivo: consolidar Ludix como referencia práctica de seguridad desde el diseño y cumplimiento (OWASP ASVS, MASVS, LFPDPPP, GDPR e ISO 27001).

### 2.1 Supply Chain y CI/CD (OWASP A06)

- [x] Activar **Dependabot** (`npm` + `github-actions`) en `.github/dependabot.yml`.
- [x] Activar **GitHub CodeQL** (`v4`, `security-extended`) en `.github/workflows/codeql.yml` para análisis estático (SAST).
- [x] Agregar `pnpm audit --audit-level=high` como verificación en `.github/workflows/ci.yml` y `Strict-Transport-Security` (HSTS) en `public/_headers`.

### 2.2 Control de acceso, abuso y Storage (OWASP A01 / A04 / A07)

- [x] Extender `scripts/check-access.mjs` en CI para las nuevas políticas y RPCs (`can_upload_image`, regex de ruta `.jpg`, `unreferenced_image_paths` y `delete_my_account`).
- [x] Implementar cuota acumulada de almacenamiento por cuenta en `activity-images` (100 archivos / 50 MB mediante `public.can_upload_image()` sin parámetros + regex estricto `<uid>/<hash>.jpg`).
- [x] Validar **magic bytes** reales de JPEG (`FF D8 FF`) en cliente antes de subir (`isValidJpegBlob`) y documentar en `docs/SECURITY-GRC.md` la defensa en profundidad en servidor (`nosniff`, origen aislado `*.supabase.co`, cuota) y el plano de proxy si alguna vez se requiere validación binaria en servidor.
- [x] Implementar limpieza automática de imágenes huérfanas al editar o borrar actividades (`public.unreferenced_image_paths()` + `pruneUnreferenced` en `cloud/storage.ts`).
- [x] Evaluar **Cloudflare Turnstile** en `/login` y documentar criterios objetivos de activación en `docs/SECURITY-GRC.md`.

### 2.3 Privacidad y GRC (Derechos ARCO / LFPDPPP / GDPR / BCP)

- [x] Implementar flujo de **eliminación total de cuenta** (_"Eliminar mi cuenta y todos mis datos"_ en `LibraryPage.vue` + `deleteAccount()` + `public.delete_my_account()`): borrado completo de `activity-images/<uid>/`, `activities`, pendientes locales y registro en `auth.users`.
- [x] Mantener la garantía de **privacidad de menores**: jugar y explorar nunca requiere cuenta ni recolecta PII (actualizado en `/privacy`).
- [x] Documentar modelo STRIDE, matriz OWASP/ASVS y plan **BCP/DRP** (RPO/RTO y runbook de respaldos `supabase db dump` + restauración) en `docs/SECURITY-GRC.md` y `SECURITY.md`.

---

## 3. V1.3 — Expansión de producto

- [ ] Nuevos tipos de actividad (cada uno con Editor, Player < 150 KB, Impresión B/N, importación CSV y landing `/crear/:slug`):
  - **Completar huecos** (_fill in the blanks_)
  - **Ordenar secuencias**
  - **Línea de tiempo**
- [ ] Agregar nuevos idiomas (prioridad: **Portugués**) siguiendo `CONTRIBUTING.md`.
- [ ] Evaluar **Modo aula en vivo** (proyectar + responder desde celular con código de sala sin cuenta, usando Cloudflare Durable Objects o Supabase Realtime).

---

## 4. V2.0 (Fase 6) — App móvil Android (Capacitor + Google Play)

Objetivo: llevar Ludix a Google Play Store con valor móvil real y soporte **100% offline**.

### 4.1 Empaquetado y experiencia móvil

- [x] Integrar **Capacitor** sobre el build web existente (`mx.ludix.app`, objetivo inicial: **Android / Google Play Store**).
- [x] Ajustes táctiles, _safe areas_ (`viewport-fit=cover` + `env(safe-area-inset-*)`), ícono adaptativo (`L+X` Carbón + Esmeralda), _splash screen_ y manejo del botón atrás físico de Android.
- [x] Compartir nativo con `@capacitor/share` (`src/core/platform.ts`) y soporte de **Android App Links / Deep Links** hacia `/play/:id` y `/explorar/:slug` (`AndroidManifest.xml`, `src/core/nativeApp.ts` y base `public/.well-known/assetlinks.json`).

### 4.2 Sección "Descargas" (offline en la app y en web)

- [x] Conectar la pestaña **Explorar** (`/explorar` y `/explorar/:slug`) con la Galería curada para guardar actividades completas en IndexedDB (`ludix-downloads`) sin cuenta y con _fallback_ automático al modo offline.
- [x] Crear la sección **Descargas** (`/descargas` y `/descargas/:slug`) para gestionar actividades guardadas offline:
  - Listar, filtrar y buscar actividades descargadas + indicador de espacio ocupado (`formatBytes`).
  - **Jugar sin internet** al instante (cero peticiones de red).
  - **Clonar al Editor** para personalizarla.
  - **Eliminar** descargas (individual o todas) para liberar almacenamiento.

### 4.3 Seguridad móvil (OWASP MASVS) y publicación en Google Play

- [x] Endurecer build Android: `allowBackup="false"`, `fullBackupContent="false"`, `usesCleartextTraffic="false"`, `network_security_config.xml`, `webContentsDebuggingEnabled: false`, `minifyEnabled` + `shrinkResources`, validación de origen en _App Links_ y ocultamiento de Google OAuth embebido en WebView (evita `403 disallowed_useragent`, manteniendo Email OTP).
- [x] Documentar guía paso a paso de build firmado `.aab`, _Data Safety_, `assetlinks.json` (SHA-256) y publicación en `docs/ANDROID-PLAY.md`.
- [ ] Probar en emulador/dispositivo desde Android Studio, firmar el `.aab`, completar la ficha en Google Play Console y pegar el `SHA-256` de Play App Signing en `public/.well-known/assetlinks.json`.
- [ ] Completar la **prueba cerrada** obligatoria de Google Play (mínimo 12 testers durante 14 días continuos) antes de pasar a producción.
- [ ] _(Si más adelante se suma iOS / App Store)_: agregar _Sign in with Apple_ junto a Google Sign-In.
