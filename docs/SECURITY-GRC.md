# Seguridad, DevSecOps y GRC — Ludix

Este documento describe los controles técnicos de seguridad, privacidad y continuidad operativa implementados en **Ludix** (`https://ludix.mx`), alineados con **OWASP Top 10 / ASVS (L1–L2)**, **NIST SSDF**, **LFPDPPP (Derechos ARCO)** y **GDPR**.

---

## 1. Modelo de amenazas (STRIDE)

| Componente                                      | Amenaza principal                                                         | Controles implementados                                                                                                                                                                                                                                                                                                                                                                            |
| ----------------------------------------------- | ------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Autenticación (`/login`)**                    | _Spoofing_ / abuso de envío SMTP                                          | Google OAuth 2.0 + Email OTP / Magic Link vía Supabase Auth y Resend con SPF/DKIM/DMARC. Sin contraseñas almacenadas.                                                                                                                                                                                                                                                                              |
| **Actividades (`public.activities`)**           | _Elevation of Privilege_ (BOLA / IDOR) y _Tampering_                      | Row Level Security (RLS) estricto por `owner_id = auth.uid()`. Trigger `activities_before_write` impide transferir `owner_id`. `check-access.mjs` valida todas las políticas en CI contra un Supabase real.                                                                                                                                                                                        |
| **Enlaces compartidos (`get_public_activity`)** | _Information Disclosure_ / enumeración                                    | `anon` no puede listar la tabla `activities`; solo accede a una actividad concreta por UUID vía RPC `SECURITY DEFINER` cuando `is_public = true`. Las imágenes externas se filtran con `keepImages()` para evitar _tracking pixels_.                                                                                                                                                               |
| **Storage (`activity-images`)**                 | _Denial of Service_ (agotamiento de cuota) y carga de archivos maliciosos | Límite de 1 MB/archivo (`file_size_limit`), cuota acumulada por cuenta (**100 archivos / 50 MB**) vía `can_upload_image()` sin parámetros (evita BOLA), regex estricto `<uid>/<hash>.jpg`, validación de _magic bytes_ JPEG (`FF D8 FF`) en cliente, limpieza de huérfanas vía `unreferenced_image_paths()` y entrega desde dominio aislado `*.supabase.co` con `X-Content-Type-Options: nosniff`. |
| **Exportación HTML offline**                    | _Tampering_ / XSS almacenado                                              | Escapado de `</script>` y `<` en el JSON embebido (`export.ts`), prohibición de SVG en `data:image/` (`DATA_IMAGE_PATTERN`) y validación completa de esquema con **Valibot** antes de renderizar o importar.                                                                                                                                                                                       |
| **Borrador asistido por IA (Nivel 1)**          | Abuso de costos / _Prompt Injection_                                      | Flujo _Prompt-to-CSV_ 100 % en cliente (\$0 servidor, sin API keys). La salida pegada pasa solo por `parseCsv` + `importRows` + límites de `LIMITS` (nunca se interpreta HTML ni código).                                                                                                                                                                                                          |
| **Worker `ludix-keep-alive`**                   | _Repudiation_ / abuso de RPC                                              | Solo invoca `public.heartbeat()` (limitado en DB a 1 escritura cada 12 h sobre una tabla de 1 fila con RLS cerrado). Logs y trazas habilitados en Cloudflare Workers.                                                                                                                                                                                                                              |

---

## 2. Matriz OWASP Top 10 / ASVS y Supply Chain

