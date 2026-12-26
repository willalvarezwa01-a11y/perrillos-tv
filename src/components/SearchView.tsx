import React, { useEffect, useMemo, useState } from 'react';
import { Loader2, Search, X } from 'lucide-react';
import type { DetailTarget, Language, LibraryData, LiveChannel } from '../types';
import { translate } from '../i18n';
import { normalizeText } from '../utils/contentFilters';
import { ChannelTile, MediaRow, PosterCard } from './MediaCards';

export function SearchView({
  lang,
  library,
  loading,
  favorites,
  onToggleFav,
  onOpenDetail,
  onPlayChannel,
}: {
  lang: Language;
  library: LibraryData | null;
  loading: boolean;
  favorites: Set<string>;
  onToggleFav: (key: string) => void;
  onOpenDetail: (target: DetailTarget) => void;
  onPlayChannel: (channel: LiveChannel, list: LiveChannel[]) => void;
}) {
  const t = (k: Parameters<typeof translate>[1], repl?: Record<string, string | number>) =>
    translate(lang, k, repl);

  const [rawQuery, setRawQuery] = useState('');
  const [query, setQuery] = useState('');

  useEffect(() => {
    const id = window.setTimeout(() => setQuery(rawQuery), 160);
    return () => window.clearTimeout(id);
  }, [rawQuery]);

  const normalized = normalizeText(query).trim();

  const results = useMemo(() => {
    if (!library || !normalized) {
      return { channels: [], movies: [], series: [] };
    }
    const channels = library.live
      .filter((c) => normalizeText(`${c.name} ${c.num} ${c.categoryName || ''}`).includes(normalized))
      .slice(0, 24);
    const movies = library.movies
      .filter((m) => normalizeText(`${m.name} ${m.categoryName || ''}`).includes(normalized))
      .slice(0, 30);
    const series = library.series
      .filter((s) => normalizeText(`${s.name} ${s.categoryName || ''}`).includes(normalized))
      .slice(0, 30);
    return { channels, movies, series };
  }, [library, normalized]);

  const hasResults =
    results.channels.length > 0 || results.movies.length > 0 || results.series.length > 0;

  return (
    <div className="max-w-[1480px] mx-auto pt-4 sm:pt-6">
      <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-fg px-4 sm:px-8 mb-4">
        {t('navSearch')}
      </h1>

      <div className="px-4 sm:px-8 mb-4">
        <div className="flex items-center gap-3 max-w-xl h-13 px-4 rounded-full bg-surface border border-outline focus-within:border-coral transition-colors">
          <Search className="w-5 h-5 text-coral shrink-0" />
          <input
            type="search"
            value={rawQuery}
            onChange={(e) => setRawQuery(e.target.value)}
            placeholder={t('searchHint')}
            autoFocus
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            className="flex-1 min-w-0 bg-transparent text-fg text-sm sm:text-base outline-none placeholder:text-muted/60"
          />
          {rawQuery && (
            <button
              type="button"
              onClick={() => {
                setRawQuery('');
                setQuery('');
              }}
              aria-label={t('close')}
              className="w-8 h-8 rounded-full flex items-center justify-center text-muted hover:text-fg"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {!normalized ? (
        <div className="py-16 text-center text-muted text-sm px-6">{t('searchIdle')}</div>
      ) : loading ? (
        <div className="py-16 flex flex-col items-center justify-center gap-3 text-muted">
          <Loader2 className="w-7 h-7 animate-spin text-coral" />
          <span className="text-sm">{t('loading')}</span>
        </div>
      ) : !hasResults ? (
        <div className="py-16 text-center text-muted text-sm px-6">
          {t('searchNoResults', { q: rawQuery.trim() })}
        </div>
      ) : (
        <>
          {results.channels.length > 0 && (
            <MediaRow title={t('searchChannels')}>
              {results.channels.map((ch) => {
                const fk = `live:${ch.id}`;
                return (
                  <ChannelTile
                    key={ch.id}
                    channel={ch}
                    isFav={favorites.has(fk)}
                    favLabel={t('favorite')}
                    fixedWidth
                    onToggleFav={() => onToggleFav(fk)}
                    onOpen={() => onPlayChannel(ch, results.channels)}
                  />
                );
              })}
            </MediaRow>
          )}

          {results.movies.length > 0 && (
            <MediaRow title={t('searchMovies')}>
              {results.movies.map((m) => {
                const fk = `movie:${m.id}`;
                return (
                  <PosterCard
                    key={m.id}
                    title={m.name}
                    poster={m.poster}
                    rating={m.rating}
                    isFav={favorites.has(fk)}
                    favLabel={t('favorite')}
                    onToggleFav={() => onToggleFav(fk)}
                    onOpen={() => onOpenDetail({ kind: 'movie', item: m })}
                  />
                );
              })}
            </MediaRow>
          )}

          {results.series.length > 0 && (
            <MediaRow title={t('searchSeries')}>
              {results.series.map((s) => {
                const fk = `series:${s.id}`;
                return (
                  <PosterCard
                    key={s.id}
                    title={s.name}
                    poster={s.poster}
                    rating={s.rating}
                    isFav={favorites.has(fk)}
                    favLabel={t('favorite')}
                    onToggleFav={() => onToggleFav(fk)}
                    onOpen={() => onOpenDetail({ kind: 'series', item: s })}
                  />
                );
              })}
            </MediaRow>
          )}
        </>
      )}
    </div>
  );
}
