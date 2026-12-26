import React from 'react';
import { AVATAR_PALETTE } from '../types';

export function AppLogo({ size = 'md' }: { size?: 'xs' | 'sm' | 'md' }) {
  const imgSize = size === 'xs' ? 'w-9 h-9 rounded-lg' : size === 'sm' ? 'w-11 h-11 rounded-xl' : 'w-14 h-14 rounded-2xl';
  const textSize = size === 'xs' ? 'text-base' : size === 'sm' ? 'text-lg' : 'text-xl';

  return (
    <div className="flex items-center gap-2.5 select-none">
      <img
        src="/icons/icon-192.png"
        alt="Perrillos TV"
        className={`${imgSize} shrink-0 object-cover border border-white/15`}
      />
      <div className={`font-black tracking-tight text-fg ${textSize} whitespace-nowrap flex items-center gap-1.5`}>
        <span>Perrillos</span>
        <span className="inline-block bg-teal text-midnight text-[10px] font-black tracking-wider px-1.5 py-0.5 rounded-md leading-none">
          TV
        </span>
      </div>
    </div>
  );
}

export function ProfileAvatar({
  name,
  avatarIndex,
  size = 84,
  kids = false,
}: {
  name: string;
  avatarIndex: number;
  size?: number;
  kids?: boolean;
}) {
  const pair = AVATAR_PALETTE[Math.abs(avatarIndex) % AVATAR_PALETTE.length];
  const gradient = kids
    ? 'linear-gradient(135deg, #33D6C0, #2aa9d6)'
    : `linear-gradient(135deg, ${pair[0]}, ${pair[1]})`;
  const initial = (name.trim().slice(0, 1) || '?').toUpperCase();
  const fontSize = Math.max(14, Math.round(size * 0.4));

  return (
    <div
      className="rounded-full flex items-center justify-center font-black text-midnight shrink-0 shadow-lg"
      style={{
        width: size,
        height: size,
        background: gradient,
        fontSize,
      }}
      aria-hidden="true"
    >
      {initial}
    </div>
  );
}

export function Toast({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed left-1/2 -translate-x-1/2 bottom-24 md:bottom-10 z-[130] px-5 py-2.5 rounded-full bg-ink/95 border border-outline text-cream text-sm font-semibold shadow-2xl max-w-[88vw] text-center pointer-events-none"
    >
      {message}
    </div>
  );
}

export function ConfirmDialog({
  title,
  message,
  confirmLabel,
  cancelLabel,
  danger = false,
  onConfirm,
  onCancel,
}: {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-[110] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      data-remote-scope="modal"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-sm rounded-2xl bg-surface border border-outline p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="text-lg font-extrabold text-fg mb-2">{title}</h3>
        <p className="text-sm text-muted leading-relaxed mb-6">{message}</p>
        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-full text-sm font-bold border border-outline text-fg hover:border-coral transition-colors whitespace-nowrap"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`px-4 py-2 rounded-full text-sm font-bold transition-colors whitespace-nowrap ${
              danger
                ? 'bg-coral-deep text-white hover:brightness-110'
                : 'bg-coral text-[#1a0d09] hover:bg-coral-deep hover:text-white'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
