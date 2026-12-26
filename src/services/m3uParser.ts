import type { Category, LiveChannel, MovieItem, SeriesItem } from '../types';
import { isBlockedTitle, isKidsCategory } from '../utils/contentFilters';

interface ParsedEntry {
  id: string;
  name: string;
  group: string;
  poster: string;
  categoryId: string;
  url: string;
  ext: string;
  num: string;
}

function parseExtinfLine(line: string): { name: string; logo: string; group: string } {
  const body = line.slice(line.indexOf(':') + 1);
  let inQuotes = false;
  let commaIdx = -1;
  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    if (ch === '"') inQuotes = !inQuotes;
    else if (ch === ',' && !inQuotes) {
      commaIdx = i;
      break;
    }
  }
  const head = commaIdx >= 0 ? body.slice(0, commaIdx) : body;
  const label = commaIdx >= 0 ? body.slice(commaIdx + 1).trim() : '';
  const attrs: Record<string, string> = {};
  head.replace(/([\w-]+)="([^"]*)"/g, (match, k: string, v: string) => {
    attrs[k.toLowerCase()] = v;
    return match;
  });
  return {
    name: (attrs['tvg-name'] || label || '').trim(),
    logo: attrs['tvg-logo'] || '',
    group: (attrs['group-title'] || '').trim(),
  };
}

export function parseM3uPlaylist(
  text: string,
  kids: boolean
): {
  live: LiveChannel[];
  movies: MovieItem[];
  series: SeriesItem[];
  liveCategories: Category[];
  movieCategories: Category[];
  seriesCategories: Category[];
} {
  const buckets: Record<'live' | 'movies' | 'series', ParsedEntry[]> = {
    live: [],
    movies: [],
    series: [],
  };
  const seen: Record<'live' | 'movies' | 'series', Set<string>> = {
    live: new Set(),
    movies: new Set(),
    series: new Set(),
  };

  let info: { name: string; logo: string; group: string } | null = null;
  let index = 0;

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    if (/^#EXTINF/i.test(line)) {
      info = parseExtinfLine(line);
      continue;
    }
    if (line.startsWith('#')) continue;
    if (!/^https?:\/\//i.test(line)) {
      info = null;
      continue;
    }

    const url = line;
    const kind: 'live' | 'movies' | 'series' = /\/(movie|vod)\//i.test(url)
      ? 'movies'
      : /\/series\//i.test(url)
        ? 'series'
        : /\.(mp4|mkv|avi|webm)(\?|$)/i.test(url) && !/\/(live|series)\//i.test(url)
          ? 'movies'
          : 'live';

    const extMatch = url.match(/\.([a-z0-9]{2,5})(?:\?.*)?$/i);
    const ext = (extMatch ? extMatch[1] : kind === 'live' ? 'm3u8' : 'mp4').toLowerCase();
    const base = (url.split('?')[0].split('/').pop() || '').replace(/\.[a-z0-9]{2,5}$/i, '');
    index++;

    let id = base || String(index);
    if (seen[kind].has(id)) id = `${id}-${index}`;
    seen[kind].add(id);

    const group = info?.group || 'General';
    const name = (info?.name || base || `Item ${index}`).trim();

    if (!kids || (isKidsCategory(group) && !isBlockedTitle(name))) {
      buckets[kind].push({
        id,
        name,
        group,
        poster: info?.logo || '',
        categoryId: `g:${kind}:${group}`,
        url,
        ext,
        num: String(buckets[kind].length + 1),
      });
    }
    info = null;
  }

  const buildCats = (items: ParsedEntry[]): Category[] => {
    const map = new Map<string, string>();
    items.forEach((it) => map.set(it.categoryId, it.group));
    return Array.from(map, ([id, name]) => ({ id, name }));
  };

  return {
    live: buckets.live.map((it) => ({
      id: it.id,
      num: it.num,
      name: it.name,
      icon: it.poster,
      categoryId: it.categoryId,
      categoryName: it.group,
      url: it.url,
      ext: it.ext,
    })),
    movies: buckets.movies.map((it) => ({
      id: it.id,
      name: it.name,
      poster: it.poster,
      rating: '',
      added: 0,
      ext: it.ext,
      categoryId: it.categoryId,
      categoryName: it.group,
      url: it.url,
    })),
    series: buckets.series.map((it) => ({
      id: it.id,
      name: it.name,
      poster: it.poster,
      plot: '',
      cast: '',
      genre: '',
      rating: '',
      year: '',
      added: 0,
      categoryId: it.categoryId,
      categoryName: it.group,
      url: it.url,
      ext: it.ext,
    })),
    liveCategories: buildCats(buckets.live),
    movieCategories: buildCats(buckets.movies),
    seriesCategories: buildCats(buckets.series),
  };
}
