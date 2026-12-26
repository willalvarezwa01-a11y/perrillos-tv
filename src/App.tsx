import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  AppSettings,
  DetailTarget,
  HistoryEntry,
  LibraryData,
  LiveChannel,
  MovieItem,
  NavRoute,
  PlayableItem,
  PlayerQueueState,
  Profile,
  Session,
} from './types';
import { translate } from './i18n';
import { loadLibrary } from './services/iptvApi';
import {
  clearAllCaches,
  getAccountKey,
  loadFavorites,
  loadHistory,
  loadProfiles,
  loadSavedSession,
  loadSettings,
  saveFavorites,
  saveHistory,
  saveProfiles,
  saveSession,
  saveSettings,
} from './services/storage';
import { useRemoteNavigation } from './hooks/useRemoteNavigation';
import { Toast } from './components/Common';
import { LoginView } from './components/LoginView';
import { ProfilesView } from './components/ProfilesView';
import { ShellLayout } from './components/ShellLayout';
import { HomeView } from './components/HomeView';
import { LiveTvView } from './components/LiveTvView';
import { CatalogView } from './components/CatalogView';
import { SearchView } from './components/SearchView';
import { SettingsView } from './components/SettingsView';
import { DetailModal } from './components/DetailModal';
import { PlayerModal } from './components/PlayerModal';
import { OfflineIndicator } from './components/PWAInstall';