- **A01 — Broken Access Control (ASVS V4):** RLS obligatorio en `public.activities`, `public.keep_alive` y `storage.objects`; privilegios revocados a `public`/`anon` por defecto; suite de verificación automatizada en [scripts/check-access.mjs](../scripts/check-access.mjs) ejecutada en cada PR y push a `main`.
- **A02 — Cryptographic Failures (ASVS V6/V9):** HTTPS forzado con `Strict-Transport-Security` (HSTS) en [public/_headers](../public/_headers); hashes SHA-256 para direccionamiento de imágenes; cero secretos en cliente (solo `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY` pública).
- **A03 — Injection / XSS (ASVS V5):** Validación estricta con **Valibot** en `validateActivity` / `importActivityJson`; consultas parametrizadas vía PostgREST y `set search_path = ''` en todas las funciones SQL; `Content-Security-Policy` restrictiva con `object-src 'none'` y `frame-ancestors 'none'` (salvo `/embed/*`).
- **A04 — Insecure Design:** Límite atómico de 500 actividades por cuenta con `pg_advisory_xact_lock` (previene _race conditions_), tope de 300 KB por JSON, cuota acumulada de 100 imágenes / 50 MB por cuenta y limpieza de imágenes huérfanas.
- **A05 — Security Misconfiguration:** Cabeceras `CSP`, `HSTS`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy` y `Permissions-Policy` en [public/_headers](../public/_headers).
- **A06 — Vulnerable & Outdated Components (NIST SSDF):**
  - **Dependabot** ([.github/dependabot.yml](../.github/dependabot.yml)) revisando semanalmente `npm` y `github-actions`.
  - **GitHub CodeQL SAST** ([.github/workflows/codeql.yml](../.github/workflows/codeql.yml)) con `queries: security-extended` sobre JavaScript/TypeScript.
  - **`pnpm audit --audit-level=high`** en [.github/workflows/ci.yml](../.github/workflows/ci.yml).
- **Validación de _magic bytes_ en servidor (trade-off documentado):** La validación de firma JPEG (`FF D8 FF`) se ejecuta en cliente antes de subir (`isValidJpegBlob` en `src/core/images.ts`). Debido a que las subidas van directo a Supabase Storage (arquitectura sin proxy de \$0), la defensa en profundidad en servidor se apoya en `allowed_mime_types = ['image/jpeg']`, regex estricto `<uid>/<hash>.jpg`, cuota de 50 MB / 100 archivos, `X-Content-Type-Options: nosniff`, aislamiento de origen (`*.supabase.co`) y renderizado exclusivo dentro de etiquetas `<img>`. Si en el futuro se detecta abuso de binarios falsificados, se interpondrá una Supabase Edge Function o Cloudflare Worker que inspeccione `FF D8 FF` antes de firmar la subida.

---

## 3. Privacidad, Derechos ARCO (LFPDPPP), GDPR y Protección de Menores

- **Minimización de datos y privacidad de menores:** Jugar actividades (incluidas las compartidas y la galería `/explorar`), crear, imprimir y exportar HTML **no requiere cuenta ni recopila PII**. Los estudiantes nunca necesitan registrarse.
- **Sin publicidad ni cookies de rastreo:** Solo se utiliza Cloudflare Web Analytics (sin cookies ni perfilado individual) y almacenamiento local estrictamente técnico para sesión e idioma.
- **Derecho de Cancelación / Supresión (ARCO / GDPR Art. 17 / requisito Google Play):** Cualquier persona con cuenta puede eliminar permanentemente todos sus datos desde **Mis actividades → Cuenta y privacidad → Eliminar mi cuenta** (confirmación escribiendo su correo):
  1. Se eliminan todos los archivos de su carpeta `activity-images/<uid>/` mediante la API de Storage.
  2. Se invoca el RPC `public.delete_my_account()`, que borra todas sus filas en `public.activities` y su registro en `auth.users`.
  3. Se limpian copias locales pendientes en IndexedDB y se cierra la sesión.

---

## 4. Evaluación de Cloudflare Turnstile en `/login`

Actualmente `/login` no incluye CAPTCHA para mantener una experiencia sin fricción y accesible. **Criterio de activación:** se habilitará Cloudflare Turnstile (integración nativa de Supabase Auth) si ocurre cualquiera de estos indicadores:

- Consumo diario superior al 50 % de la cuota gratuita de Resend SMTP por solicitudes automatizadas.
- Picos anómalos de errores `429` o altas de cuentas desechables en los logs de Supabase Auth.

---

## 5. Continuidad del Negocio y Recuperación ante Desastres (BCP / DRP)

### Objetivos de recuperación

| Componente                                 | RPO (pérdida máxima)                                                                        | RTO (tiempo de recuperación) | Mecanismo principal                                                                                         |
| ------------------------------------------ | ------------------------------------------------------------------------------------------- | ---------------------------- | ----------------------------------------------------------------------------------------------------------- |
| **Código y frontend (`ludix.mx`)**         | 0 (Git en GitHub + copias locales)                                                          | < 15 minutos                 | Re-despliegue automático en Cloudflare Pages desde `main` o rollback a un deployment previo.                |
| **Catálogo curado (`/explorar`)**          | 0 (versionado en Git)                                                                       | < 15 minutos                 | Incluido en `public/catalog/*.json` y pre-renderizado en build.                                             |
| **Base de datos Postgres (Supabase Free)** | ≤ 24 h (planificado con respaldo lógico) / ≤ 7 días mientras el volumen de cuentas sea bajo | < 2 horas                    | Respaldos lógicos con `supabase db dump` / `pg_dump` + migraciones reproducibles en `supabase/migrations/`. |
| **Imágenes (`activity-images`)**           | Dependiente del respaldo externo del bucket                                                 | < 2 horas                    | Los usuarios pueden conservar copias editables `.json` y HTML offline autocontenidos.                       |

### Procedimiento de respaldo y prueba de restauración (Supabase Postgres)

> Un respaldo no probado no es un respaldo. Ejecutar al menos una vez al mes (o antes de cualquier migración destructiva) y probar la restauración en un Supabase local (`supabase start`).

```bash
# 1. Respaldo lógico de esquema y datos (guardar cifrado fuera del repo, nunca en Git)
supabase db dump --db-url "$SUPABASE_DB_URL" -f ludix-schema-$(date +%Y%m%d).sql
supabase db dump --db-url "$SUPABASE_DB_URL" --data-only -f ludix-data-$(date +%Y%m%d).sql

# 2. Prueba de restauración sobre instancia local limpia
pnpm dlx supabase@latest start
psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" -f ludix-data-YYYYMMDD.sql
```

### Plan de rollback en producción

1. **Frontend (Cloudflare Pages):** _Deployments → seleccionar último build verde → Rollback to this deployment_.
2. **Worker (`ludix-keep-alive`):** `wrangler rollback` desde `workers/keep-alive/`.
3. **Migraciones SQL:** todas las migraciones nuevas deben ser compatibles hacia atrás con el build anterior antes de eliminar columnas o funciones.
