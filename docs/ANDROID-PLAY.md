# Ludix para Android (`mx.ludix.app`) — Guía de Build y Google Play Store

Guía operativa para compilar, probar y publicar la app móvil Android de **Ludix** construida con **Capacitor** sobre el build web de `ludix.mx`.

---

## 1. Flujo diario de desarrollo (Android Studio)

Cada vez que cambies código web (`src/` o `public/`) y quieras reflejarlo en Android:

```bash
pnpm android:sync   # Ejecuta pnpm build y copia dist/ + plugins a android/
pnpm android:open   # Abre la carpeta android/ en Android Studio
```

Dentro de Android Studio:

1. Espera a que termine **Gradle Sync** (la primera vez descarga el Android SDK y dependencias de Gradle).
2. Selecciona un emulador Android (API 33–35) o conecta un teléfono físico con **Depuración USB**.
3. Pulsa **Run (▶)** para probar:
   - **Explorar → Guardar sin internet → Descargas** (activa modo avión y verifica que juegue 100 % offline).
   - **Botón atrás físico** de Android (regresa en el historial antes de cerrar la app).
   - **Iniciar sesión** con correo + código OTP de 8 dígitos _(el botón de Google OAuth se oculta automáticamente en el WebView nativo porque Google bloquea OAuth embebido con `403 disallowed_useragent`)_.
   - **Compartir** una actividad (abre la hoja nativa de Android con enlace `https://ludix.mx/play/...`).

---

## 2. Controles de seguridad móvil aplicados (OWASP MASVS)

- **MASVS-STORAGE:** `android:allowBackup="false"` y `android:fullBackupContent="false"` en `AndroidManifest.xml` impiden extraer la sesión o IndexedDB vía `adb backup`.
- **MASVS-NETWORK:** `android:usesCleartextTraffic="false"` + `res/xml/network_security_config.xml` (`cleartextTrafficPermitted="false"`) y `allowMixedContent: false` en `capacitor.config.ts` exigen HTTPS en todo tráfico.
- **MASVS-PLATFORM:** `parseDeepLinkPath()` en `src/core/nativeApp.ts` valida que los _Android App Links_ entrantes pertenezcan estrictamente a `https://ludix.mx` / `https://www.ludix.mx`.
- **MASVS-RESILIENCE:** `webContentsDebuggingEnabled: false` en `capacitor.config.ts`; `minifyEnabled true` y `shrinkResources true` en `android/app/build.gradle` para builds `release`.
- **Secretos de firma:** `*.jks`, `*.keystore` y `keystore.properties` están bloqueados en `.gitignore`. **Nunca** subas la llave de firma al repositorio.

---

## 3. Generar el Android App Bundle (`.aab`) firmado para Google Play

1. Crea una carpeta fuera del repositorio (por ejemplo `~/keys/ludix/`) para resguardar la llave de subida (_upload key_) con respaldo seguro en un gestor de contraseñas.
2. En Android Studio: **Build → Generate Signed App Bundle / APK… → Android App Bundle**.
3. Crea un nuevo keystore (`~/keys/ludix/ludix-upload.jks`, alias `ludix-upload`) con contraseña fuerte y guárdalo con respaldo.
4. Elige variante **`release`** y genera `android/app/release/app-release.aab`.
5. Antes de cada nueva subida a Google Play, incrementa `versionCode` (entero consecutivo: `1`, `2`, `3`…) y `versionName` en `android/app/build.gradle`.

---

## 4. Activar Android App Links (`assetlinks.json`)

Una vez creada la app `mx.ludix.app` en **Google Play Console** con **Play App Signing** activado:

1. Ve a **Google Play Console → Probar y lanzar → Configuración → Integridad de la app → Firma de apps de Google Play**.
2. Copia la **huella digital del certificado SHA-256** (formato `AA:BB:CC:...`).
3. Reemplaza el contenido de `public/.well-known/assetlinks.json` con:

```json
[
  {
    "relation": ["delegate_permission/common.handle_all_urls"],
    "target": {
      "namespace": "android_app",
      "package_name": "mx.ludix.app",
      "sha256_cert_fingerprints": ["REEMPLAZAR_CON_TU_SHA256_DE_PLAY_APP_SIGNING"]
    }
  }
]
```

4. Haz commit y push a `main` para que Cloudflare Pages publique `https://ludix.mx/.well-known/assetlinks.json`.
5. Verifica en Android con `adb shell pm get-app-links mx.ludix.app` o la herramienta oficial _Statement List Generator and Tester_ de Google.

---

## 5. Checklist de publicación en Google Play Console

1. **Ficha de tienda:**
   - Nombre: **Ludix — Actividades educativas**
   - Categoría: **Educación** (Gratis, sin anuncios, sin compras dentro de la app).
   - Ícono 512×512 (`public/icon-512.png`), gráfico de funciones 1024×500 y capturas móviles de Portada, Explorar, Descargas y un juego activo.
2. **Política de privacidad y Eliminación de cuenta (obligatorio):**
   - URL de privacidad: `https://ludix.mx/privacy`
   - URL de eliminación de cuenta: `https://ludix.mx/activities` (flujo real implementado: **Mis actividades → Cuenta y privacidad → Eliminar mi cuenta**).
3. **Declaración de Seguridad de datos (_Data Safety_):**
   - ¿La app recopila o comparte datos de usuarios? **Sí** (solo de forma **opcional** si la persona crea cuenta).
   - Datos recopilados: **Dirección de correo electrónico** (propósito: _Funcionalidad de la app / Administración de la cuenta_; opcional; cifrado en tránsito; se puede solicitar eliminación desde la app) y **Contenido generado por el usuario** (actividades e imágenes guardadas en la nube solo si inicia sesión).
   - Datos compartidos con terceros: **Ninguno**.
   - Anuncios: **No contiene anuncios**.
4. **Prueba cerrada obligatoria (cuentas personales de Google Play):**
   - Crea un lanzamiento en **Pruebas cerradas (Closed testing)** subiendo el `.aab`.
   - Agrega al menos **12 testers** (idealmente 15–18 para tener margen) mediante lista de correos o Google Group.
   - Mantén al menos **12 testers suscritos de forma continua durante 14 días** antes de solicitar acceso a **Producción**.
