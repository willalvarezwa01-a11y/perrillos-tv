import React, { useState } from 'react';
import { Loader2, Tv } from 'lucide-react';
import type { Language, LoginMode, Session } from '../types';
import { translate } from '../i18n';
import { authenticateM3u, authenticateXtream } from '../services/iptvApi';
import { loadLastLogin, saveLastLogin } from '../services/storage';
import { normalizeServerUrl } from '../utils/formats';
import { PWAInstallButton } from './PWAInstall';

export function LoginView({
  lang,
  onLoginSuccess,
}: {
  lang: Language;
  onLoginSuccess: (session: Session) => void;
}) {
  const t = (k: Parameters<typeof translate>[1]) => translate(lang, k);
  const last = loadLastLogin();

  const [mode, setMode] = useState<LoginMode>(last.mode === 'm3u' ? 'm3u' : 'xtream');
  const [serverUrl, setServerUrl] = useState(last.serverUrl || '');
  const [username, setUsername] = useState(last.username || '');
  const [password, setPassword] = useState('');
  const [listName, setListName] = useState(last.listName || '');
  const [m3uUrl, setM3uUrl] = useState(last.m3uUrl || '');
  const [remember, setRemember] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode === 'm3u') {
      const normalized = normalizeServerUrl(m3uUrl);
      if (!m3uUrl.trim()) {
        setError(t('loginErrorM3uRequired'));
        return;
      }
      if (!normalized) {
        setError(t('loginErrorM3uInvalid'));
        return;
      }
      setLoading(true);
      try {
        // Keep exact query string of the M3U URL while normalizing protocol
        let fullUrl = m3uUrl.trim();
        if (!/^https?:\/\//i.test(fullUrl)) fullUrl = `http://${fullUrl}`;
        const session = await authenticateM3u(fullUrl, remember);
        saveLastLogin({ mode: 'm3u', m3uUrl: fullUrl });
        onLoginSuccess(session);
      } catch (err) {
        const msg = err instanceof Error ? err.message : '';
        setError(/NOT_M3U|HTTP 4/.test(msg) ? t('loginErrorAuth') : t('loginErrorNetwork'));
      } finally {
        setLoading(false);
      }
      return;
    }

    const server = normalizeServerUrl(serverUrl);
    const user = username.trim();
    if (!server || !user || !password) {
      setError(t('loginErrorFields'));
      return;
    }
    setLoading(true);
    try {
      const session = await authenticateXtream(server, user, password, listName.trim(), remember);
      saveLastLogin({ mode: 'xtream', serverUrl: server, username: user, listName: listName.trim() });
      onLoginSuccess(session);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      setError(/AUTH_FAILED|HTTP 4/.test(msg) ? t('loginErrorAuth') : t('loginErrorNetwork'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-dvh flex flex-col lg:flex-row bg-midnight text-cream relative overflow-hidden">
      {/* Ambient glows */}
      <div
        className="pointer-events-none absolute -top-40 -left-40 w-[460px] h-[460px] rounded-full blur-[110px]"
        style={{ background: 'rgba(255, 107, 87, 0.2)' }}
      />
      <div
        className="pointer-events-none absolute -bottom-40 -right-40 w-[420px] h-[420px] rounded-full blur-[110px]"
        style={{ background: 'rgba(51, 214, 192, 0.14)' }}
      />

      {/* Desktop Brand Banner */}
      <div className="hidden lg:flex relative flex-[1.12] min-h-dvh items-end overflow-hidden">
        <img
          src="/images/banner.jpg"
          alt="Perrillos TV"
          className="absolute inset-0 w-full h-full object-cover opacity-85"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(90deg, rgba(11,10,20,0.12) 0%, rgba(11,10,20,0.2) 55%, rgba(11,10,20,0.96) 100%), linear-gradient(0deg, rgba(11,10,20,0.92) 0%, rgba(11,10,20,0) 55%)',
          }}
        />
        <div className="relative z-10 p-12 max-w-xl">
          <img
            src="/icons/icon-192.png"
            alt="Perrillos TV"
            className="w-20 h-20 rounded-2xl shadow-2xl border border-white/20 mb-5"
          />
          <h1 className="text-5xl font-black tracking-tight text-cream flex items-center gap-3">
            <span>Perrillos</span>
            <span className="inline-block bg-teal text-midnight text-xl font-black px-2.5 py-1 rounded-lg">
              TV
            </span>
          </h1>
          <p className="text-cream/75 text-lg mt-2">{t('tagline')}</p>
        </div>
      </div>

      {/* Form Panel */}
      <div className="relative z-10 flex-1 flex flex-col justify-center items-center px-5 py-8 lg:p-10">
        <form
          onSubmit={handleSubmit}
          noValidate
          className="w-full max-w-[440px] rounded-[26px] bg-ink/90 border border-outline p-7 shadow-2xl backdrop-blur-md"
        >
          <div className="flex items-center gap-3.5 mb-6">
            <img
              src="/icons/icon-192.png"
              alt="Perrillos TV"
              className="w-14 h-14 rounded-2xl shrink-0 border border-white/15"
            />
            <div className="min-w-0">
              <h2 className="text-2xl font-black text-cream leading-tight">{t('welcome')}</h2>
              <p className="text-sm text-muted mt-0.5">
                {mode === 'm3u' ? t('loginSubtitleM3u') : t('loginSubtitleXtream')}
              </p>
            </div>
          </div>

          <div className="flex gap-2 mb-5" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'xtream'}
              onClick={() => {
                setMode('xtream');
                setError(null);
              }}
              className={`flex-1 py-2.5 px-3 rounded-xl text-sm font-bold transition-colors whitespace-nowrap ${
                mode === 'xtream'
                  ? 'bg-coral text-[#1a0d09]'
                  : 'bg-surface-2 text-muted border border-outline hover:text-cream'
              }`}
            >
              {t('tabXtream')}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'm3u'}
              onClick={() => {
                setMode('m3u');
                setError(null);
              }}
              className={`flex-1 py-2.5 px-3 rounded-xl text-sm font-bold transition-colors whitespace-nowrap ${
                mode === 'm3u'
                  ? 'bg-coral text-[#1a0d09]'
                  : 'bg-surface-2 text-muted border border-outline hover:text-cream'
              }`}
            >
              {t('tabM3u')}
            </button>
          </div>

          {mode === 'xtream' ? (
            <div className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-muted mb-1.5">{t('server')}</label>
                <input
                  type="text"
                  inputMode="url"
                  autoComplete="url"
                  autoCapitalize="none"
                  spellCheck={false}
                  value={serverUrl}
                  onChange={(e) => setServerUrl(e.target.value)}
                  placeholder="tu-panel.tv:8080"
                  className="w-full h-12 px-3.5 rounded-xl bg-midnight/70 border border-outline text-cream text-sm outline-none focus:border-coral transition-colors placeholder:text-muted/50"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-muted mb-1.5">{t('user')}</label>
                <input
                  type="text"
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full h-12 px-3.5 rounded-xl bg-midnight/70 border border-outline text-cream text-sm outline-none focus:border-coral transition-colors"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-muted mb-1.5">{t('pass')}</label>
                <input
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full h-12 px-3.5 rounded-xl bg-midnight/70 border border-outline text-cream text-sm outline-none focus:border-coral transition-colors"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-muted mb-1.5">{t('listName')}</label>
                <input
                  type="text"
                  value={listName}
                  onChange={(e) => setListName(e.target.value)}
                  placeholder={t('listNameHint')}
                  className="w-full h-12 px-3.5 rounded-xl bg-midnight/70 border border-outline text-cream text-sm outline-none focus:border-coral transition-colors placeholder:text-muted/50"
                />
              </div>
            </div>
          ) : (
            <div>
              <label className="block text-xs font-bold text-muted mb-1.5">{t('m3uUrl')}</label>
              <input
                type="url"
                inputMode="url"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                value={m3uUrl}
                onChange={(e) => setM3uUrl(e.target.value)}
                placeholder={t('m3uHint')}
                className="w-full h-12 px-3.5 rounded-xl bg-midnight/70 border border-outline text-cream text-sm outline-none focus:border-coral transition-colors placeholder:text-muted/50"
              />
            </div>
          )}

          <label className="flex items-center gap-2.5 mt-4 mb-4 text-sm text-muted cursor-pointer">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              className="w-4 h-4 accent-coral rounded"
            />
            <span>{t('remember')}</span>
          </label>

          {error && (
            <div
              role="alert"
              className="mb-4 px-3.5 py-2.5 rounded-xl bg-coral-deep/15 border border-coral-deep/40 text-xs font-medium text-[#ffb4a8] leading-relaxed"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full h-12 rounded-full bg-coral text-[#1a0d09] font-extrabold text-sm flex items-center justify-center gap-2 hover:bg-coral-deep hover:text-white transition-colors disabled:opacity-70"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{t('connecting')}</span>
              </>
            ) : (
              <>
                <Tv className="w-4 h-4" />
                <span>{t('connect')}</span>
              </>
            )}
          </button>

          <PWAInstallButton lang={lang} variant="login" />

          <p className="text-center text-xs text-cream/45 mt-4">{t('loginSecure')}</p>
        </form>

        <footer className="mt-6 text-xs text-cream/40 tracking-wide">{t('powered')}</footer>
      </div>
    </div>
  );
}
