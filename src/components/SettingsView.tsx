import React, { useState } from 'react';
import { Copy, LogOut, ShieldCheck, Trash2, Tv } from 'lucide-react';
import { MAX_PROFILES } from '../types';
import type { AppSettings, Language, Profile, Session, ThemeMode } from '../types';
import { translate } from '../i18n';
import { ConfirmDialog, ProfileAvatar } from './Common';
import { PinModal } from './PinModal';
import { ProfileEditorModal } from './ProfileEditorModal';
import { PWAInstallButton } from './PWAInstall';

export function SettingsView({
  session,
  profile,
  profiles,
  settings,
  onUpdateSettings,
  onSwitchProfile,
  onSaveProfile,
  onDeleteProfile,
  onClearCache,
  onLogout,
  onToast,
}: {
  session: Session;
  profile: Profile;
  profiles: Profile[];
  settings: AppSettings;
  onUpdateSettings: (next: AppSettings) => void;
  onSwitchProfile: () => void;
  onSaveProfile: (profile: Profile) => void;
  onDeleteProfile: (profileId: string) => void;
  onClearCache: () => void;
  onLogout: () => void;
  onToast: (msg: string) => void;
}) {
  const t = (k: Parameters<typeof translate>[1]) => translate(settings.lang, k);
  const [pinModal, setPinModal] = useState<'none' | 'verifyChange' | 'setup' | 'verifyRemove'>('none');
  const [editorTarget, setEditorTarget] = useState<Profile | null | undefined>(undefined);
  const [confirmLogout, setConfirmLogout] = useState(false);

  const msxHost =
    typeof window !== 'undefined' ? window.location.host : '';
  const msxUrl =
    typeof window !== 'undefined' ? `${window.location.origin}/msx/start.json` : '/msx/start.json';

  const copyText = async (value: string, label: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value);
      } else {
        const input = document.createElement('input');
        input.value = value;
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        document.body.removeChild(input);
      }
      onToast(label);
    } catch {
      onToast(value);
    }
  };

  const setLang = (lang: Language) => onUpdateSettings({ ...settings, lang });
  const setTheme = (theme: ThemeMode) => onUpdateSettings({ ...settings, theme });

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-8 pt-4 sm:pt-6 space-y-5">
      <div>
        <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-fg">
          {t('navSettings')}
        </h1>
        <p className="text-sm text-muted mt-1">{profile.name}</p>
      </div>

      {/* Account */}
      <section className="rounded-2xl bg-surface border border-outline p-5">
        <h2 className="text-xs font-extrabold text-muted tracking-wider mb-3">
          {t('settingsAccount')}
        </h2>
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="font-bold text-fg truncate">
              {session.mode === 'm3u'
                ? 'Lista M3U'
                : session.listName || session.username || 'Xtream Codes'}
            </div>
            <div className="text-xs text-muted truncate mt-0.5">
              {session.mode === 'm3u' ? session.m3uUrl : session.serverUrl}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setConfirmLogout(true)}
            className="shrink-0 inline-flex items-center gap-2 px-4 py-2 rounded-full border border-coral-deep/40 text-coral text-xs font-bold hover:bg-coral-deep/15 transition-colors whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{t('settingsLogout')}</span>
          </button>
        </div>
      </section>

      {/* Profile & Parental Controls */}
      <section className="rounded-2xl bg-surface border border-outline p-5 space-y-4">
        <h2 className="text-xs font-extrabold text-muted tracking-wider">
          {t('settingsProfile')}
        </h2>

        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <ProfileAvatar name={profile.name} avatarIndex={profile.avatarIndex} size={46} kids={profile.kids} />
            <div className="min-w-0">
              <div className="font-bold text-fg truncate">{profile.name}</div>
              <div className="text-xs text-muted">
                {profile.kids ? t('kidsBadge') : t('settingsProfiles')}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onSwitchProfile}
            className="px-4 py-2 rounded-full border border-outline text-fg text-xs font-bold hover:border-coral transition-colors whitespace-nowrap"
          >
            {t('switchProfile')}
          </button>
        </div>

        <label className="flex items-center justify-between gap-4 pt-3 border-t border-outline cursor-pointer">
          <div>
            <div className="text-sm font-bold text-fg">{t('kidsMode')}</div>
            <div className="text-xs text-muted">{t('kidsModeDesc')}</div>
          </div>
          <input
            type="checkbox"
            checked={profile.kids}
            onChange={(e) => onSaveProfile({ ...profile, kids: e.target.checked })}
            className="ptv-switch"
          />
        </label>

        <div className="flex items-center justify-between gap-4 pt-3 border-t border-outline">
          <div>
            <div className="text-sm font-bold text-fg flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-teal" />
              <span>{t('settingsParental')}</span>
            </div>
            <div className="text-xs text-muted mt-0.5">
              {profile.pinHash ? t('pinActive') : t('pinInactive')} · {t('pinDesc')}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {profile.pinHash && (
              <button
                type="button"
                onClick={() => setPinModal('verifyRemove')}
                className="px-3.5 py-2 rounded-full border border-coral-deep/40 text-coral text-xs font-bold hover:bg-coral-deep/15 transition-colors whitespace-nowrap"
              >
                {t('pinRemove')}
              </button>
            )}
            <button
              type="button"
              onClick={() => setPinModal(profile.pinHash ? 'verifyChange' : 'setup')}
              className="px-4 py-2 rounded-full border border-outline text-fg text-xs font-bold hover:border-coral transition-colors whitespace-nowrap"
            >
              {t('change')}
            </button>
          </div>
        </div>
      </section>

      {/* Profiles list */}
      <section className="rounded-2xl bg-surface border border-outline p-5 space-y-3">
        <h2 className="text-xs font-extrabold text-muted tracking-wider">
          {t('settingsProfiles')}
        </h2>
        <div className="divide-y divide-outline">
          {profiles.map((p) => (
            <div key={p.id} className="flex items-center justify-between gap-3 py-2.5">
              <div className="flex items-center gap-3 min-w-0">
                <ProfileAvatar name={p.name} avatarIndex={p.avatarIndex} size={36} kids={p.kids} />
                <div className="min-w-0">
                  <div className="text-sm font-bold text-fg truncate">
                    {p.name}
                    {p.id === profile.id && <span className="text-coral font-semibold ml-1.5">· Activo</span>}
                  </div>
                  {p.kids && <div className="text-[11px] text-amber">{t('kidsBadge')}</div>}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditorTarget(p)}
                className="px-3.5 py-1.5 rounded-full border border-outline text-xs font-bold text-fg hover:border-coral transition-colors"
              >
                {t('editProfile')}
              </button>
            </div>
          ))}
        </div>
        {profiles.length < MAX_PROFILES && (
          <button
            type="button"
            onClick={() => setEditorTarget(null)}
            className="w-full py-2.5 rounded-full border border-outline text-sm font-bold text-fg hover:border-coral transition-colors"
          >
            + {t('addProfile')}
          </button>
        )}
      </section>

      {/* Appearance & Language */}
      <section className="rounded-2xl bg-surface border border-outline p-5 space-y-4">
        <h2 className="text-xs font-extrabold text-muted tracking-wider">
          {t('settingsAppearance')}
        </h2>

        <div className="flex items-center justify-between gap-4">
          <span className="text-sm font-bold text-fg">{t('settingsTheme')}</span>
          <div className="flex items-center gap-1 p-1 rounded-full bg-surface-2 border border-outline">
            {(['dark', 'light'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setTheme(mode)}
                className={`px-4 py-1.5 rounded-full text-xs font-bold transition-colors whitespace-nowrap ${
                  settings.theme === mode
                    ? 'bg-coral text-[#1a0d09]'
                    : 'text-muted hover:text-fg'
                }`}
              >
                {mode === 'dark' ? t('themeDark') : t('themeLight')}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 pt-3 border-t border-outline">
          <span className="text-sm font-bold text-fg">{t('settingsLanguage')}</span>
          <div className="flex items-center gap-1.5 flex-wrap justify-end">
            {(
              [
                ['es', 'Español'],
                ['en', 'English'],
                ['pt', 'Português'],
              ] as const
            ).map(([code, label]) => (
              <button
                key={code}
                type="button"
                onClick={() => setLang(code)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors whitespace-nowrap ${
                  settings.lang === code
                    ? 'bg-coral border-coral text-[#1a0d09]'
                    : 'bg-surface-2 border-outline text-muted hover:text-fg'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="pt-3 border-t border-outline space-y-2.5">
          <PWAInstallButton lang={settings.lang} variant="outline" />
          <button
            type="button"
            onClick={onClearCache}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-full border border-outline text-sm font-bold text-fg hover:border-coral transition-colors"
          >
            <Trash2 className="w-4 h-4" />
            <span>{t('settingsClearCache')}</span>
          </button>
        </div>
      </section>

      {/* Media Station X (HTTP / VIDAA) info */}
      <section className="rounded-2xl bg-surface border border-outline p-5 space-y-3">
        <div className="flex items-center gap-2 text-xs font-extrabold text-muted tracking-wider">
          <Tv className="w-4 h-4 text-teal" />
          <span>Media Station X (VIDAA / HTTP)</span>
        </div>
        <p className="text-xs text-muted leading-relaxed">
          Si tu TV (VIDAA / Hisense) no te deja escribir <span className="font-mono text-fg">/</span>, en <strong>Start Parameter → Setup</strong> escribe <strong>solo el dominio</strong> (sin <span className="font-mono">https://</span> ni <span className="font-mono">/msx/start.json</span>). Media Station X lo agrega solo. Si la app está publicada en HTTPS, activa el icono del candado HTTPS en MSX.
        </p>

        {msxHost && (
          <div className="space-y-1.5">
            <div className="text-[11px] font-bold text-muted">Solo dominio (sin barras /):</div>
            <div className="flex items-center gap-2">
              <code className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-surface-2 border border-outline text-xs text-fg truncate font-mono">
                {msxHost}
              </code>
              <button
                type="button"
                onClick={() => void copyText(msxHost, 'Dominio copiado')}
                className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-coral text-[#1a0d09] text-xs font-bold hover:bg-coral-deep hover:text-white transition-colors"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copiar</span>
              </button>
            </div>
          </div>
        )}

        <div className="space-y-1.5">
          <div className="text-[11px] font-bold text-muted">URL completa (opcional):</div>
          <div className="flex items-center gap-2">
            <code className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-surface-2 border border-outline text-xs text-fg truncate font-mono">
              {msxUrl}
            </code>
            <button
              type="button"
              onClick={() => void copyText(msxUrl, 'URL copiada')}
              className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-outline text-fg text-xs font-bold hover:border-coral transition-colors"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Copiar</span>
            </button>
          </div>
        </div>
      </section>

      {/* About */}
      <section className="rounded-2xl bg-surface border border-outline p-5">
        <img
          src="/images/banner.jpg"
          alt="Perrillos TV"
          className="w-full aspect-video object-cover rounded-xl mb-4"
        />
        <div className="flex items-center justify-between">
          <span className="font-black text-fg">Perrillos TV</span>
          <span className="text-xs text-muted font-semibold tabular-nums">v1.0.4</span>
        </div>
        <p className="text-xs text-muted mt-1">{t('tagline')}</p>
      </section>

      <footer className="text-center text-xs text-muted/60 pt-2 pb-4">{t('powered')}</footer>

      {pinModal === 'verifyChange' && (
        <PinModal
          lang={settings.lang}
          mode="unlock"
          title={t('pinCode')}
          expectedHash={profile.pinHash}
          onSuccess={() => setPinModal('setup')}
          onClose={() => setPinModal('none')}
        />
      )}

      {pinModal === 'verifyRemove' && (
        <PinModal
          lang={settings.lang}
          mode="unlock"
          title={t('pinRemove')}
          expectedHash={profile.pinHash}
          onSuccess={() => {
            onSaveProfile({ ...profile, pinHash: '' });
            onToast(t('pinRemoved'));
            setPinModal('none');
          }}
          onClose={() => setPinModal('none')}
        />
      )}

      {pinModal === 'setup' && (
        <PinModal
          lang={settings.lang}
          mode="set"
          title={t('pinSetTitle')}
          canRemove={Boolean(profile.pinHash)}
          onSaveNew={(pinHash) => {
            onSaveProfile({ ...profile, pinHash });
            onToast(t('pinSaved'));
            setPinModal('none');
          }}
          onRemove={() => {
            onSaveProfile({ ...profile, pinHash: '' });
            onToast(t('pinRemoved'));
            setPinModal('none');
          }}
          onClose={() => setPinModal('none')}
        />
      )}

      {editorTarget !== undefined && (
        <ProfileEditorModal
          lang={settings.lang}
          initial={editorTarget}
          canDelete={profiles.length > 1}
          onSave={(updated) => {
            onSaveProfile(updated);
            setEditorTarget(undefined);
          }}
          onDelete={(target) => {
            setEditorTarget(undefined);
            onDeleteProfile(target.id);
          }}
          onClose={() => setEditorTarget(undefined)}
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
