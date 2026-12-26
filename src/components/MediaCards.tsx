import React, { useState } from 'react';
import { Star } from 'lucide-react';
import type { LiveChannel } from '../types';

export function SafeImg({
  src,
  alt = '',
  className = '',
}: {
  src?: string;
  alt?: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const resolved = !failed && src ? src : '/icons/icon-192.png';

  return (
    <img
      src={resolved}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => {
        if (!failed) setFailed(true);
      }}
      className={className}
    />
  );
}

export function PosterCard({
  title,
  poster,
  rating,
  progressPct,
  isFav,
  onToggleFav,
  onOpen,
  favLabel,
}: {
  title: string;
  poster?: string;
  rating?: string;
  progressPct?: number;
  isFav?: boolean;
  onToggleFav?: () => void;
  onOpen: () => void;
  favLabel?: string;
}) {
  return (
    <div className="relative group shrink-0 w-[138px] sm:w-[152px] lg:w-[162px]">
      <button
        type="button"
        onClick={onOpen}
        className="w-full text-left rounded-2xl bg-surface overflow-hidden border border-outline/60 hover:border-coral transition-transform hover:-translate-y-1 active:scale-[0.98] block"
      >
        <div className="relative aspect-[2/3] bg-surface-2 overflow-hidden">
          <SafeImg src={poster} alt={title} className="w-full h-full object-cover" />
          {typeof progressPct === 'number' && progressPct > 0 && (
            <div className="absolute left-0 right-0 bottom-0 h-1 bg-black/60">
              <div
                className="h-full bg-coral"
                style={{ width: `${Math.min(100, Math.max(2, progressPct))}%` }}
              />
            </div>
          )}
        </div>
        <div className="px-2.5 py-2.5">
          <div className="text-xs font-bold text-fg line-clamp-2 leading-snug min-h-[32px]">
            {title}
          </div>
          {rating && (
            <div className="text-[11px] text-amber font-semibold mt-1 tabular-nums">
              ★ {rating}
            </div>
          )}
        </div>
      </button>

      {onToggleFav && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleFav();
          }}
          aria-label={favLabel || 'Favorite'}
          className={`absolute top-2 right-2 w-8 h-8 rounded-full flex items-center justify-center bg-midnight/75 backdrop-blur-sm transition-colors ${
            isFav ? 'text-amber' : 'text-cream/75 hover:text-amber'
          }`}
        >
          <Star className="w-4 h-4" fill={isFav ? 'currentColor' : 'none'} />
        </button>
      )}
    </div>
  );
}

export function ChannelTile({
  channel,
  isFav,
  onToggleFav,
  onOpen,
  favLabel,
  fixedWidth = false,
}: {
  channel: LiveChannel;
  isFav: boolean;
  onToggleFav: () => void;
  onOpen: () => void;
  favLabel: string;
  fixedWidth?: boolean;
}) {
  return (
    <div className={`relative ${fixedWidth ? 'shrink-0 w-[124px]' : 'w-full'}`}>
      <button
        type="button"
        onClick={onOpen}
        className="w-full h-full rounded-2xl bg-surface border border-outline/60 hover:border-coral transition-transform hover:-translate-y-0.5 active:scale-[0.98] p-3 pt-6 flex flex-col items-center gap-2 text-center"
      >
        {channel.num && (
          <span className="absolute top-2 left-2.5 text-[10px] font-bold text-muted tabular-nums">
            {channel.num}
          </span>
        )}
        <SafeImg
          src={channel.icon}
          alt={channel.name}
          className="w-14 h-14 rounded-xl object-contain bg-surface-2 p-1.5"
        />
        <span className="text-xs font-semibold text-fg line-clamp-2 leading-tight min-h-[30px]">
          {channel.name}
        </span>
      </button>

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onToggleFav();
        }}
        aria-label={favLabel}
        className={`absolute top-1.5 right-1.5 w-7 h-7 rounded-full flex items-center justify-center transition-colors ${
          isFav ? 'text-amber' : 'text-muted hover:text-amber'
        }`}
      >
        <Star className="w-3.5 h-3.5" fill={isFav ? 'currentColor' : 'none'} />
      </button>
    </div>
  );
}

export function MediaRow({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-7">
      <h2 className="text-lg sm:text-xl font-black tracking-tight text-fg px-4 sm:px-8 mb-3">
        {title}
      </h2>
      <div className="flex gap-3.5 overflow-x-auto px-4 sm:px-8 pb-2 ptv-hscroll">
        {children}
      </div>
    </section>
  );
}
