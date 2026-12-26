import dns from 'node:dns/promises';
import net from 'node:net';
import path from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { Request, Response } from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const HOST = '0.0.0.0';
const isProd = process.env.NODE_ENV === 'production';

type UaKey = 'web' | 'iptv' | 'vlc' | 'ffmpeg' | 'none';

const UA_VLC = 'VLC/3.0.20 LibVLC/3.0.20';
const UA_IPTV = 'IPTVSmartersPro';
const UA_FFMPEG = 'Lavf/60.16.100';
const UA_WEB =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const UA_FALLBACK_ORDER: readonly UaKey[] = ['web', 'iptv', 'vlc', 'ffmpeg', 'none'];
const MAX_REDIRECTS = 5;

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'metadata.google.internal',
  'metadata.goog',
  'metadata',
  'instance-data',
]);

function normalizeUaKey(uaParam: string | undefined): UaKey {
  if (uaParam === 'vlc' || uaParam === 'iptv' || uaParam === 'ffmpeg' || uaParam === 'none' || uaParam === 'web') {
    return uaParam;
  }
  return 'web';
}

function pickUa(uaKey: UaKey): string {
  switch (uaKey) {
    case 'vlc':
      return UA_VLC;
    case 'iptv':
      return UA_IPTV;
    case 'ffmpeg':
      return UA_FFMPEG;
    case 'none':
      return '';
    case 'web':
    default:
      return UA_WEB;
  }
}

function buildUpstreamHeaders(uaKey: UaKey, req: Request, target: URL): Record<string, string> {
  const headers: Record<string, string> = {};
  const ua = pickUa(uaKey);
  if (ua) headers['user-agent'] = ua;
  if (uaKey === 'web') {
    headers['accept'] = 'application/vnd.apple.mpegurl, application/x-mpegURL, video/*, */*;q=0.8';
    headers['accept-language'] = 'es-ES,es;q=0.9,en;q=0.8';
    headers['referer'] = `${target.origin}/`;
  } else {
    headers['accept'] = '*/*';
  }
  const range = req.headers.range;
  if (typeof range === 'string' && range) headers['range'] = range;
  return headers;
}

function isRetryableStatus(status: number): boolean {
  return status === 401 || status === 403 || status === 406 || status === 415 || status === 503;
}

function looksHtmlOrChallenge(ct: string, text: string): boolean {
  if (/text\/html/i.test(ct)) return true;
  return /^\s*(<!doctype html|<html|error\s+\d+|just a moment)/i.test(text);
}

function guessMediaType(u: URL): string {
  const p = u.pathname.toLowerCase();
  if (p.endsWith('.ts')) return 'video/mp2t';
  if (p.endsWith('.m4s') || p.endsWith('.mp4') || p.endsWith('.m4v')) return 'video/mp4';
  if (p.endsWith('.aac')) return 'audio/aac';
  if (p.endsWith('.vtt')) return 'text/vtt';
  if (p.endsWith('.m3u8')) return 'application/vnd.apple.mpegurl';
  return '';
}

function isPrivateIpv4(ip: string): boolean {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
  if (a === 127) return true; // 127.0.0.0/8 loopback
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local / metadata
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12 private
  if (a === 192 && b === 0 && parts[2] === 0) return true; // 192.0.0.0/24
  if (a === 192 && b === 168) return true; // 192.168.0.0/16 private
  if (a === 198 && (b === 18 || b === 19)) return true; // 198.18.0.0/15 benchmark
  if (a >= 224) return true; // multicast & reserved
  return false;
}

function isPrivateIpv6(ip: string): boolean {
  const lower = ip.toLowerCase();
  if (lower === '::' || lower === '::1') return true;
  // IPv4-mapped IPv6 (e.g. ::ffff:127.0.0.1 or ::ffff:7f00:1)
  if (lower.startsWith('::ffff:')) {
    const rest = lower.slice(7);
    if (net.isIPv4(rest)) return isPrivateIpv4(rest);
    const hexParts = rest.split(':');
    if (hexParts.length === 2) {
      const hi = parseInt(hexParts[0], 16);
      const lo = parseInt(hexParts[1], 16);
      if (!Number.isNaN(hi) && !Number.isNaN(lo)) {
        const ipv4 = `${(hi >> 8) & 255}.${hi & 255}.${(lo >> 8) & 255}.${lo & 255}`;
        return isPrivateIpv4(ipv4);
      }
    }
    return true;
  }
  const firstHextet = parseInt(lower.split(':')[0] || '0', 16);
  if ((firstHextet & 0xfe00) === 0xfc00) return true; // fc00::/7 ULA
  if ((firstHextet & 0xffc0) === 0xfe80) return true; // fe80::/10 link-local
  if ((firstHextet & 0xff00) === 0xff00) return true; // ff00::/8 multicast
  return false;
}

