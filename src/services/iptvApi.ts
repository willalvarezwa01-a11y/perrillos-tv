import type {
  Category,
  LibraryData,
  LiveChannel,
  LiveStreamConfig,
  MovieDetail,
  MovieItem,
  SeriesDetail,
  SeriesItem,
  Session,
  StreamUa,
} from '../types';
import { filterCategoriesForKids, isBlockedTitle } from '../utils/contentFilters';
import { addedEpoch, decodeEpgText, durationText, ratingText, safeImageUrl, simpleHash, yearOf } from '../utils/formats';
import { parseM3uPlaylist } from './m3uParser';
import {
  cacheGet,
  cacheSet,
  getAccountKey,
  loadLiveCfg,
  loadStreamBase,
  loadStreamUa,
  saveLiveCfg,
  saveStreamBase,
  saveStreamUa,
} from './storage';

const LIST_TTL = 15 * 60 * 1000;
const DETAIL_TTL = 6 * 60 * 60 * 1000;
const enc = encodeURIComponent;

function buildApiUrl(session: Session, params: Record<string, string | number>): string {
  const base = (session.serverUrl || '').replace(/\/+$/, '');
  const q = new URLSearchParams({
    username: session.username || '',
    password: session.password || '',
  });
  for (const [k, v] of Object.entries(params)) {
    q.set(k, String(v));
  }
  return `${base}/player_api.php?${q.toString()}`;
}

export function buildProxyUrl(rawUrl: string, ua: StreamUa = 'web'): string {
  const uaSuffix = `&ua=${enc(ua)}`;
  return `/api/proxy?url=${enc(rawUrl)}${uaSuffix}`;
}

export function buildHlsProxyUrl(rawUrl: string, ua: StreamUa = 'web'): string {
  const uaSuffix = `&ua=${enc(ua)}`;
  return `/api/hlsp?url=${enc(rawUrl)}${uaSuffix}`;
}

/**
 * Keeps HTTP URLs intact for HTTP / Media Station X compatibility.
 * Only proxies when running under HTTPS against an HTTP stream (avoiding mixed-content blocks)
 * or when fallback proxy mode is explicitly requested.
 */
export function resolvePlaybackUrl(
  rawUrl: string,
  useProxy: boolean,
  ua: StreamUa = 'web'
): string {
  const isHttpsPage = typeof window !== 'undefined' && window.location.protocol === 'https:';
  const isHttpTarget = /^http:\/\//i.test(rawUrl);
  if (useProxy || (isHttpsPage && isHttpTarget)) {
    return buildHlsProxyUrl(rawUrl, ua);
  }
  return rawUrl;
}

async function fetchTextViaProxy(rawUrl: string, ua: StreamUa = 'web'): Promise<string> {
  const res = await fetch(buildProxyUrl(rawUrl, ua), { cache: 'no-store' });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  return res.text();
}

async function fetchJsonViaProxy<T>(rawUrl: string): Promise<T> {
  const res = await fetch(buildProxyUrl(rawUrl), { cache: 'no-store' });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  return (await res.json()) as T;
}

async function xtreamApi<T>(
  session: Session,
  params: Record<string, string | number>,
  ttl = LIST_TTL
): Promise<T> {
  const url = buildApiUrl(session, params);
  const accountKey = getAccountKey(session);
  const cacheKey = `${accountKey}:${simpleHash(url)}`;
  if (ttl > 0) {
    const cached = cacheGet<T>(cacheKey, ttl);
    if (cached !== null) return cached;
  }
  const data = await fetchJsonViaProxy<T>(url);
  if (ttl > 0) cacheSet(cacheKey, data);
  return data;
}

interface XtreamAuthResponse {
  user_info?: {
    auth?: string | number;
    status?: string;
    exp_date?: string;
    server_info?: XtreamServerInfo;
  };
  server_info?: XtreamServerInfo;
}

interface XtreamServerInfo {
  url?: string;
  server_protocol?: string;
  port?: string | number;
  https_port?: string | number;
}

