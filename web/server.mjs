// Perrillos TV - servidor local/hosting con proxy para evitar bloqueos CORS del panel
// y proxy HLS (/hlsp) que reescribe playlists para que Safari reproduzca el canal.
// Uso: node server.mjs  (o doble clic en start-server.bat)
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 8787);
const UA = 'VLC/3.0.20 LibVLC/3.0.20';
const UA_WEB = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

function requestUa(url) {
  const k = url.searchParams.get('ua');
  if (k === 'web') return UA_WEB;
  if (k === 'none') return '';
  return UA;
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8'
};

function send(res, code, text) {
  res.writeHead(code, { 'content-type': 'text/plain; charset=utf-8' });
  res.end(text);
}

function guessType(u) {
  const p = u.pathname.toLowerCase();
  if (p.endsWith('.ts')) return 'video/mp2t';
  if (p.endsWith('.m4s') || p.endsWith('.mp4') || p.endsWith('.m4v')) return 'video/mp4';
  if (p.endsWith('.aac')) return 'audio/aac';
  if (p.endsWith('.vtt')) return 'text/vtt';
  return '';
}

function parseTarget(url) {
  const raw = url.searchParams.get('url');
  if (!raw) return { error: 'missing url' };
  let target;
  try {
    target = new URL(raw);
  } catch {
    return { error: 'bad url' };
  }
  if (!/^https?:$/.test(target.protocol)) return { error: 'bad protocol' };
  return { target };
}

async function upstreamFetch(target, req, ua, timeoutMs) {
  const headers = {};
  if (ua !== '') headers['user-agent'] = ua || UA;
  if (req.headers.range) headers.range = req.headers.range;
  // El timeout vale solo hasta recibir cabeceras: una pelicula o un segmento
  // lento no debe cortarse a mitad de la descarga.
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(new Error('timeout')), timeoutMs || 20000);
  try {
    return await fetch(target, { headers, redirect: 'follow', signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

// Copia el cuerpo upstream al cliente sin tumbar el proceso si el upstream
// aborta a mitad de un segmento (antes el 'error' sin manejar mataba el server).
async function pipeBody(upstream, res) {
  if (!upstream.body) { res.end(); return; }
  try {
    await pipeline(Readable.fromWeb(upstream.body), res);
  } catch {
    try { res.destroy(); } catch {}
  }
}

async function handleProxy(req, res, url) {
  const { target, error } = parseTarget(url);
  if (error) return send(res, 400, error);

  let upstream;
  try {
    upstream = await upstreamFetch(target, req, requestUa(url));
  } catch (e) {
    return send(res, 502, 'proxy error: ' + (e && e.message ? e.message : 'unknown'));
  }

  const out = {
    'content-type': upstream.headers.get('content-type') || 'application/octet-stream',
    'access-control-allow-origin': '*',
    'cache-control': 'no-store'
  };
  for (const h of ['content-length', 'content-range', 'accept-ranges']) {
    const v = upstream.headers.get(h);
    if (v) out[h] = v;
  }
  res.writeHead(upstream.status, out);
  await pipeBody(upstream, res);
}

// Reescribe una playlist HLS para que playlist y segmentos pasen por este servidor.
async function handleHls(req, res, url) {
  const parsed = parseTarget(url);
  if (parsed.error) return send(res, 400, parsed.error);
  let target = parsed.target;
  const ua = requestUa(url);

  const tryFetch = async (t) => {
    try { return await upstreamFetch(t, req, ua); } catch { return null; }
  };
  const swapScheme = (t) => {
    const alt = new URL(t.href);
    alt.protocol = t.protocol === 'https:' ? 'http:' : 'https:';
    return alt;
  };

  let upstream = await tryFetch(target);
  if (!upstream) {
    const alt = swapScheme(target);
    upstream = await tryFetch(alt);
    if (!upstream) return send(res, 502, 'proxy error: el panel no respondio');
    target = alt;
  }

  const ct = (upstream.headers.get('content-type') || '').toLowerCase();
  const looksPlaylist = /mpegurl/.test(ct) || /\.m3u8?(\?|$)/i.test(target.pathname + target.search || '');

  if (!looksPlaylist) {
    const upstreamType = upstream.headers.get('content-type') || '';
    const out = {
      'content-type': (!upstreamType || /octet-stream|text\/plain/.test(upstreamType))
        ? (guessType(target) || 'application/octet-stream')
        : upstreamType,
      'access-control-allow-origin': '*',
      'cache-control': 'no-store'
    };
    for (const h of ['content-length', 'content-range', 'accept-ranges']) {
      const v = upstream.headers.get(h);
      if (v) out[h] = v;
    }
    res.writeHead(upstream.status, out);
    await pipeBody(upstream, res);
    return;
  }

  let text = await upstream.text();
  if (!/^\s*#EXTM3U/.test(text)) {
    const alt = swapScheme(target);
    const up2 = await tryFetch(alt);
    const text2 = up2 ? await up2.text() : '';
    if (up2 && /^\s*#EXTM3U/.test(text2)) {
      upstream = up2;
      target = alt;
      text = text2;
    } else {
      res.writeHead(502, { 'content-type': 'text/plain; charset=utf-8' });
      return res.end(
        'El panel no devolvio una playlist HLS (HTTP ' + upstream.status +
        ', tipo ' + (upstream.headers.get('content-type') || '?') + ').\n\n' +
        text.slice(0, 400)
      );
    }
  }

  const base = new URL(upstream.url || target.href);
  const wrap = (abs) => '/hlsp?url=' + encodeURIComponent(abs);
  const lines = text.split(/\r?\n/).map((line) => {
    const s = line.trim();
    if (!s) return line;
    if (s.startsWith('#')) {
      return line.replace(/URI="([^"]+)"/g, (m, u) => {
        try { return 'URI="' + wrap(new URL(u, base).href) + '"'; } catch { return m; }
      });
    }
    try { return wrap(new URL(s, base).href); } catch { return line; }
  });

  res.writeHead(200, {
    'content-type': 'application/vnd.apple.mpegurl',
    'cache-control': 'no-store',
    'access-control-allow-origin': '*'
  });
  res.end(lines.join('\n'));
}