function isBlockedIp(ip: string): boolean {
  const version = net.isIP(ip);
  if (version === 4) return isPrivateIpv4(ip);
  if (version === 6) return isPrivateIpv6(ip);
  return true;
}

async function validateTargetUrl(raw: string): Promise<{ url?: URL; error?: string }> {
  let target: URL;
  try {
    target = new URL(raw);
  } catch {
    return { error: 'Invalid URL' };
  }
  if (target.protocol !== 'http:' && target.protocol !== 'https:') {
    return { error: 'Only HTTP and HTTPS protocols are allowed' };
  }
  if (target.username || target.password) {
    return { error: 'Embedded URL credentials are not allowed' };
  }
  const hostname = target.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (!hostname) {
    return { error: 'Missing hostname' };
  }
  if (
    BLOCKED_HOSTNAMES.has(hostname) ||
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal')
  ) {
    return { error: 'Target host is not allowed' };
  }
  if (net.isIP(hostname)) {
    if (isBlockedIp(hostname)) {
      return { error: 'Target IP address is not allowed' };
    }
    return { url: target };
  }
  try {
    const records = await dns.lookup(hostname, { all: true });
    if (!records.length) {
      return { error: 'Could not resolve hostname' };
    }
    for (const rec of records) {
      if (isBlockedIp(rec.address)) {
        return { error: 'Resolved IP address is not allowed' };
      }
    }
  } catch {
    return { error: 'DNS lookup failed' };
  }
  return { url: target };
}

async function safeUpstreamFetch(
  initialTarget: URL,
  req: Request,
  uaKey: UaKey,
  timeoutMs = 20000
): Promise<{ upstream: globalThis.Response; finalUrl: URL }> {
  let current = initialTarget;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const headers = buildUpstreamHeaders(uaKey, req, current);

    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(new Error('timeout')), timeoutMs);
    let upstream: globalThis.Response;
    try {
      upstream = await fetch(current, {
        headers,
        redirect: 'manual',
        signal: ctrl.signal,
      });
    } finally {
      clearTimeout(timer);
    }

    if (
      upstream.status >= 300 &&
      upstream.status < 400 &&
      upstream.headers.has('location')
    ) {
      const loc = upstream.headers.get('location') || '';
      try {
        await upstream.body?.cancel();
      } catch {
        // ignore cancel error
      }
      if (hop >= MAX_REDIRECTS) {
        throw new Error('Too many redirects');
      }
      const nextRaw = new URL(loc, current).href;
      const check = await validateTargetUrl(nextRaw);
      if (!check.url) {
        throw new Error(check.error || 'Redirect blocked');
      }
      current = check.url;
      continue;
    }

    return { upstream, finalUrl: current };
  }
  throw new Error('Too many redirects');
}

async function pipeWebBody(upstream: globalThis.Response, res: Response): Promise<void> {
  if (!upstream.body) {
    res.end();
    return;
  }
  try {
    await pipeline(
      Readable.fromWeb(upstream.body as import('node:stream/web').ReadableStream),
      res
    );
  } catch {
    try {
      res.destroy();
    } catch {
      // ignore destroy error
    }
  }
}

function forwardStreamHeaders(
  upstream: globalThis.Response,
  res: Response,
  contentType: string
): void {
  res.status(upstream.status);
  res.setHeader('content-type', contentType);
  res.setHeader('cache-control', 'no-store');
  res.setHeader('x-content-type-options', 'nosniff');
  for (const h of ['content-length', 'content-range', 'accept-ranges']) {
    const v = upstream.headers.get(h);
    if (v) res.setHeader(h, v);
  }
}

function getQueryString(val: unknown): string {
  return typeof val === 'string' ? val : '';
}

