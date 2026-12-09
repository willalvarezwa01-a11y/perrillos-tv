// Perrillos TV - servidor local con proxy para evitar bloqueos CORS del panel.
// Uso: node server.mjs  (o doble clic en start-server.bat)
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { Readable } from 'node:stream';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 8787);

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

async function handleProxy(req, res, url) {
  const target = url.searchParams.get('url');
  if (!target) return send(res, 400, 'missing url');
  let targetUrl;
  try {
    targetUrl = new URL(target);
  } catch {
    return send(res, 400, 'bad url');
  }
  if (!/^https?:$/.test(targetUrl.protocol)) return send(res, 400, 'bad protocol');

  const headers = { 'user-agent': 'VLC/3.0.20 LibVLC/3.0.20' };
  if (req.headers.range) headers.range = req.headers.range;

  let upstream;
  try {
    upstream = await fetch(targetUrl, { headers, redirect: 'follow' });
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
  if (upstream.body) {
    Readable.fromWeb(upstream.body).pipe(res);
  } else {
    res.end();
  }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');

  if (url.pathname === '/healthz') return send(res, 200, 'ok');
  if (url.pathname === '/proxy') return handleProxy(req, res, url);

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
