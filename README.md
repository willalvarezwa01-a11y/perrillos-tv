# Perrillos TV

App IPTV para Android y Android TV (Kotlin + Jetpack Compose + Media3/ExoPlayer).
Misma APK para móvil, tablet y TV: incluye `LEANBACK_LAUNCHER` y banner de TV.

## Estado actual

- Listo: login Xtream, perfiles con filtro infantil, Inicio, Películas, Series y detalles.
- Pendiente (pantallas placeholder): TV en vivo, reproductor VOD y Configuración real.

## Versiones

- compileSdk / targetSdk: **36 (Android 16)**
- minSdk: **23 (Android 6.0)**
- AGP 8.10.1 · Gradle 8.11.1 · Kotlin 2.0.21 · JDK 17

## Compilar la APK

Requisitos: JDK 17 y Android SDK 36 (Platform 36 + Build-Tools 36.0.0).

### Android Studio

1. Abre la carpeta del proyecto y espera el Sync.
2. `Build > Build App Bundle(s) / APK(s) > Build APK(s)`.

### Línea de comandos

```bash
# Windows
gradlew.bat assembleDebug
gradlew.bat assembleRelease
```

Salidas:

- Debug: `app/build/outputs/apk/debug/app-debug.apk`
- Release firmado: `app/build/outputs/apk/release/app-release.apk`

El SDK se toma de `local.properties`. La release usa `keystore.properties`
(keystore en `keystore/perrillos-release.jks`, alias `perrillos`). Las
contraseñas viven solo en `keystore.properties` y ese archivo **no se sube**
al repo.

## Instalar

Móvil/tablet (USB con depuración activada):

```bash
adb install -r app/build/outputs/apk/debug/app-debug.apk
```

Android TV:

1. Activa «Orígenes desconocidos» / depuración USB o de red.
2. Por red: `adb connect 192.168.1.XX:5555`
3. `adb install -r app-debug.apk`
   También puedes copiar la APK con un gestor de archivos (p. ej. «Send files to TV»).

La APK debug se instala en cualquier Android; la release también, siempre que
se firme (ya está configurado).

## Actualizaciones OTA

`UpdateManager` consulta `AppConstants.UPDATE_MANIFEST_URL` y espera un JSON:

```json
{
  "versionCode": 2,
  "versionName": "1.0.1",
  "apkUrl": "https://tu-dominio.com/perrillos-tv-1.0.1.apk",
  "changelog": "Mejoras y correcciones"
}
```

Sustituye la URL de `AppConstants.kt` por tu `version.json` real (hay un
ejemplo en `version.json`). La descarga usa `DownloadManager` y la instalación
`FileProvider` + permiso `REQUEST_INSTALL_PACKAGES`.

## Web (iPhone / navegador) — PWA

La versión web vive en `web/`: app completa (login, perfiles, niños/PIN, TV en
vivo, películas, series, buscador, reproductor HLS) e instalable como PWA.

### En tu red local

1. Doble clic en `web/start-server.bat` (requiere Node.js 18+).
2. Abre la URL `http://IP:8787` que imprime en Safari del iPhone.
3. Compartir > «Añadir a pantalla de inicio».

### Publicar en GitHub

**Opción A — GitHub Pages (solo archivos estáticos).**

1. Crea un repositorio en github.com (privado si lo prefieres).
2. Sube el proyecto (GitHub Desktop: *Add existing repository* > *Publish*;
   o por consola con `git init`, `git add`, `git commit`, `git push`).
3. En el repo: Settings > Pages > Build and deployment > Source:
   **GitHub Actions**. El workflow `.github/workflows/deploy-pages.yml` publica
   `web/` en `https://TU-USUARIO.github.io/TU-REPO/`.

Ojo: Pages no ejecuta Node, así que no hay proxy CORS. Si el panel bloquea
CORS, el login/listas fallarán (los streams suelen reproducir igual).

**Opción B — Render (recomendada para usar fuera de casa).** Render corre el
Node incluido (`server.mjs`), que sirve la app **y** el proxy CORS.

1. Sube el repo a GitHub (paso 2 de la opción A).
2. En render.com: New > Web Service > conecta el repo.
   El `render.yaml` ya define: runtime node, `node web/server.mjs`,
   health check `/healthz`.
3. Al terminar obtienes `https://perrillos-tv.onrender.com` con HTTPS; ábrela
   en Safari y «Añadir a pantalla de inicio».

Plan free de Render: se duerme tras ~15 min sin uso; la primera carga puede
tardar ~30-60 s. HTTPS es requisito para que el service worker funcione.
