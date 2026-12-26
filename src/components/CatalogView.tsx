import React, { useMemo, useState } from 'react';
import { Loader2 } from 'lucide-react';
import type { DetailTarget, Language, LibraryData, MovieItem, SeriesItem } from '../types';
import { translate } from '../i18n';
import { detectPlatform } from '../utils/contentFilters';
import { PosterCard } from './MediaCards';

const PAGE_STEP = 60;

export function CatalogView({
  kind,
  lang,
  library,
  loading,
  error,
  favorites,
  onRetry,
  onToggleFav,
  onOpenDetail,
}: {
  kind: 'movie' | 'series';
  lang: Language;
  library: LibraryData | null;
  loading: boolean;
  error: boolean;
  favorites: Set<string>;
  onRetry: () => void;
  onToggleFav: (key: string) => void;
  onOpenDetail: (target: DetailTarget) => void;
}) {
  const t = (k: Parameters<typeof translate>[1]) => translate(lang, k);
  const [catFilter, setCatFilter] = useState<string>('all');
  const [platformFilter, setPlatformFilter] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(PAGE_STEP);

  const items: Array<MovieItem | SeriesItem> = useMemo(() => {
    if (!library) return [];
    return kind === 'movie' ? library.movies : library.series;
  }, [library, kind]);

  const categories = useMemo(() => {
    if (!library) return [];
    return kind === 'movie' ? library.movieCategories : library.seriesCategories;
  }, [library, kind]);

  const availablePlatforms = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of items) {
      const p = detectPlatform(item.name, item.categoryName);
      if (p) counts.set(p, (counts.get(p) || 0) + 1);
    }
    return Array.from(counts.keys());
  }, [items]);

  const filtered = useMemo(() => {
    let result = items;
    if (catFilter === 'fav') {
      result = result.filter((it) => favorites.has(`${kind}:${it.id}`));
    } else if (catFilter !== 'all') {
      result = result.filter((it) => it.categoryId === catFilter);
    }
    if (platformFilter) {
      result = result.filter(
        (it) => detectPlatform(it.name, it.categoryName) === platformFilter
      );
    }
    return result;
  }, [items, catFilter, platformFilter, favorites, kind]);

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
        <p className="text-muted text-sm">{t('loginErrorGeneric')}</p>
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

  const slice = filtered.slice(0, visibleCount);

  return (
    <div className="max-w-[1480px] mx-auto pt-4 sm:pt-6">
      <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-fg px-4 sm:px-8 mb-4">
        {kind === 'movie' ? t('navMovies') : t('navSeries')}
      </h1>

      {availablePlatforms.length > 0 && (
        <div className="mb-2.5">
          <div className="text-[11px] font-bold text-muted px-4 sm:px-8 mb-1.5">
            {t('platforms')}
          </div>
          <div className="flex gap-2 overflow-x-auto px-4 sm:px-8 pb-1 ptv-hscroll">
            {availablePlatforms.map((plat) => (
              <button
                key={plat}
                type="button"
                onClick={() => {
                  setPlatformFilter((prev) => (prev === plat ? null : plat));
                  setVisibleCount(PAGE_STEP);
                }}
                className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors whitespace-nowrap ${
                  platformFilter === plat
                    ? 'bg-teal border-teal text-midnight'
                    : 'bg-surface border-outline text-muted hover:text-fg'
                }`}
              >
                {plat}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="flex gap-2 overflow-x-auto px-4 sm:px-8 pb-4 ptv-hscroll">
        <button
          type="button"
          onClick={() => {
            setCatFilter('all');
            setVisibleCount(PAGE_STEP);
          }}
          className={`shrink-0 px-4 py-1.5 rounded-full text-xs font-bold border transition-colors whitespace-nowrap ${
            catFilter === 'all'
              ? 'bg-coral border-coral text-[#1a0d09]'
              : 'bg-surface border-outline text-muted hover:text-fg'
          }`}
        >
          {t('all')}
        </button>
        <button
          type="button"
          onClick={() => {
            setCatFilter('fav');
            setVisibleCount(PAGE_STEP);
          }}
          className={`shrink-0 px-4 py-1.5 rounded-full text-xs font-bold border transition-colors whitespace-nowrap ${
            catFilter === 'fav'
              ? 'bg-amber border-amber text-midnight'
              : 'bg-surface border-outline text-muted hover:text-fg'
          }`}
        >
          {t('favorites')}
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => {
              setCatFilter(cat.id);
              setVisibleCount(PAGE_STEP);
            }}
            className={`shrink-0 px-4 py-1.5 rounded-full text-xs font-bold border transition-colors whitespace-nowrap ${
              catFilter === cat.id
                ? 'bg-coral border-coral text-[#1a0d09]'
                : 'bg-surface border-outline text-muted hover:text-fg'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="py-20 text-center text-muted text-sm px-6">{t('catalogEmpty')}</div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 gap-4 px-4 sm:px-8">
            {slice.map((item) => {
              const fk = `${kind}:${item.id}`;
              return (
                <div key={item.id} className="[&>div]:w-full">
                  <PosterCard
                    title={item.name}
                    poster={item.poster}
                    rating={item.rating}
                    isFav={favorites.has(fk)}
                    favLabel={t('favorite')}
                    onToggleFav={() => onToggleFav(fk)}
                    onOpen={() =>
                      onOpenDetail(
                        kind === 'movie'
                          ? { kind: 'movie', item: item as MovieItem }
                          : { kind: 'series', item: item as SeriesItem }
                      )
                    }
                  />
                </div>
              );
            })}
          </div>

          {filtered.length > visibleCount && (
            <div className="flex justify-center mt-8">
              <button
                type="button"
                onClick={() => setVisibleCount((c) => c + PAGE_STEP)}
                className="px-6 py-2.5 rounded-full border border-outline bg-surface text-fg text-sm font-bold hover:border-coral transition-colors"
              >
                {t('showMore')}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