// Diagnostico: estado/tipo/primeros bytes del stream real consultado por el servidor.
async function handleProbe(req, res, url) {
  const { target, error } = parseTarget(url);
  if (error) return send(res, 400, error);

  let upstream;
  try {
    upstream = await upstreamFetch(target, req, requestUa(url), 6000);
  } catch (e) {
    res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'access-control-allow-origin': '*' });
    return res.end(JSON.stringify({ ok: false, error: String(e && e.message || e) }));
  }

  let head = '';
  try {
    if (upstream.body) {
      const reader = upstream.body.getReader();
      const { value } = await reader.read();
      if (value) head = Buffer.from(value).slice(0, 300).toString('utf-8').replace(/[^\x09\x0A\x0D\x20-\x7E]/g, '.');
      try { await reader.cancel(); } catch {}
    }
  } catch {}

  res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'access-control-allow-origin': '*' });
  res.end(JSON.stringify({
    ok: upstream.ok,
    status: upstream.status,
    contentType: upstream.headers.get('content-type') || '',
    finalUrl: upstream.url || target.href,
    head
  }));
}

async function route(req, res) {
  const url = new URL(req.url, 'http://localhost');

  if (url.pathname === '/healthz') return send(res, 200, 'ok');
  if (url.pathname === '/proxy') return handleProxy(req, res, url);
  if (url.pathname === '/hlsp') return handleHls(req, res, url);
  if (url.pathname === '/probe') return handleProbe(req, res, url);

  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    return send(res, 400, 'bad path');
  }
  if (pathname === '/' || pathname === '') pathname = '/index.html';

  const filePath = path.normalize(path.join(ROOT, pathname));
  if (!filePath.startsWith(ROOT)) return send(res, 403, 'forbidden');

  let data;
  try {
    data = await readFile(filePath);
  } catch {
    return send(res, 404, 'not found');
  }
  const ext = path.extname(filePath).toLowerCase();
  const cacheControl = ext === '.html' || ext === '.js' || ext === '.css' || ext === '.webmanifest'
    ? 'no-cache'
    : 'public, max-age=86400';
  res.writeHead(200, {
    'content-type': MIME[ext] || 'application/octet-stream',
    'cache-control': cacheControl
  });
  res.end(data);
}

const server = http.createServer((req, res) => {
  route(req, res).catch(() => {
    try {
      if (!res.headersSent) send(res, 500, 'server error');
      else res.destroy();
    } catch {}
  });
});

server.listen(PORT, '0.0.0.0', () => {
  const nets = os.networkInterfaces();
  const addresses = [];
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) addresses.push(net.address);
    }
  }
  console.log('');
  console.log('  Perrillos TV - servidor web listo');
  console.log('  ----------------------------------');
  console.log('  En esta PC:      http://localhost:' + PORT);
  addresses.forEach((ip) => {
    console.log('  En tu iPhone:    http://' + ip + ':' + PORT);
  });
  console.log('');
  console.log('  Abre esa URL en Safari (iPhone) y toca Compartir >');
  console.log('  "Anadir a pantalla de inicio" para instalar la app.');
  console.log('');
  console.log('  Deja esta ventana abierta mientras uses la app.');
  console.log('  Ctrl+C para detener.');
});