async function createServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.get('/api/healthz', (_req: Request, res: Response) => {
    res.type('text/plain').send('ok');
  });

  // Media Station X (MSX) launcher descriptor for HTTP & smart TV access
  app.options('/msx/start.json', (_req: Request, res: Response) => {
    res.setHeader('access-control-allow-origin', '*');
    res.setHeader('access-control-allow-methods', 'GET, OPTIONS');
    res.setHeader('access-control-allow-headers', '*');
    res.status(204).end();
  });

  app.get('/msx/start.json', (req: Request, res: Response) => {
    const protoHeader = getQueryString(req.headers['x-forwarded-proto']).split(',')[0].trim();
    const protocol = protoHeader === 'https' ? 'https' : 'http';
    const rawHost =
      getQueryString(req.headers['x-forwarded-host']).split(',')[0].trim() ||
      getQueryString(req.headers.host).trim();
    const safeHost = /^[a-zA-Z0-9.\-:\[\]]+$/.test(rawHost) ? rawHost : '';
    const origin = safeHost ? `${protocol}://${safeHost}` : `http://localhost:${PORT}`;

    res.setHeader('access-control-allow-origin', '*');
    res.setHeader('cache-control', 'no-cache');
    res.json({
      name: 'Perrillos TV',
      version: '1.0.4',
      parameter: `menu:${origin}/msx/start.json`,
      welcome: 'none',
      note: 'Perrillos TV — HTTP & Media Station X',
      headline: 'Perrillos TV',
      pages: [
        {
          items: [
            {
              title: 'Abrir Perrillos TV',
              titleFooter: 'TV en vivo, Películas y Series',
              icon: 'tv',
              image: `${origin}/images/banner-640.jpg`,
              action: `link:${origin}/`,
            },
          ],
        },
      ],
    });
  });

  app.get('/api/proxy', async (req: Request, res: Response) => {
    const rawUrl = getQueryString(req.query.url);
    if (!rawUrl) {
      res.status(400).type('text/plain').send('Missing url');
      return;
    }
    const validation = await validateTargetUrl(rawUrl);
    if (!validation.url) {
      res.status(400).type('text/plain').send(validation.error || 'Invalid url');
      return;
    }

    const uaKey = normalizeUaKey(getQueryString(req.query.ua));
    try {
      const { upstream } = await safeUpstreamFetch(validation.url, req, uaKey);
      const contentType = upstream.headers.get('content-type') || 'application/octet-stream';
      forwardStreamHeaders(upstream, res, contentType);
      await pipeWebBody(upstream, res);
    } catch {
      if (!res.headersSent) {
        res.status(502).type('text/plain').send('Upstream connection failed');
      }
    }
  });

  app.get('/api/hlsp', async (req: Request, res: Response) => {
    const rawUrl = getQueryString(req.query.url);
    if (!rawUrl) {
      res.status(400).type('text/plain').send('Missing url');
      return;
    }
    const validation = await validateTargetUrl(rawUrl);
    if (!validation.url) {
      res.status(400).type('text/plain').send(validation.error || 'Invalid url');
      return;
    }

    const requestedUa = normalizeUaKey(getQueryString(req.query.ua));
    const uaCandidates: UaKey[] = [
      requestedUa,
      ...UA_FALLBACK_ORDER.filter((u) => u !== requestedUa),
    ];

    const swapScheme = (t: URL): URL => {
      const alt = new URL(t.href);
      alt.protocol = t.protocol === 'https:' ? 'http:' : 'https:';
      return alt;
    };

    const urlCandidates: URL[] = [validation.url];
    const swapped = swapScheme(validation.url);
    const swappedCheck = await validateTargetUrl(swapped.href);
    if (swappedCheck.url) {
      urlCandidates.push(swappedCheck.url);
    }

    let matchedUa: UaKey = requestedUa;
    let target = validation.url;
    let upstream: globalThis.Response | null = null;
    let finalUrl = target;
    let lastStatus = 0;
    let lastCt = '';
    let playlistText: string | null = null;

    outer: for (const candidateUrl of urlCandidates) {
      const looksM3u8Url = /\.m3u8?(\?|$)/i.test(candidateUrl.pathname + candidateUrl.search);
      for (let i = 0; i < uaCandidates.length; i++) {
        const uaKey = uaCandidates[i];
        const isRetry = candidateUrl !== validation.url || i > 0;
        try {
          const r = await safeUpstreamFetch(candidateUrl, req, uaKey, isRetry ? 8000 : 14000);
          const ct = (r.upstream.headers.get('content-type') || '').toLowerCase();
          lastStatus = r.upstream.status;
          lastCt = ct;

          if (isRetryableStatus(r.upstream.status)) {
            await r.upstream.body?.cancel().catch(() => {});
            continue;
          }

          if (/mpegurl/.test(ct) || looksM3u8Url) {
            const text = await r.upstream.text();
            if (/^\s*#EXTM3U/.test(text)) {
              upstream = r.upstream;
              finalUrl = r.finalUrl;
              target = candidateUrl;
              matchedUa = uaKey;
              playlistText = text;
              break outer;
            }
            if (looksHtmlOrChallenge(ct, text) || !r.upstream.ok) {
              continue;
            }
            upstream = r.upstream;
            finalUrl = r.finalUrl;
            target = candidateUrl;
            matchedUa = uaKey;
            playlistText = text;
            break outer;
          }

          if (r.upstream.ok && !/text\/html/i.test(ct)) {
            upstream = r.upstream;
            finalUrl = r.finalUrl;
            target = candidateUrl;
            matchedUa = uaKey;
            break outer;
          }

          await r.upstream.body?.cancel().catch(() => {});
        } catch {
          // try next UA / scheme
        }
      }
    }

    if (!upstream) {
      res.setHeader('x-upstream-status', String(lastStatus || 0));
      if (lastCt) res.setHeader('x-upstream-ct', lastCt.split(';')[0]);
      res
        .status(lastStatus === 403 ? 403 : 502)
        .type('text/plain')
        .send(
          lastStatus
            ? `Upstream rejected stream (HTTP ${lastStatus}${lastCt ? ` · ${lastCt.split(';')[0]}` : ''})`
            : 'Upstream server did not respond'
        );
      return;
    }

    if (playlistText === null) {
      const upstreamType = upstream.headers.get('content-type') || '';
      const resolvedType =
        !upstreamType || /octet-stream|text\/plain/.test(upstreamType)
          ? guessMediaType(target) || 'application/octet-stream'
          : upstreamType;
      forwardStreamHeaders(upstream, res, resolvedType);
      await pipeWebBody(upstream, res);
      return;
    }

    if (!/^\s*#EXTM3U/.test(playlistText)) {
      res
        .status(upstream.status === 403 ? 403 : 502)
        .type('text/plain')
        .send(`Upstream did not return a valid HLS playlist (HTTP ${upstream.status}).`);
      return;
    }

    const uaSuffix = `&ua=${encodeURIComponent(matchedUa)}`;
    const base = finalUrl;
    const wrap = (abs: string) => `/api/hlsp?url=${encodeURIComponent(abs)}${uaSuffix}`;
    const lines = playlistText.split(/\r?\n/).map((line) => {
      const trimmed = line.trim();
      if (!trimmed) return line;
      if (trimmed.startsWith('#')) {
        return line.replace(/URI="([^"]+)"/g, (match, uri: string) => {
          try {
            const abs = new URL(uri, base);
            if (abs.protocol !== 'http:' && abs.protocol !== 'https:') return match;
            return `URI="${wrap(abs.href)}"`;
          } catch {
            return match;
          }
        });
      }
      try {
        const abs = new URL(trimmed, base);
        if (abs.protocol !== 'http:' && abs.protocol !== 'https:') return line;
        return wrap(abs.href);
      } catch {
        return line;
      }
    });

    res.status(200);
    res.setHeader('content-type', 'application/vnd.apple.mpegurl');
    res.setHeader('cache-control', 'no-store');
    res.setHeader('x-content-type-options', 'nosniff');
    res.setHeader('x-matched-ua', matchedUa);
    res.send(lines.join('\n'));
  });

  app.get('/api/probe', async (req: Request, res: Response) => {
    const rawUrl = getQueryString(req.query.url);
    if (!rawUrl) {
      res.status(400).json({ ok: false, error: 'Missing url' });
      return;
    }
    const validation = await validateTargetUrl(rawUrl);
    if (!validation.url) {
      res.status(400).json({ ok: false, error: validation.error || 'Invalid url' });
      return;
    }

    const uaKey = normalizeUaKey(getQueryString(req.query.ua));
    try {
      const { upstream, finalUrl } = await safeUpstreamFetch(validation.url, req, uaKey, 6000);
      let head = '';
      if (upstream.body) {
        const reader = upstream.body.getReader();
        try {
          const { value } = await reader.read();
          if (value) {
            head = Buffer.from(value)
              .subarray(0, 300)
              .toString('utf-8')
              .replace(/[^\x09\x0A\x0D\x20-\x7E]/g, '.');
          }
          await reader.cancel();
        } catch {
          // ignore read error
        }
      }
      const contentType = upstream.headers.get('content-type') || '';
      const isM3u8 = /mpegurl/i.test(contentType) || /^\s*#EXTM3U/.test(head);
      const isVideo = /video\/|audio\/|mp2t|octet-stream/i.test(contentType) && !/text\/html/i.test(contentType);
      const blockedByWaf =
        (upstream.status === 403 || upstream.status === 401 || upstream.status === 503) &&
        looksHtmlOrChallenge(contentType, head);
      res.json({
        ok: upstream.ok,
        status: upstream.status,
        contentType,
        finalHost: finalUrl.host,
        head,
        isM3u8,
        isVideo,
        blockedByWaf,
      });
    } catch {
      res.json({ ok: false, error: 'Connection failed' });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(
      express.static(distDir, {
        index: false,
        setHeaders: (res, filePath) => {
          const base = path.basename(filePath);
          if (base === 'sw.js' || base === 'registerSW.js' || base === 'manifest.webmanifest') {
            res.setHeader('cache-control', 'no-cache');
          }
        },
      })
    );
    app.get(/^(?!\/api\/|\/msx\/).*/, (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, HOST, () => {
    console.log(`Perrillos TV listening on http://${HOST}:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
