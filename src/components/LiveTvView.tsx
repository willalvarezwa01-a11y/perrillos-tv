import React, { useMemo, useState } from 'react';
import { Loader2 } from 'lucide-react';
import type { Language, LibraryData, LiveChannel } from '../types';
import { translate } from '../i18n';
import { ChannelTile } from './MediaCards';

export function LiveTvView({
  lang,
  library,
  loading,
  error,
  favorites,
  onRetry,
  onToggleFav,
  onPlayChannel,
}: {
  lang: Language;
  library: LibraryData | null;
  loading: boolean;
  error: boolean;
  favorites: Set<string>;
  onRetry: () => void;
  onToggleFav: (key: string) => void;
  onPlayChannel: (channel: LiveChannel, list: LiveChannel[]) => void;
}) {
  const t = (k: Parameters<typeof translate>[1]) => translate(lang, k);
  const [filter, setFilter] = useState<string>('all');

  const filtered = useMemo(() => {
    if (!library) return [];
    if (filter === 'fav') return library.live.filter((c) => favorites.has(`live:${c.id}`));
    if (filter !== 'all') return library.live.filter((c) => c.categoryId === filter);
    return library.live;
  }, [library, filter, favorites]);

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

  return (
    <div className="max-w-[1480px] mx-auto pt-4 sm:pt-6">
      <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-fg px-4 sm:px-8 mb-4">
        {t('navLive')}
      </h1>

      <div className="flex gap-2 overflow-x-auto px-4 sm:px-8 pb-4 ptv-hscroll">
        <button
          type="button"
          onClick={() => setFilter('all')}
          className={`shrink-0 px-4 py-1.5 rounded-full text-xs font-bold border transition-colors whitespace-nowrap ${
            filter === 'all'
              ? 'bg-coral border-coral text-[#1a0d09]'
              : 'bg-surface border-outline text-muted hover:text-fg'
          }`}
        >
          {t('all')}
        </button>
        <button
          type="button"
          onClick={() => setFilter('fav')}
          className={`shrink-0 px-4 py-1.5 rounded-full text-xs font-bold border transition-colors whitespace-nowrap ${
            filter === 'fav'
              ? 'bg-amber border-amber text-midnight'
              : 'bg-surface border-outline text-muted hover:text-fg'
          }`}
        >
          {t('favorites')}
        </button>
        {library.liveCategories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setFilter(cat.id)}
            className={`shrink-0 px-4 py-1.5 rounded-full text-xs font-bold border transition-colors whitespace-nowrap ${
              filter === cat.id
                ? 'bg-coral border-coral text-[#1a0d09]'
                : 'bg-surface border-outline text-muted hover:text-fg'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="py-20 text-center text-muted text-sm px-6">{t('nothingHere')}</div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-7 xl:grid-cols-8 gap-3 px-4 sm:px-8">
          {filtered.map((ch) => {
            const fk = `live:${ch.id}`;
            return (
              <ChannelTile
                key={ch.id}
                channel={ch}
                isFav={favorites.has(fk)}
                favLabel={t('favorite')}
                onToggleFav={() => onToggleFav(fk)}
                onOpen={() => onPlayChannel(ch, filtered)}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