export default function App() {
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [session, setSession] = useState<Session | null>(() => loadSavedSession());
  const [profiles, setProfiles] = useState<Profile[]>(() => {
    const s = loadSavedSession();
    return s ? loadProfiles(getAccountKey(s)) : [];
  });
  const [activeProfile, setActiveProfile] = useState<Profile | null>(null);
  const [route, setRoute] = useState<NavRoute>('home');

  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const [history, setHistory] = useState<Record<string, HistoryEntry>>({});

  const [library, setLibrary] = useState<LibraryData | null>(null);
  const [libLoading, setLibLoading] = useState(false);
  const [libError, setLibError] = useState(false);

  const [detailTarget, setDetailTarget] = useState<DetailTarget | null>(null);
  const [playerQueue, setPlayerQueue] = useState<PlayerQueueState | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);

  const accountKey = useMemo(() => (session ? getAccountKey(session) : ''), [session]);
  const t = (k: Parameters<typeof translate>[1]) => translate(settings.lang, k);

  // Enable D-pad / TV remote navigation (Media Station X) except when player handles arrows
  useRemoteNavigation(Boolean(playerQueue));

  // Sync theme class & lang attribute
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', settings.theme === 'dark');
    root.lang = settings.lang;
    saveSettings(settings);
  }, [settings]);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToastMsg(null), 2600);
  }, []);

  // Load favorites & history whenever active profile changes
  useEffect(() => {
    if (!accountKey || !activeProfile) {
      setFavorites(new Set());
      setHistory({});
      return;
    }
    setFavorites(new Set(loadFavorites(accountKey, activeProfile.id)));
    setHistory(loadHistory(accountKey, activeProfile.id));
  }, [accountKey, activeProfile?.id]);

  // Load library when session or profile kids mode changes
  const fetchLib = useCallback(async () => {
    if (!session || !activeProfile) return;
    setLibLoading(true);
    setLibError(false);
    try {
      const data = await loadLibrary(session, activeProfile.kids);
      setLibrary(data);
    } catch {
      setLibError(true);
    } finally {
      setLibLoading(false);
    }
  }, [session, activeProfile?.id, activeProfile?.kids]);

  useEffect(() => {
    if (!session || !activeProfile) {
      setLibrary(null);
      return;
    }
    void fetchLib();
  }, [fetchLib]);

  const handleLoginSuccess = (newSession: Session) => {
    saveSession(newSession);
    const key = getAccountKey(newSession);
    const loadedProfiles = loadProfiles(key);
    setSession(newSession);
    setProfiles(loadedProfiles);
    setActiveProfile(null);
    setRoute('home');
  };

  const handleLogout = () => {
    saveSession(null);
    setSession(null);
    setProfiles([]);
    setActiveProfile(null);
    setLibrary(null);
    setDetailTarget(null);
    setPlayerQueue(null);
    setRoute('home');
  };

  const handleSaveProfile = (updated: Profile) => {
    if (!accountKey) return;
    const exists = profiles.some((p) => p.id === updated.id);
    const next = exists
      ? profiles.map((p) => (p.id === updated.id ? updated : p))
      : [...profiles, updated];
    setProfiles(next);
    saveProfiles(accountKey, next);
    if (activeProfile?.id === updated.id) {
      setActiveProfile(updated);
    }
  };

  const handleDeleteProfile = (profileId: string) => {
    if (!accountKey || profiles.length <= 1) return;
    const next = profiles.filter((p) => p.id !== profileId);
    setProfiles(next);
    saveProfiles(accountKey, next);
    if (activeProfile?.id === profileId) {
      setActiveProfile(null);
    }
  };

  const handleToggleFav = (key: string) => {
    if (!accountKey || !activeProfile) return;
    setFavorites((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      saveFavorites(accountKey, activeProfile.id, Array.from(next));
      return next;
    });
  };

  const handleSaveProgress = useCallback(
    (entry: HistoryEntry) => {
      if (!accountKey || !activeProfile) return;
      setHistory((prev) => {
        const next = { ...prev, [entry.key]: entry };
        saveHistory(accountKey, activeProfile.id, next);
        return next;
      });
    },
    [accountKey, activeProfile]
  );

  const handlePlayMovie = (movie: MovieItem, extOverride?: string) => {
    setDetailTarget(null);
    setPlayerQueue({
      mode: 'vod',
      index: 0,
      items: [
        {
          id: movie.id,
          title: movie.name,
          poster: movie.poster,
          ext: extOverride || movie.ext || 'mp4',
          url: movie.url,
        },
      ],
    });
  };

  const handlePlayLive = (channel: LiveChannel, list: LiveChannel[]) => {
    const idx = Math.max(
      0,
      list.findIndex((c) => c.id === channel.id)
    );
    setPlayerQueue({
      mode: 'live',
      index: idx,
      items: list.map((c) => ({
        id: c.id,
        title: c.name,
        poster: c.icon,
        url: c.url,
        direct: c.direct,
      })),
    });
  };

  const handlePlayEpisodes = (items: PlayableItem[], startIndex: number) => {
    setDetailTarget(null);
    setPlayerQueue({
      mode: 'vod',
      index: startIndex,
      items,
    });
  };

  const handleResumeHistory = (entry: HistoryEntry) => {
    if (entry.seriesId) {
      const found = library?.series.find((s) => s.id === entry.seriesId);
      if (found) {
        setDetailTarget({ kind: 'series', item: found });
        return;
      }
      setDetailTarget({
        kind: 'series',
        item: {
          id: entry.seriesId,
          name: entry.seriesName || entry.title,
          poster: entry.seriesPoster || entry.poster,
          plot: '',
          cast: '',
          genre: '',
          rating: '',
          year: '',
          added: 0,
          categoryId: '',
        },
      });
      return;
    }

    setPlayerQueue({
      mode: 'vod',
      index: 0,
      items: [
        {
          id: entry.id,
          title: entry.title,
          poster: entry.poster,
          ext: entry.ext || 'mp4',
          url: entry.url,
        },
      ],
    });
  };

  const handleClearCache = () => {
    clearAllCaches();
    showToast(t('cacheCleared'));
    void fetchLib();
  };

  if (!session) {
    return (
      <>
        <LoginView lang={settings.lang} onLoginSuccess={handleLoginSuccess} />
        <OfflineIndicator lang={settings.lang} />
        <Toast message={toastMsg} />
      </>
    );
  }

  if (!activeProfile) {
    return (
      <>
        <ProfilesView
          lang={settings.lang}
          profiles={profiles}
          onSelectProfile={(p) => {
            setActiveProfile(p);
            setRoute('home');
          }}
          onSaveProfile={handleSaveProfile}
          onDeleteProfile={handleDeleteProfile}
          onLogout={handleLogout}
        />
        <OfflineIndicator lang={settings.lang} />
        <Toast message={toastMsg} />
      </>
    );
  }

  return (
    <>
      <ShellLayout
        lang={settings.lang}
        route={route}
        profile={activeProfile}
        onNavigate={setRoute}
        onSwitchProfile={() => {
          setDetailTarget(null);
          setPlayerQueue(null);
          setActiveProfile(null);
        }}
      >
        {route === 'home' && (
          <HomeView
            lang={settings.lang}
            library={library}
            loading={libLoading}
            error={libError}
            favorites={favorites}
            history={history}
            onRetry={() => void fetchLib()}
            onToggleFav={handleToggleFav}
            onOpenDetail={setDetailTarget}
            onPlayMovie={handlePlayMovie}
            onPlayLive={handlePlayLive}
            onResumeHistory={handleResumeHistory}
          />
        )}

        {route === 'live' && (
          <LiveTvView
            lang={settings.lang}
            library={library}
            loading={libLoading}
            error={libError}
            favorites={favorites}
            onRetry={() => void fetchLib()}
            onToggleFav={handleToggleFav}
            onPlayChannel={handlePlayLive}
          />
        )}

        {route === 'movies' && (
          <CatalogView
            key="movies"
            kind="movie"
            lang={settings.lang}
            library={library}
            loading={libLoading}
            error={libError}
            favorites={favorites}
            onRetry={() => void fetchLib()}
            onToggleFav={handleToggleFav}
            onOpenDetail={setDetailTarget}
          />
        )}

        {route === 'series' && (
          <CatalogView
            key="series"
            kind="series"
            lang={settings.lang}
            library={library}
            loading={libLoading}
            error={libError}
            favorites={favorites}
            onRetry={() => void fetchLib()}
            onToggleFav={handleToggleFav}
            onOpenDetail={setDetailTarget}
          />
        )}

        {route === 'search' && (
          <SearchView
            lang={settings.lang}
            library={library}
            loading={libLoading}
            favorites={favorites}
            onToggleFav={handleToggleFav}
            onOpenDetail={setDetailTarget}
            onPlayChannel={handlePlayLive}
          />
        )}

        {route === 'settings' && (
          <SettingsView
            session={session}
            profile={activeProfile}
            profiles={profiles}
            settings={settings}
            onUpdateSettings={setSettings}
            onSwitchProfile={() => setActiveProfile(null)}
            onSaveProfile={handleSaveProfile}
            onDeleteProfile={handleDeleteProfile}
            onClearCache={handleClearCache}
            onLogout={handleLogout}
            onToast={showToast}
          />
        )}
      </ShellLayout>

      {detailTarget && (
        <DetailModal
          lang={settings.lang}
          session={session}
          target={detailTarget}
          isFav={favorites.has(`${detailTarget.kind}:${detailTarget.item.id}`)}
          onToggleFav={() => handleToggleFav(`${detailTarget.kind}:${detailTarget.item.id}`)}
          onPlayMovie={handlePlayMovie}
          onPlayEpisodes={handlePlayEpisodes}
          onClose={() => setDetailTarget(null)}
        />
      )}

      {playerQueue && (
        <PlayerModal
          lang={settings.lang}
          session={session}
          queue={playerQueue}
          history={history}
          onSaveProgress={handleSaveProgress}
          onIndexChange={(idx) => setPlayerQueue((prev) => (prev ? { ...prev, index: idx } : null))}
          onClose={() => setPlayerQueue(null)}
        />
      )}

      <OfflineIndicator lang={settings.lang} />
      <Toast message={toastMsg} />
    </>
  );
}
