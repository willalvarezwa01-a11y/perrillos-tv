import type { AppSettings, HistoryEntry, LiveStreamConfig, Profile, Session, StreamUa } from '../types';
import { simpleHash } from '../utils/formats';

const PREFIX = 'ptv:';

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // Ignore quota errors
  }
}

function removeKey(key: string): void {
  try {
    localStorage.removeItem(PREFIX + key);
  } catch {
    // Ignore storage errors
  }
}

export function getAccountKey(session: Session): string {
  if (session.mode === 'm3u' && session.m3uUrl) {
    return simpleHash(`m3u|${session.m3uUrl}`);
  }
  return simpleHash(`${session.serverUrl || ''}|${session.username || ''}`);
}

export function loadSettings(): AppSettings {
  return readJson<AppSettings>('settings', { lang: 'es', theme: 'dark' });
}

export function saveSettings(settings: AppSettings): void {
  writeJson('settings', settings);
}

export function loadSavedSession(): Session | null {
  return readJson<Session | null>('session', null);
}

export function saveSession(session: Session | null): void {
  if (session && session.remember) {
    writeJson('session', session);
  } else {
    removeKey('session');
  }
}

export function loadLastLogin(): {
  serverUrl?: string;
  username?: string;
  listName?: string;
  m3uUrl?: string;
  mode?: 'xtream' | 'm3u';
} {
  return readJson('lastLogin', {});
}

export function saveLastLogin(data: {
  serverUrl?: string;
  username?: string;
  listName?: string;
  m3uUrl?: string;
  mode?: 'xtream' | 'm3u';
}): void {
  const prev = loadLastLogin();
  writeJson('lastLogin', { ...prev, ...data });
}

export function loadProfiles(accountKey: string): Profile[] {
  const stored = readJson<Profile[]>(`profiles:${accountKey}`, []);
  if (Array.isArray(stored) && stored.length > 0) return stored;
  const fallback: Profile[] = [
    {
      id: 'p1',
      name: 'Perfil 1',
      avatarIndex: 0,
      kids: false,
      pinHash: '',
      createdAt: Date.now(),
    },
  ];
  writeJson(`profiles:${accountKey}`, fallback);
  return fallback;
}

export function saveProfiles(accountKey: string, profiles: Profile[]): void {
  writeJson(`profiles:${accountKey}`, profiles);
}

export function loadFavorites(accountKey: string, profileId: string): string[] {
  return readJson<string[]>(`fav:${accountKey}:${profileId}`, []);
}

export function saveFavorites(accountKey: string, profileId: string, favs: string[]): void {
  writeJson(`fav:${accountKey}:${profileId}`, favs);
}

export function loadHistory(accountKey: string, profileId: string): Record<string, HistoryEntry> {
  return readJson<Record<string, HistoryEntry>>(`hist:${accountKey}:${profileId}`, {});
}

export function saveHistory(
  accountKey: string,
  profileId: string,
  hist: Record<string, HistoryEntry>
): void {
  writeJson(`hist:${accountKey}:${profileId}`, hist);
}

export function loadStreamBase(accountKey: string): string | null {
  return readJson<string | null>(`streamBase:${accountKey}`, null);
}

export function saveStreamBase(accountKey: string, base: string | null): void {
  if (base) writeJson(`streamBase:${accountKey}`, base);
  else removeKey(`streamBase:${accountKey}`);
}

export function loadLiveCfg(accountKey: string): LiveStreamConfig | null {
  return readJson<LiveStreamConfig | null>(`liveCfg:${accountKey}`, null);
}

export function saveLiveCfg(accountKey: string, cfg: LiveStreamConfig | null): void {
  if (cfg) writeJson(`liveCfg:${accountKey}`, cfg);
  else removeKey(`liveCfg:${accountKey}`);
}

const VALID_UAS = new Set<StreamUa>(['web', 'iptv', 'vlc', 'ffmpeg', 'none']);

export function loadStreamUa(accountKey: string): StreamUa {
  const val = readJson<string>(`streamUa:${accountKey}`, 'web');
  return VALID_UAS.has(val as StreamUa) ? (val as StreamUa) : 'web';
}

export function saveStreamUa(accountKey: string, ua: StreamUa): void {
  writeJson(`streamUa:${accountKey}`, ua);
}

export function cacheGet<T>(key: string, ttlMs: number): T | null {
  const entry = readJson<{ t: number; v: T } | null>(`cache:${key}`, null);
  if (!entry || typeof entry.t !== 'number') return null;
  if (Date.now() - entry.t > ttlMs) return null;
  return entry.v;
}

export function cacheSet<T>(key: string, value: T): void {
  writeJson(`cache:${key}`, { t: Date.now(), v: value });
}

export function clearAllCaches(): void {
  try {
    const keys: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(`${PREFIX}cache:`)) keys.push(k);
    }
    keys.forEach((k) => localStorage.removeItem(k));
  } catch {
    // Ignore errors
  }
}
