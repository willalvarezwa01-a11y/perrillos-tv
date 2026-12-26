# Perrillos TV

Aplicación web IPTV reescrita en **React + TypeScript + Vite + Tailwind CSS + Express**, totalmente compatible con **HTTP** y **Media Station X (MSX)**.

## Características

- **Acceso dual**: Xtream Codes (servidor, usuario, contraseña y nombre de lista opcional) y listas M3U.
- **Perfiles múltiples**: hasta 3 perfiles por cuenta con selector de avatar, Modo Niños y PIN parental de 4 dígitos (hash SHA-256).
- **Catálogo completo**: Inicio (destacado, continuar viendo, favoritos, recién añadidos, top películas y top series), TV en vivo, Películas, Series (con temporadas y episodios) y Buscador instantáneo.
- **Filtros**: por categoría, favoritos y agrupación por plataforma (Netflix, Disney+, Max, Prime Video, Apple TV+, Paramount+, Star+, Crunchyroll y Vix).
- **Reproductor HLS integrado**: `hls.js` empaquetado localmente, EPG en vivo, control de progreso/reanudación en VOD, navegación de canales/episodios y respaldo automático por proxy `/api/hlsp`.
- **Tema e idioma**: Dark / Light y soporte completo en Español, English y Português.
- **Compatibilidad HTTP y Media Station X**:
  - No fuerza redirecciones ni conversiones a `https://`.
  - Navegación con control remoto (flechas, Enter, Espacio, Escape/Atrás) y anillos de foco visibles.
  - Descriptor nativo para Media Station X disponible en `/msx/start.json`.

## Uso en Media Station X (HTTP)

1. Abre **Media Station X** en tu Smart TV / Android TV / TV Box.
2. Ve a **Settings → Start Parameter → Setup**.
3. Introduce la URL HTTP de tu servidor apuntando a `/msx/start.json` (por ejemplo: `http://TU-IP:3000/msx/start.json`).
4. También puedes copiar esta URL directamente desde **Configuración → Media Station X (HTTP)** dentro de la app.

## Scripts

```bash
npm run dev      # Servidor de desarrollo (Express + Vite en puerto 3000)
npm run build    # Compila la app en dist/
npm run start    # Inicia server.ts en puerto 3000
npm run lint     # Verificación de tipos TypeScript
```

## Endpoints del servidor

- `GET /api/healthz` — Estado del servidor.
- `GET /api/proxy?url=...` — Proxy HTTP/HTTPS para listas y APIs Xtream/M3U.
- `GET /api/hlsp?url=...` — Proxy HLS que reescribe playlists `.m3u8` y segmentos.
- `GET /api/probe?url=...` — Diagnóstico rápido de streams.
- `GET /msx/start.json` — Descriptor de inicio para Media Station X.

Powered by CodeMaster.
