import React, { useMemo } from 'react';
import { Info, Loader2, Play } from 'lucide-react';
import type {
  DetailTarget,
  HistoryEntry,
  Language,
  LibraryData,
  LiveChannel,
  MovieItem,
  SeriesItem,
} from '../types';
import { translate } from '../i18n';
import { ChannelTile, MediaRow, PosterCard, SafeImg } from './MediaCards';

export function HomeView({
  lang,
  library,
  loading,
  error,
  favorites,
  history,
  onRetry,
  onToggleFav,
  onOpenDetail,
  onPlayMovie,
  onPlayLive,
  onResumeHistory,
}: {
  lang: Language;
  library: LibraryData | null;
  loading: boolean;
  error: boolean;
  favorites: Set<string>;
  history: Record<string, HistoryEntry>;
  onRetry: () => void;
  onToggleFav: (key: string) => void;
  onOpenDetail: (target: DetailTarget) => void;
  onPlayMovie: (movie: MovieItem) => void;
  onPlayLive: (channel: LiveChannel, list: LiveChannel[]) => void;
  onResumeHistory: (entry: HistoryEntry) => void;
}) {
  const t = (k: Parameters<typeof translate>[1]) => translate(lang, k);

  const hero = useMemo(() => {
    if (!library) return null;
    const movieCandidates = library.movies.filter((m) => m.poster);
    if (movieCandidates.length > 0) {
      const sorted = movieCandidates.slice().sort((a, b) => b.added - a.added);
      const dayIdx = Math.floor(Date.now() / 86400000) % Math.min(10, sorted.length);
      return { kind: 'movie' as const, item: sorted[dayIdx] };
    }
    const seriesCandidates = library.series.filter((s) => s.poster);
    if (seriesCandidates.length > 0) {
      const dayIdx = Math.floor(Date.now() / 86400000) % Math.min(8, seriesCandidates.length);
      return { kind: 'series' as const, item: seriesCandidates[dayIdx] };
    }
    return null;
  }, [library]);

  const continueItems = useMemo(() => {
    const seen = new Set<string>();
    return Object.values(history)
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .filter((h) => {
        const dedupeKey = h.seriesId ? `s:${h.seriesId}` : `m:${h.id}`;
        if (seen.has(dedupeKey)) return false;
        seen.add(dedupeKey);
        return h.positionSec > 3 || Boolean(h.seriesId);
      })
      .slice(0, 14);
  }, [history]);

  const favCards = useMemo(() => {
    if (!library) return [];
    const list: DetailTarget[] = [];
    library.movies.forEach((m) => {
      if (favorites.has(`movie:${m.id}`)) list.push({ kind: 'movie', item: m });
    });
    library.series.forEach((s) => {
      if (favorites.has(`series:${s.id}`)) list.push({ kind: 'series', item: s });
    });
    return list;
  }, [library, favorites]);

  const recentMovies = useMemo(() => {
    if (!library) return [];
    return library.movies.slice().sort((a, b) => b.added - a.added).slice(0, 20);
  }, [library]);

  const topMovies = useMemo(() => {
    if (!library) return [];
    return library.movies
      .slice()
      .sort((a, b) => (parseFloat(b.rating) || 0) - (parseFloat(a.rating) || 0))
      .slice(0, 20);
  }, [library]);

  const topSeries = useMemo(() => {
    if (!library) return [];
    return library.series
      .slice()
      .sort((a, b) => (parseFloat(b.rating) || 0) - (parseFloat(a.rating) || 0))
      .slice(0, 20);
  }, [library]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 text-muted">
        <Loader2 className="w-8 h-8 animate-spin text-coral" />
        <p className="text-sm font-semibold">{t('loading')}</p>
      </div>
    );
  }

  if (error || !library) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4 px-6 text-center">
        <p className="text-muted text-sm max-w-md">{t('loginErrorGeneric')}</p>
        <button
          type="button"
          onClick={onRetry}
          className="px-6 py-2.5 rounded-full bg-coral text-[#1a0d09] font-bold text-sm"
        >
          {t('retry')}
        </button>
      </div>
    );
  }

  const isEmpty =
    !library.movies.length && !library.series.length && !library.live.length;

  return (
    <div className="max-w-[1480px] mx-auto pt-3 sm:pt-5">
      {hero && (
        <section className="relative mx-4 sm:mx-8 rounded-3xl overflow-hidden min-h-[300px] sm:min-h-[390px] flex items-end bg-surface border border-outline/60">
          <SafeImg
            src={hero.kind === 'series' ? hero.item.backdrop || hero.item.poster : hero.item.poster}
            alt={hero.item.name}
            className="absolute inset-0 w-full h-full object-cover opacity-60"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(11,10,20,0.08) 0%, rgba(11,10,20,0.58) 55%, rgba(11,10,20,0.96) 100%), linear-gradient(90deg, rgba(11,10,20,0.88) 0%, rgba(11,10,20,0) 70%)',
            }}
          />
          <div className="relative z-10 p-6 sm:p-10 max-w-2xl">
            <div className="text-xs font-bold text-teal tracking-wide mb-2">
              {hero.kind === 'movie' ? t('navMovies') : t('navSeries')}
              {hero.item.categoryName ? ` · ${hero.item.categoryName}` : ''}
            </div>
            <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-cream leading-[1.08] text-balance">
              {hero.item.name}
            </h1>
            {hero.item.rating && (
              <div className="text-sm text-amber font-semibold mt-2 tabular-nums">
                ★ {hero.item.rating}
              </div>
            )}
            <div className="flex flex-wrap gap-3 mt-5">
              <button
                type="button"
                onClick={() =>
                  hero.kind === 'movie'
                    ? onPlayMovie(hero.item)
                    : onOpenDetail({ kind: 'series', item: hero.item as SeriesItem })
                }
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-coral text-[#1a0d09] font-extrabold text-sm hover:bg-coral-deep hover:text-white transition-colors"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>{t('play')}</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenDetail(hero)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/10 border border-white/20 text-cream font-bold text-sm hover:bg-white/20 transition-colors"
              >
                <Info className="w-4 h-4" />
                <span>{t('details')}</span>
              </button>
            </div>
          </div>
        </section>
      )}

      {continueItems.length > 0 && (
        <MediaRow title={t('continueWatching')}>
          {continueItems.map((h) => (
            <PosterCard
              key={h.key}
              title={h.seriesName || h.title}
              poster={h.seriesPoster || h.poster}
              progressPct={h.durationSec > 0 ? (h.positionSec / h.durationSec) * 100 : 0}
              onOpen={() => onResumeHistory(h)}
            />
          ))}
        </MediaRow>
      )}

      {favCards.length > 0 && (
        <MediaRow title={t('favoritesRow')}>
          {favCards.map((entry) => {
            const fk = `${entry.kind}:${entry.item.id}`;
            return (
              <PosterCard
                key={fk}
                title={entry.item.name}
                poster={entry.item.poster}
                rating={entry.item.rating}
                isFav={true}
                favLabel={t('favorite')}
                onToggleFav={() => onToggleFav(fk)}
                onOpen={() => onOpenDetail(entry)}
              />
            );
          })}
        </MediaRow>
      )}

      {recentMovies.length > 0 && (
        <MediaRow title={t('recentlyAdded')}>
          {recentMovies.map((m) => {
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

      {topMovies.length > 0 && (
        <MediaRow title={t('topMovies')}>
          {topMovies.map((m) => {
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

      {topSeries.length > 0 && (
        <MediaRow title={t('topSeries')}>
          {topSeries.map((s) => {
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

      {library.live.length > 0 && (
        <MediaRow title={t('navLive')}>
          {library.live.slice(0, 24).map((ch) => {
            const fk = `live:${ch.id}`;
            return (
              <ChannelTile
                key={ch.id}
                channel={ch}
                isFav={favorites.has(fk)}
                favLabel={t('favorite')}
                fixedWidth
                onToggleFav={() => onToggleFav(fk)}
                onOpen={() => onPlayLive(ch, library.live)}
              />
            );
          })}
        </MediaRow>
      )}

      {isEmpty && (
        <div className="py-24 text-center text-muted text-sm px-6">{t('nothingHere')}</div>
      )}

      <footer className="text-center text-xs text-muted/60 pt-10 pb-4">{t('powered')}</footer>
    </div>
  );
}
