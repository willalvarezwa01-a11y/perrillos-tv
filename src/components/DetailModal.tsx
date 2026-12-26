import React, { useEffect, useState } from 'react';
import { Loader2, Play, Star, X } from 'lucide-react';
import type {
  DetailTarget,
  EpisodeItem,
  Language,
  MovieDetail,
  MovieItem,
  PlayableItem,
  SeriesDetail,
  SeriesItem,
  Session,
} from '../types';
import { translate } from '../i18n';
import { fetchMovieDetail, fetchSeriesDetail } from '../services/iptvApi';
import { SafeImg } from './MediaCards';

export function DetailModal({
  lang,
  session,
  target,
  isFav,
  onToggleFav,
  onPlayMovie,
  onPlayEpisodes,
  onClose,
}: {
  lang: Language;
  session: Session;
  target: DetailTarget;
  isFav: boolean;
  onToggleFav: () => void;
  onPlayMovie: (movie: MovieItem, extOverride?: string) => void;
  onPlayEpisodes: (queue: PlayableItem[], startIndex: number) => void;
  onClose: () => void;
}) {
  const t = (k: Parameters<typeof translate>[1], repl?: Record<string, string | number>) =>
    translate(lang, k, repl);

  const [movieDetail, setMovieDetail] = useState<MovieDetail | null>(null);
  const [seriesDetail, setSeriesDetail] = useState<SeriesDetail | null>(null);
  const [selectedSeason, setSelectedSeason] = useState<number | null>(null);
  const [loading, setLoading] = useState(session.mode !== 'm3u');

  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    let active = true;
    setMovieDetail(null);
    setSeriesDetail(null);
    setSelectedSeason(null);

    if (session.mode === 'm3u') {
      setLoading(false);
      return;
    }

    setLoading(true);
    if (target.kind === 'movie') {
      fetchMovieDetail(session, target.item.id)
        .then((d) => {
          if (active) setMovieDetail(d);
        })
        .catch(() => {})
        .finally(() => {
          if (active) setLoading(false);
        });
    } else {
      fetchSeriesDetail(session, target.item)
        .then((d) => {
          if (active) {
            setSeriesDetail(d);
            if (d?.seasons.length) setSelectedSeason(d.seasons[0].season);
          }
        })
        .catch(() => {})
        .finally(() => {
          if (active) setLoading(false);
        });
    }

    return () => {
      active = false;
    };
  }, [session, target]);

  const allEpisodes: EpisodeItem[] = seriesDetail
    ? seriesDetail.seasons.flatMap((s) => s.episodes)
    : [];

  const episodeQueue: PlayableItem[] = allEpisodes.map((ep) => ({
    id: ep.id,
    title: target.item.name,
    sub: `${t('episodeShort', { n: ep.season, m: ep.episodeNum })}${ep.title ? ` · ${ep.title}` : ''}`,
    poster: ep.image || target.item.poster,
    seriesId: ep.seriesId,
    seriesName: ep.seriesName,
    seriesPoster: ep.seriesPoster,
    season: ep.season,
    episodeNum: ep.episodeNum,
    ext: ep.ext,
  }));

  const backdrop =
    target.kind === 'movie'
      ? movieDetail?.backdrop || target.item.poster
      : seriesDetail?.backdrop || (target.item as SeriesItem).backdrop || target.item.poster;

  const plot =
    target.kind === 'movie'
      ? movieDetail?.plot || ''
      : seriesDetail?.plot || (target.item as SeriesItem).plot || '';

  const rating =
    target.kind === 'movie'
      ? movieDetail?.rating || target.item.rating
      : seriesDetail?.rating || target.item.rating;

  const metaParts = [
    target.kind === 'movie'
      ? movieDetail?.genre || target.item.categoryName
      : seriesDetail?.genre || (target.item as SeriesItem).genre || target.item.categoryName,
    target.kind === 'movie'
      ? movieDetail?.year
      : seriesDetail?.year || (target.item as SeriesItem).year,
    target.kind === 'movie' ? movieDetail?.duration : '',
    rating ? `★ ${rating}` : '',
  ].filter(Boolean);

  const handlePlayMain = () => {
    if (target.kind === 'movie') {
      onPlayMovie(target.item, movieDetail?.ext);
    } else if (session.mode === 'm3u') {
      const s = target.item as SeriesItem;
      onPlayEpisodes(
        [
          {
            id: s.id,
            title: s.name,
            poster: s.poster,
            ext: s.ext || 'mp4',
            url: s.url || '',
          },
        ],
        0
      );
    } else if (episodeQueue.length > 0) {
      onPlayEpisodes(episodeQueue, 0);
    }
  };

  const activeSeasonObj =
    seriesDetail?.seasons.find((s) => s.season === selectedSeason) ||
    seriesDetail?.seasons[0] ||
    null;

  return (
    <div
      className="fixed inset-0 z-[95] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      data-remote-scope="modal"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl rounded-3xl bg-surface border border-outline overflow-hidden shadow-2xl max-h-[92dvh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={t('close')}
          className="absolute top-3.5 right-3.5 z-20 w-10 h-10 rounded-full flex items-center justify-center bg-midnight/75 text-cream border border-white/15 hover:bg-midnight transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="overflow-y-auto">
          <div className="relative h-48 sm:h-60 bg-surface-2">
            <SafeImg src={backdrop} alt={target.item.name} className="w-full h-full object-cover" />
            <div
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(180deg, rgba(20,19,37,0.1) 15%, var(--color-surface) 98%)',
              }}
            />
          </div>

          <div className="px-5 sm:px-7 -mt-16 relative z-10 flex flex-col sm:flex-row gap-5">
            <SafeImg
              src={target.item.poster}
              alt={target.item.name}
              className="w-28 sm:w-36 aspect-[2/3] object-cover rounded-2xl bg-surface-2 shadow-2xl border border-white/10 shrink-0"
            />
            <div className="pt-1 sm:pt-16 min-w-0 flex-1">
              <h2 className="text-2xl sm:text-3xl font-black text-fg leading-tight">
                {target.item.name}
              </h2>
              {metaParts.length > 0 && (
                <p className="text-xs sm:text-sm text-muted mt-1.5">{metaParts.join(' · ')}</p>
              )}

              <div className="flex flex-wrap gap-2.5 mt-4">
                <button
                  type="button"
                  onClick={handlePlayMain}
                  disabled={target.kind === 'series' && session.mode !== 'm3u' && loading}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-coral text-[#1a0d09] font-extrabold text-sm hover:bg-coral-deep hover:text-white transition-colors disabled:opacity-60"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>{t('play')}</span>
                </button>
                <button
                  type="button"
                  onClick={onToggleFav}
                  className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full border text-sm font-bold transition-colors ${
                    isFav
                      ? 'border-amber text-amber bg-amber/10'
                      : 'border-outline text-fg hover:border-coral'
                  }`}
                >
                  <Star className="w-4 h-4" fill={isFav ? 'currentColor' : 'none'} />
                  <span>{isFav ? t('inFavorites') : t('addToFavorites')}</span>
                </button>
              </div>
            </div>
          </div>

          <div className="px-5 sm:px-7 py-5 space-y-4">
            {plot && <p className="text-sm text-fg/85 leading-relaxed">{plot}</p>}

            {target.kind === 'movie' && (movieDetail?.cast || movieDetail?.director) && (
              <div className="text-xs text-muted space-y-1">
                {movieDetail.director && (
                  <div>
                    <span className="font-bold text-fg/80">{t('director')}: </span>
                    {movieDetail.director}
                  </div>
                )}
                {movieDetail.cast && (
                  <div>
                    <span className="font-bold text-fg/80">{t('cast')}: </span>
                    {movieDetail.cast}
                  </div>
                )}
              </div>
            )}

            {target.kind === 'series' && seriesDetail?.cast && (
              <div className="text-xs text-muted">
                <span className="font-bold text-fg/80">{t('cast')}: </span>
                {seriesDetail.cast}
              </div>
            )}

            {loading && (
              <div className="flex items-center gap-2 text-muted text-sm py-4">
                <Loader2 className="w-4 h-4 animate-spin text-coral" />
                <span>{t('loading')}</span>
              </div>
            )}

            {target.kind === 'series' && !loading && seriesDetail && seriesDetail.seasons.length > 0 && (
              <div className="pt-2">
                <div className="flex gap-2 overflow-x-auto pb-3 ptv-hscroll">
                  {seriesDetail.seasons.map((s) => (
                    <button
                      key={s.season}
                      type="button"
                      onClick={() => setSelectedSeason(s.season)}
                      className={`shrink-0 px-4 py-1.5 rounded-full text-xs font-bold border transition-colors whitespace-nowrap ${
                        activeSeasonObj?.season === s.season
                          ? 'bg-coral border-coral text-[#1a0d09]'
                          : 'bg-surface-2 border-outline text-muted hover:text-fg'
                      }`}
                    >
                      {t('seasonLabel', { n: s.season })}
                    </button>
                  ))}
                </div>

                <div className="space-y-1.5">
                  {activeSeasonObj?.episodes.map((ep) => {
                    const qIndex = episodeQueue.findIndex((q) => q.id === ep.id);
                    return (
                      <button
                        key={ep.id}
                        type="button"
                        onClick={() => onPlayEpisodes(episodeQueue, Math.max(0, qIndex))}
                        className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-surface-2 transition-colors text-left"
                      >
                        <span className="w-9 h-9 rounded-lg bg-teal/15 text-teal font-extrabold text-xs flex items-center justify-center shrink-0 tabular-nums">
                          {ep.episodeNum}
                        </span>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-bold text-fg truncate">
                            {ep.title || t('episodeShort', { n: ep.season, m: ep.episodeNum })}
                          </div>
                          {ep.duration && (
                            <div className="text-xs text-muted tabular-nums">{ep.duration}</div>
                          )}
                        </div>
                        <span className="text-xs font-bold text-coral shrink-0">{t('play')}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
