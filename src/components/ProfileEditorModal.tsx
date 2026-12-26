import React, { useState } from 'react';
import { Check, X } from 'lucide-react';
import { AVATAR_PALETTE } from '../types';
import type { Language, Profile } from '../types';
import { translate } from '../i18n';
import { hashPin } from '../utils/formats';
import { ProfileAvatar } from './Common';

export function ProfileEditorModal({
  lang,
  initial,
  canDelete,
  onSave,
  onDelete,
  onClose,
}: {
  lang: Language;
  initial: Profile | null;
  canDelete: boolean;
  onSave: (profile: Profile) => void;
  onDelete?: (profile: Profile) => void;
  onClose: () => void;
}) {
  const t = (k: Parameters<typeof translate>[1]) => translate(lang, k);
  const [name, setName] = useState(initial?.name || '');
  const [avatarIndex, setAvatarIndex] = useState(initial?.avatarIndex ?? 0);
  const [kids, setKids] = useState(initial?.kids ?? false);
  const [pinInput, setPinInput] = useState('');
  const [clearExistingPin, setClearExistingPin] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setName('Perfil');
    }
    const cleanPin = pinInput.trim();
    if (cleanPin && !/^\d{4}$/.test(cleanPin)) {
      setError(t('pinInvalid'));
      return;
    }

    let nextPinHash = initial?.pinHash || '';
    if (clearExistingPin) nextPinHash = '';
    if (cleanPin) nextPinHash = await hashPin(cleanPin);

    const profile: Profile = {
      id: initial?.id || `p${Date.now()}`,
      name: trimmed || initial?.name || 'Perfil',
      avatarIndex,
      kids,
      pinHash: nextPinHash,
      createdAt: initial?.createdAt || Date.now(),
    };
    onSave(profile);
  };

  return (
    <div
      className="fixed inset-0 z-[105] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      data-remote-scope="modal"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md rounded-3xl bg-surface border border-outline p-6 shadow-2xl"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={t('close')}
          className="absolute top-4 right-4 w-9 h-9 rounded-full flex items-center justify-center bg-surface-2 text-muted hover:text-fg transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <h3 className="text-xl font-black text-fg mb-5">
          {initial ? t('editProfile') : t('newProfile')}
        </h3>

        <div className="flex items-center gap-4 mb-5">
          <ProfileAvatar name={name || '?'} avatarIndex={avatarIndex} size={62} kids={kids} />
          <div className="flex-1 min-w-0">
            <label className="block text-xs font-bold text-muted mb-1.5">
              {t('profileName')}
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value.slice(0, 20))}
              placeholder={t('profileNameHint')}
              autoFocus
              className="w-full h-11 px-3.5 rounded-xl bg-surface-2 border border-outline text-fg text-sm outline-none focus:border-coral transition-colors"
            />
          </div>
        </div>

        <div className="mb-5">
          <div className="text-xs font-bold text-muted mb-2">{t('profileColor')}</div>
          <div className="flex flex-wrap gap-2.5">
            {AVATAR_PALETTE.map(([start, end], idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setAvatarIndex(idx)}
                className={`w-10 h-10 rounded-full flex items-center justify-center transition-transform ${
                  avatarIndex === idx ? 'scale-110 ring-2 ring-fg ring-offset-2 ring-offset-surface' : ''
                }`}
                style={{ background: `linear-gradient(135deg, ${start}, ${end})` }}
                aria-label={`${t('profileColor')} ${idx + 1}`}
              >
                {avatarIndex === idx && <Check className="w-4 h-4 text-midnight" strokeWidth={3} />}
              </button>
            ))}
          </div>
        </div>

        <label className="flex items-center justify-between gap-4 py-3 border-t border-outline cursor-pointer">
          <div>
            <div className="text-sm font-bold text-fg">{t('kidsMode')}</div>
            <div className="text-xs text-muted">{t('kidsModeDesc')}</div>
          </div>
          <input
            type="checkbox"
            checked={kids}
            onChange={(e) => setKids(e.target.checked)}
            className="ptv-switch"
          />
        </label>

        <div className="py-3 border-t border-outline mb-4">
          <label className="block text-xs font-bold text-muted mb-1.5">
            {t('pinLabel')}
          </label>
          <input
            type="password"
            inputMode="numeric"
            maxLength={4}
            value={pinInput}
            onChange={(e) => {
              setPinInput(e.target.value.replace(/\D/g, '').slice(0, 4));
              setError(null);
              if (e.target.value) setClearExistingPin(false);
            }}
            placeholder={initial?.pinHash && !clearExistingPin ? '••••' : '0000'}
            className="w-full h-11 px-3.5 rounded-xl bg-surface-2 border border-outline text-fg text-sm tracking-widest outline-none focus:border-coral transition-colors"
          />
          {initial?.pinHash && !clearExistingPin && (
            <button
              type="button"
              onClick={() => {
                setClearExistingPin(true);
                setPinInput('');
              }}
              className="mt-2 text-xs font-bold text-coral hover:underline"
            >
              {t('pinRemove')}
            </button>
          )}
          {error && <p className="mt-1.5 text-xs font-semibold text-coral">{error}</p>}
        </div>

        <div className="flex items-center justify-between gap-3">
          <div>
            {initial && canDelete && onDelete && (
              <button
                type="button"
                onClick={() => onDelete(initial)}
                className="px-4 py-2 rounded-full text-sm font-bold border border-coral-deep/50 text-coral hover:bg-coral-deep/15 transition-colors"
              >
                {t('delete')}
              </button>
            )}
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full text-sm font-bold border border-outline text-fg hover:border-coral transition-colors"
            >
              {t('cancel')}
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-full text-sm font-bold bg-coral text-[#1a0d09] hover:bg-coral-deep hover:text-white transition-colors"
            >
              {t('save')}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