function applyServerInfo(accountKey: string, data: XtreamAuthResponse): void {
  const si = data.server_info || data.user_info?.server_info;
  if (!si?.url) return;
  const host = String(si.url).trim().replace(/^https?:\/\//i, '').replace(/\/.*$/, '');
  if (!host) return;
  let proto = String(si.server_protocol || '').toLowerCase();
  if (proto !== 'http' && proto !== 'https') {
    proto = 'http';
  }
  const portRaw = proto === 'https' ? si.https_port || si.port : si.port;
  const port = String(portRaw || '').trim();
  const defPort = proto === 'https' ? '443' : '80';
  const hasPort = /:\d+$/.test(host);
  const base = `${proto}://${host}${!hasPort && port && port !== defPort ? `:${port}` : ''}`;
  saveStreamBase(accountKey, base);
}

export async function authenticateXtream(
  serverUrl: string,
  username: string,
  password: string,
  listName: string,
  remember: boolean
): Promise<Session> {
  const session: Session = {
    mode: 'xtream',
    serverUrl: serverUrl.replace(/\/+$/, ''),
    username,
    password,
    listName,
    remember,
  };
  const data = await fetchJsonViaProxy<XtreamAuthResponse>(buildApiUrl(session, {}));
  const info = data?.user_info;
  if (!info || String(info.auth) !== '1') {
    throw new Error('AUTH_FAILED');
  }
  applyServerInfo(getAccountKey(session), data);
  return session;
}

export async function authenticateM3u(m3uUrl: string, remember: boolean): Promise<Session> {
  const text = await fetchTextViaProxy(m3uUrl);
  if (!/^\s*#EXTM3U/i.test(text)) {
    throw new Error('NOT_M3U');
  }
  const session: Session = {
    mode: 'm3u',
    m3uUrl,
    remember,
  };
  const key = `m3u:${getAccountKey(session)}`;
  cacheSet(key, text);
  return session;
}

interface RawCategory {
  category_id?: string | number;
  category_name?: string;
}

interface RawLiveStream {
  stream_id?: string | number;
  num?: string | number;
  name?: string;
  stream_icon?: string;
  category_id?: string | number;
  direct_source?: string;
}

interface RawVodStream {
  stream_id?: string | number;
  name?: string;
  stream_icon?: string;
  rating?: string | number;
  rating_5based?: string | number;
  added?: string | number;
  container_extension?: string;
  category_id?: string | number;
}

interface RawSeries {
  series_id?: string | number;
  name?: string;
  cover?: string;
  plot?: string;
  cast?: string;
  genre?: string;
  rating?: string | number;
  rating_5based?: string | number;
  releaseDate?: string;
  last_modified?: string | number;
  backdrop_path?: string[];
  category_id?: string | number;
}

export async function loadLibrary(session: Session, kids: boolean): Promise<LibraryData> {
  const accountKey = getAccountKey(session);

  if (session.mode === 'm3u' && session.m3uUrl) {
    const m3uCacheKey = `m3u:${accountKey}`;
    let text = cacheGet<string>(m3uCacheKey, 10 * 60 * 1000);
    if (!text) {
      text = await fetchTextViaProxy(session.m3uUrl);
      if (!/^\s*#EXTM3U/i.test(text)) throw new Error('NOT_M3U');
      cacheSet(m3uCacheKey, text);
    }
    return parseM3uPlaylist(text, kids);
  }

  const serverBase = session.serverUrl || '';
  const [lc, liveRaw, vc, vodRaw, sc, seriesRaw] = await Promise.all([
    xtreamApi<RawCategory[]>(session, { action: 'get_live_categories' }),
    xtreamApi<RawLiveStream[]>(session, { action: 'get_live_streams' }),
    xtreamApi<RawCategory[]>(session, { action: 'get_vod_categories' }),
    xtreamApi<RawVodStream[]>(session, { action: 'get_vod_streams' }),
    xtreamApi<RawCategory[]>(session, { action: 'get_series_categories' }),
    xtreamApi<RawSeries[]>(session, { action: 'get_series' }),
  ]);

  const toCats = (raw: RawCategory[] | null | undefined): Category[] =>
    (Array.isArray(raw) ? raw : []).map((c) => ({
      id: String(c.category_id ?? ''),
      name: String(c.category_name ?? '').trim(),
    }));

  const allLiveCats = toCats(lc);
  const allVodCats = toCats(vc);
  const allSeriesCats = toCats(sc);

  const liveCatMap = new Map(allLiveCats.map((c) => [c.id, c.name]));
  const vodCatMap = new Map(allVodCats.map((c) => [c.id, c.name]));
  const seriesCatMap = new Map(allSeriesCats.map((c) => [c.id, c.name]));

  const allowedLiveCats = filterCategoriesForKids(allLiveCats, kids);
  const allowedVodCats = filterCategoriesForKids(allVodCats, kids);
  const allowedSeriesCats = filterCategoriesForKids(allSeriesCats, kids);

  const liveAllowedIds = new Set(allowedLiveCats.map((c) => c.id));
  const vodAllowedIds = new Set(allowedVodCats.map((c) => c.id));
  const seriesAllowedIds = new Set(allowedSeriesCats.map((c) => c.id));

  const live: LiveChannel[] = (Array.isArray(liveRaw) ? liveRaw : [])
    .filter((x) => {
      const catId = String(x.category_id ?? '');
      if (kids && (!liveAllowedIds.has(catId) || isBlockedTitle(x.name))) return false;
      return String(x.stream_id ?? '').trim().length > 0;
    })
    .map((x) => {
      const catId = String(x.category_id ?? '');
      return {
        id: String(x.stream_id).trim(),
        num: String(x.num ?? '').trim(),
        name: String(x.name || `Canal ${x.num || ''}`).trim(),
        icon: safeImageUrl(x.stream_icon, serverBase),
        categoryId: catId,
        categoryName: liveCatMap.get(catId) || '',
        direct: String(x.direct_source || '').trim() || undefined,
      };
    });

  const movies: MovieItem[] = (Array.isArray(vodRaw) ? vodRaw : [])
    .filter((x) => {
      const catId = String(x.category_id ?? '');
      if (kids && (!vodAllowedIds.has(catId) || isBlockedTitle(x.name))) return false;
      return String(x.stream_id ?? '').trim().length > 0;
    })
    .map((x) => {
      const catId = String(x.category_id ?? '');
      return {
        id: String(x.stream_id).trim(),
        name: String(x.name || '').trim(),
        poster: safeImageUrl(x.stream_icon, serverBase),
        rating: ratingText(x.rating ?? x.rating_5based),
        added: addedEpoch(x.added),
        ext: String(x.container_extension || 'mp4').replace(/^\./, '') || 'mp4',
        categoryId: catId,
        categoryName: vodCatMap.get(catId) || '',
      };
    });

  const series: SeriesItem[] = (Array.isArray(seriesRaw) ? seriesRaw : [])
    .filter((x) => {
      const catId = String(x.category_id ?? '');
      if (kids && (!seriesAllowedIds.has(catId) || isBlockedTitle(x.name))) return false;
      return String(x.series_id ?? '').trim().length > 0;
    })
    .map((x) => {
      const catId = String(x.category_id ?? '');
      const cover = safeImageUrl(x.cover, serverBase);
      const backdrop = Array.isArray(x.backdrop_path)
        ? safeImageUrl(x.backdrop_path[0], serverBase)
        : '';
      return {
        id: String(x.series_id).trim(),
        name: String(x.name || '').trim(),
        poster: cover,
        backdrop: backdrop || cover,
        plot: String(x.plot || '').trim(),
        cast: String(x.cast || '').trim(),
        genre: String(x.genre || '').trim(),
        rating: ratingText(x.rating ?? x.rating_5based),
        year: yearOf(x.releaseDate),
        added: addedEpoch(x.last_modified),
        categoryId: catId,
        categoryName: seriesCatMap.get(catId) || '',
      };
    });

  const usedLive = new Set(live.map((x) => x.categoryId));
  const usedVod = new Set(movies.map((x) => x.categoryId));
  const usedSeries = new Set(series.map((x) => x.categoryId));

  return {
    live,
    movies,
    series,
    liveCategories: allowedLiveCats.filter((c) => usedLive.has(c.id)),
    movieCategories: allowedVodCats.filter((c) => usedVod.has(c.id)),
    seriesCategories: allowedSeriesCats.filter((c) => usedSeries.has(c.id)),
  };
}

interface RawVodInfo {
  info?: {
    movie_image?: string;
    backdrop_path?: string | string[];
    genre?: string;
    plot?: string;
    description?: string;
    cast?: string;
    director?: string;
    rating?: string | number;
    duration?: string;
    duration_secs?: string | number;
    releasedate?: string;
    release_date?: string;
  };
  movie_data?: {
    container_extension?: string;
  };
}

export async function fetchMovieDetail(
  session: Session,
  movieId: string
): Promise<MovieDetail | null> {
  if (session.mode === 'm3u') return null;
  const res = await xtreamApi<RawVodInfo>(
    session,
    { action: 'get_vod_info', vod_id: movieId },
    DETAIL_TTL
  );
  const info = res?.info || {};
  const rawBackdrop = Array.isArray(info.backdrop_path)
    ? info.backdrop_path[0]
    : info.backdrop_path;
  return {
    plot: String(info.plot || info.description || '').trim(),
    genre: String(info.genre || '').trim(),
    year: yearOf(info.releasedate || info.release_date),
    duration: durationText(info.duration || info.duration_secs),
    cast: String(info.cast || '').trim(),
    director: String(info.director || '').trim(),
    rating: ratingText(info.rating),
    backdrop: safeImageUrl(rawBackdrop || info.movie_image, session.serverUrl),
    ext: res?.movie_data?.container_extension || undefined,
  };
}

interface RawSeriesInfo {
  info?: {
    name?: string;
    cover?: string;
    plot?: string;
    cast?: string;
    genre?: string;
    releaseDate?: string;
    rating?: string | number;
    backdrop_path?: string | string[];
  };
  episodes?: Record<
    string,
    Array<{
      id?: string | number;
      episode_num?: string | number;
      title?: string;
      container_extension?: string;
      info?: {
        plot?: string;
        duration?: string;
        duration_secs?: string | number;
        movie_image?: string;
      };
    }>
  >;
}

export async function fetchSeriesDetail(
  session: Session,
  series: SeriesItem
): Promise<SeriesDetail | null> {
  if (session.mode === 'm3u') return null;
  const res = await xtreamApi<RawSeriesInfo>(
    session,
    { action: 'get_series_info', series_id: series.id },
    DETAIL_TTL
  );
  const info = res?.info || {};
  const rawBackdrop = Array.isArray(info.backdrop_path)
    ? info.backdrop_path[0]
    : info.backdrop_path;
  const episodesMap = res?.episodes || {};
  const seasonNums = Object.keys(episodesMap)
    .map(Number)
    .filter((n) => Number.isFinite(n))
    .sort((a, b) => a - b);

  const seasons = seasonNums.map((seasonNum) => {
    const rawList = episodesMap[String(seasonNum)] || [];
    const sorted = rawList
      .slice()
      .sort((a, b) => (Number(a.episode_num) || 0) - (Number(b.episode_num) || 0));
    return {
      season: seasonNum,
      episodes: sorted.map((ep) => ({
        id: String(ep.id ?? ''),
        seriesId: series.id,
        seriesName: series.name,
        seriesPoster: series.poster,
        season: seasonNum,
        episodeNum: Number(ep.episode_num) || 1,
        title: String(ep.title || '').trim(),
        duration: durationText(ep.info?.duration || ep.info?.duration_secs),
        plot: String(ep.info?.plot || '').trim(),
        image: safeImageUrl(ep.info?.movie_image, session.serverUrl) || series.poster,
        ext: String(ep.container_extension || 'mp4').replace(/^\./, '') || 'mp4',
      })),
    };
  });

  return {
    plot: String(info.plot || series.plot || '').trim(),
    genre: String(info.genre || series.genre || '').trim(),
    year: yearOf(info.releaseDate || series.year),
    cast: String(info.cast || series.cast || '').trim(),
    rating: ratingText(info.rating) || series.rating,
    backdrop: safeImageUrl(rawBackdrop || info.cover, session.serverUrl) || series.poster,
    seasons,
  };
}

export interface EpgNow {
  title: string;
  range: string;
}

export async function fetchShortEpg(session: Session, streamId: string): Promise<EpgNow | null> {
  if (session.mode === 'm3u') return null;
  try {
    const data = await xtreamApi<{
      epg_listings?: Array<{
        title?: string;
        now_playing?: string | number;
        start_timestamp?: string | number;
        stop_timestamp?: string | number;
      }>;
    }>(session, { action: 'get_short_epg', stream_id: streamId, limit: 2 }, 2 * 60 * 1000);
    const listings = data?.epg_listings || [];
    const current = listings.find((x) => String(x.now_playing) === '1') || listings[0];
    if (!current) return null;
    const title = decodeEpgText(current.title);
    const start = Number(current.start_timestamp);
    const stop = Number(current.stop_timestamp);
    let range = '';
    if (start && stop && stop > start) {
      const fmt = (ts: number) =>
        new Date(ts * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      range = `${fmt(start)} – ${fmt(stop)}`;
    }
    return { title, range };
  } catch {
    return null;
  }
}

function getMediaBase(session: Session): string {
  const key = getAccountKey(session);
  const cfg = loadLiveCfg(key);
  if (cfg) return cfg.origin;
  return loadStreamBase(key) || session.serverUrl || '';
}

export function buildLiveStreamUrl(
  session: Session,
  item: { id: string; url?: string; direct?: string },
  ignoreDirect = false
): string {
  if (!ignoreDirect && item.direct) return item.direct;
  if (item.url) return item.url;
  const key = getAccountKey(session);
  const cfg = loadLiveCfg(key);
  if (cfg) {
    const prefix = cfg.prefix === '' ? '' : '/live';
    return `${cfg.origin}${prefix}/${enc(cfg.user)}/${enc(cfg.pass)}/${enc(item.id)}.${cfg.ext}`;
  }
  const base = getMediaBase(session);
  return `${base}/live/${enc(session.username || '')}/${enc(session.password || '')}/${enc(item.id)}.m3u8`;
}

export function buildMovieStreamUrl(
  session: Session,
  item: { id: string; ext?: string; url?: string }
): string {
  if (item.url) return item.url;
  const base = getMediaBase(session);
  const ext = (item.ext || 'mp4').replace(/^\./, '');
  return `${base}/movie/${enc(session.username || '')}/${enc(session.password || '')}/${enc(item.id)}.${ext}`;
}

export function buildEpisodeStreamUrl(
  session: Session,
  item: { id: string; ext?: string; url?: string }
): string {
  if (item.url) return item.url;
  const base = getMediaBase(session);
  const ext = (item.ext || 'mp4').replace(/^\./, '');
  return `${base}/series/${enc(session.username || '')}/${enc(session.password || '')}/${enc(item.id)}.${ext}`;
}

export interface ProbeResult {
  ok?: boolean;
  status?: number;
  contentType?: string;
  finalHost?: string;
  head?: string;
  error?: string;
  isM3u8?: boolean;
  isVideo?: boolean;
  blockedByWaf?: boolean;
}

export async function probeStream(rawUrl: string, ua: StreamUa = 'web'): Promise<ProbeResult | null> {
  try {
    const uaSuffix = `&ua=${enc(ua)}`;
    const res = await fetch(`/api/probe?url=${enc(rawUrl)}${uaSuffix}`, { cache: 'no-store' });
    if (!res.ok) return null;
    return (await res.json()) as ProbeResult;
  } catch {
    return null;
  }
}

export interface LiveFallbackResult {
  found: { url: string; ua: StreamUa } | null;
  blockedByWaf: boolean;
  lastStatus?: number;
  lastContentType?: string;
  httpsDirectCandidate?: string;
}

function swapUrlProtocol(raw: string): string {
  if (/^http:\/\//i.test(raw)) return raw.replace(/^http:\/\//i, 'https://');
  if (/^https:\/\//i.test(raw)) return raw.replace(/^https:\/\//i, 'http://');
  return raw;
}

export async function findWorkingLiveUrl(
  session: Session,
  streamId: string,
  originalUrl?: string
): Promise<LiveFallbackResult> {
  const key = getAccountKey(session);
  const currentUa = loadStreamUa(key);
  const allUas: StreamUa[] = ['web', 'iptv', 'vlc', 'ffmpeg', 'none'];
  const uaOrder: StreamUa[] = [currentUa, ...allUas.filter((u) => u !== currentUa)];

  let blockedByWaf = false;
  let lastStatus: number | undefined;
  let lastContentType: string | undefined;

  const verify = async (candidateUrl: string): Promise<StreamUa | null> => {
    for (const ua of uaOrder) {
      const p = await probeStream(candidateUrl, ua);
      if (!p) continue;
      if (p.status) lastStatus = p.status;
      if (p.contentType) lastContentType = p.contentType;
      if (p.blockedByWaf || (p.status === 403 && /text\/html/i.test(p.contentType || ''))) {
        blockedByWaf = true;
      }
      if (p.status && p.status < 400) {
        const ct = (p.contentType || '').toLowerCase();
        if (p.isM3u8 || p.isVideo || /mpegurl|video/.test(ct) || /^#EXTM3U/.test(p.head || '')) {
          saveStreamUa(key, ua);
          return ua;
        }
      }
      // On 403 WAF HTML block, stop hammering other UAs on identical URL once we tried web+iptv+vlc
      if (blockedByWaf && ua === 'vlc') break;
    }
    return null;
  };

  if (session.mode === 'm3u' || !session.serverUrl) {
    if (originalUrl) {
      const matched = await verify(originalUrl);
      if (matched) {
        return { found: { url: originalUrl, ua: matched }, blockedByWaf: false };
      }
      const swapped = swapUrlProtocol(originalUrl);
      if (swapped !== originalUrl) {
        const matchedSwap = await verify(swapped);
        if (matchedSwap) {
          return { found: { url: swapped, ua: matchedSwap }, blockedByWaf: false };
        }
      }
    }
    const httpsCandidate =
      originalUrl && /^http:\/\//i.test(originalUrl) ? swapUrlProtocol(originalUrl) : undefined;
    return { found: null, blockedByWaf, lastStatus, lastContentType, httpsDirectCandidate: httpsCandidate };
  }

  const cfg = loadLiveCfg(key);
  const rawBases = Array.from(
    new Set(
      [cfg?.origin, loadStreamBase(key), session.serverUrl].filter(
        (v): v is string => Boolean(v)
      )
    )
  );
  const bases = Array.from(
    new Set(rawBases.flatMap((b) => [b, swapUrlProtocol(b)]))
  );

  // If panel has direct_source returning 403, we specifically try standard Xtream paths without direct_source
  const userEnc = enc(session.username || '');
  const passEnc = enc(session.password || '');
  const idEnc = enc(streamId);

  const prefixes: Array<'live' | ''> = ['live', ''];
  const exts: Array<'m3u8' | 'ts'> = ['m3u8', 'ts'];

  for (const base of bases) {
    for (const prefix of prefixes) {
      for (const ext of exts) {
        const pathPrefix = prefix === 'live' ? '/live' : '';
        const candidate = `${base}${pathPrefix}/${userEnc}/${passEnc}/${idEnc}.${ext}`;
        const matchedUa = await verify(candidate);
        if (matchedUa) {
          const newCfg: LiveStreamConfig = {
            origin: base,
            user: session.username || '',
            pass: session.password || '',
            ext,
            prefix,
          };
          saveLiveCfg(key, newCfg);
          return { found: { url: candidate, ua: matchedUa }, blockedByWaf: false };
        }
      }
    }
    // If every candidate on this base is WAF-blocked (403 text/html), skip redundant prefix combos on same host
    if (blockedByWaf && bases.indexOf(base) >= 1) break;
  }

  // Last-resort candidate for client-side direct HTTPS fetch (bypasses datacenter IP blocks!)
  const firstBase = rawBases[0] || session.serverUrl;
  const httpsBase = /^http:\/\//i.test(firstBase) ? swapUrlProtocol(firstBase) : firstBase;
  const httpsDirectCandidate = `${httpsBase}/live/${userEnc}/${passEnc}/${idEnc}.m3u8`;

  return { found: null, blockedByWaf, lastStatus, lastContentType, httpsDirectCandidate };
}
