import React, { useState } from 'react';
import { Lock, Pencil, Plus, Trash2 } from 'lucide-react';
import { MAX_PROFILES } from '../types';
import type { Language, Profile } from '../types';
import { translate } from '../i18n';
import { AppLogo, ConfirmDialog, ProfileAvatar } from './Common';
import { ProfileEditorModal } from './ProfileEditorModal';
import { PinModal } from './PinModal';

export function ProfilesView({
  lang,
  profiles,
  onSelectProfile,
  onSaveProfile,
  onDeleteProfile,
  onLogout,
}: {
  lang: Language;
  profiles: Profile[];
  onSelectProfile: (profile: Profile) => void;
  onSaveProfile: (profile: Profile) => void;
  onDeleteProfile: (profileId: string) => void;
  onLogout: () => void;
}) {
  const t = (k: Parameters<typeof translate>[1]) => translate(lang, k);
  const [editorTarget, setEditorTarget] = useState<Profile | null | undefined>(undefined);
  const [deleteTarget, setDeleteTarget] = useState<Profile | null>(null);
  const [pinTarget, setPinTarget] = useState<Profile | null>(null);
  const [confirmLogout, setConfirmLogout] = useState(false);

  const handleTileClick = (profile: Profile) => {
    if (profile.pinHash) {
      setPinTarget(profile);
    } else {
      onSelectProfile(profile);
    }
  };

  return (
    <div className="min-h-dvh bg-canvas text-fg flex flex-col justify-between px-5 py-8">
      <div className="max-w-5xl w-full mx-auto">
        <div className="mb-10 flex justify-center sm:justify-start">
          <AppLogo size="sm" />
        </div>

        <div className="text-center mb-10">
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight">{t('whoIsWatching')}</h1>
          <p className="text-muted text-sm mt-2">{t('profilesSubtitle')}</p>
        </div>

        <div className="flex flex-wrap justify-center gap-5 sm:gap-6">
          {profiles.map((p) => (
            <div
              key={p.id}
              className="w-[164px] rounded-3xl bg-surface border border-outline p-5 flex flex-col items-center gap-3 hover:border-coral transition-transform hover:-translate-y-1"
            >
              <button
                type="button"
                onClick={() => handleTileClick(p)}
                className="flex flex-col items-center gap-2.5 w-full focus:outline-none"
              >
                <ProfileAvatar name={p.name} avatarIndex={p.avatarIndex} size={96} kids={p.kids} />
                <div className="font-extrabold text-sm text-fg truncate max-w-full">{p.name}</div>
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-muted min-h-[16px]">
                  {p.kids && <span className="text-amber">{t('kidsBadge')}</span>}
                  {p.kids && p.pinHash && <span aria-hidden="true">·</span>}
                  {p.pinHash && (
                    <span className="inline-flex items-center gap-1 text-teal">
                      <Lock className="w-3 h-3" />
                      <span>PIN</span>
                    </span>
                  )}
                </div>
              </button>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setEditorTarget(p)}
                  aria-label={t('editProfile')}
                  className="w-9 h-9 rounded-full bg-surface-2 text-muted hover:text-fg flex items-center justify-center transition-colors"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                {profiles.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(p)}
                    aria-label={t('delete')}
                    className="w-9 h-9 rounded-full bg-surface-2 text-muted hover:text-coral flex items-center justify-center transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}

          {profiles.length < MAX_PROFILES && (
            <button
              type="button"
              onClick={() => setEditorTarget(null)}
              className="w-[164px] rounded-3xl border border-dashed border-outline p-5 flex flex-col items-center justify-center gap-3 text-muted hover:border-teal hover:text-teal transition-colors min-h-[212px]"
            >
              <div className="w-24 h-24 rounded-full border-2 border-dashed border-current flex items-center justify-center">
                <Plus className="w-10 h-10" />
              </div>
              <span className="font-bold text-sm">{t('addProfile')}</span>
            </button>
          )}
        </div>

        {profiles.length >= MAX_PROFILES && (
          <p className="text-center text-xs text-muted mt-6">{t('profileLimit')}</p>
        )}

        <div className="text-center mt-8">
          <button
            type="button"
            onClick={() => setConfirmLogout(true)}
            className="px-5 py-2.5 rounded-full text-sm font-bold border border-outline text-muted hover:text-coral hover:border-coral transition-colors"
          >
            {t('changeAccount')}
          </button>
        </div>
      </div>

      <footer className="text-center text-xs text-muted/60 mt-10">{t('powered')}</footer>

      {editorTarget !== undefined && (
        <ProfileEditorModal
          lang={lang}
          initial={editorTarget}
          canDelete={profiles.length > 1}
          onSave={(updated) => {
            onSaveProfile(updated);
            setEditorTarget(undefined);
          }}
          onDelete={(target) => {
            setEditorTarget(undefined);
            setDeleteTarget(target);
          }}
          onClose={() => setEditorTarget(undefined)}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          title={t('delete')}
          message={t('profileDeleteConfirm')}
          confirmLabel={t('delete')}
          cancelLabel={t('cancel')}
          danger
          onConfirm={() => {
            onDeleteProfile(deleteTarget.id);
            setDeleteTarget(null);
          }}
          onCancel={() => setDeleteTarget(null)}
        />
      )}

      {pinTarget && (
        <PinModal
          lang={lang}
          mode="unlock"
          title={pinTarget.name}
          expectedHash={pinTarget.pinHash}
          onSuccess={() => {
            const p = pinTarget;
            setPinTarget(null);
            onSelectProfile(p);
          }}
          onClose={() => setPinTarget(null)}
        />
      )}

      {confirmLogout && (
        <ConfirmDialog
          title={t('settingsLogout')}
          message={t('logoutConfirm')}
          confirmLabel={t('settingsLogout')}
          cancelLabel={t('cancel')}
          danger
          onConfirm={() => {
            setConfirmLogout(false);
            onLogout();
          }}
          onCancel={() => setConfirmLogout(false)}
        />
      )}
    </div>
  );
}
