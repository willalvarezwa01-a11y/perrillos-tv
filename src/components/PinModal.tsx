import React, { useEffect, useState } from 'react';
import { Delete, X } from 'lucide-react';
import type { Language } from '../types';
import { translate } from '../i18n';
import { hashPin } from '../utils/formats';

export function PinModal({
  lang,
  mode,
  title,
  expectedHash,
  canRemove = false,
  onSuccess,
  onSaveNew,
  onRemove,
  onClose,
}: {
  lang: Language;
  mode: 'unlock' | 'set';
  title: string;
  expectedHash?: string;
  canRemove?: boolean;
  onSuccess?: () => void;
  onSaveNew?: (hash: string) => void;
  onRemove?: () => void;
  onClose: () => void;
}) {
  const [digits, setDigits] = useState('');
  const [error, setError] = useState<string | null>(null);
  const t = (k: Parameters<typeof translate>[1]) => translate(lang, k);

  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        onClose();
      } else if (/^\d$/.test(ev.key)) {
        setDigits((d) => (d.length < 4 ? d + ev.key : d));
        setError(null);
      } else if (ev.key === 'Backspace') {
        setDigits((d) => d.slice(0, -1));
        setError(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    if (digits.length !== 4) return;
    let cancelled = false;
    (async () => {
      const h = await hashPin(digits);
      if (cancelled) return;
      if (mode === 'set') {
        onSaveNew?.(h);
        return;
      }
      if (expectedHash && h === expectedHash) {
        onSuccess?.();
      } else {
        setError(t('pinWrong'));
        setTimeout(() => {
          if (!cancelled) setDigits('');
        }, 180);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [digits, mode, expectedHash, onSaveNew, onSuccess]);

  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'back'];

  return (
    <div
      className="fixed inset-0 z-[110] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      data-remote-scope="modal"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-sm rounded-3xl bg-surface border border-outline p-6 shadow-2xl text-center"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={t('close')}
          className="absolute top-4 right-4 w-9 h-9 rounded-full flex items-center justify-center bg-surface-2 text-muted hover:text-fg transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <h3 className="text-xl font-black text-fg mt-1 mb-1">{title}</h3>
        <p className="text-xs text-muted mb-5">
          {mode === 'set' ? t('pinSetTitle') : t('pinPrompt')}
        </p>

        <div className="flex items-center justify-center gap-3.5 mb-5">
          {[0, 1, 2, 3].map((i) => (
            <span
              key={i}
              className={`w-3.5 h-3.5 rounded-full transition-colors ${
                i < digits.length ? 'bg-coral' : 'bg-outline'
              }`}
            />
          ))}
        </div>

        {error && (
          <p className="text-xs font-semibold text-coral mb-3" role="alert">
            {error}
          </p>
        )}

        <div className="grid grid-cols-3 gap-2.5 max-w-[260px] mx-auto mb-5">
          {keys.map((k, idx) => {
            if (k === '') return <div key={idx} />;
            if (k === 'back') {
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setDigits((d) => d.slice(0, -1));
                    setError(null);
                  }}
                  aria-label="Backspace"
                  className="h-14 rounded-2xl flex items-center justify-center text-muted hover:bg-surface-2 hover:text-fg transition-colors"
                >
                  <Delete className="w-5 h-5" />
                </button>
              );
            }
            return (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setDigits((d) => (d.length < 4 ? d + k : d));
                  setError(null);
                }}
                className="h-14 rounded-2xl bg-surface-2 text-fg text-xl font-bold hover:bg-coral/20 hover:text-coral transition-colors tabular-nums"
              >
                {k}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-center gap-2.5">
          {mode === 'set' && canRemove && onRemove && (
            <button
              type="button"
              onClick={onRemove}
              className="px-4 py-2 rounded-full text-xs font-bold border border-coral-deep/50 text-coral hover:bg-coral-deep/15 transition-colors"
            >
              {t('pinRemove')}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-full text-xs font-bold border border-outline text-fg hover:border-coral transition-colors"
          >
            {t('cancel')}
          </button>
        </div>
      </div>
    </div>
  );
}
