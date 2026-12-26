export type Language = 'es' | 'en' | 'pt';
export type ThemeMode = 'dark' | 'light';
export type NavRoute = 'home' | 'live' | 'movies' | 'series' | 'search' | 'settings';
export type LoginMode = 'xtream' | 'm3u';
export type MediaKind = 'movie' | 'series' | 'live';
export type StreamUa = 'web' | 'iptv' | 'vlc' | 'ffmpeg' | 'none';

export interface Session {
  mode: LoginMode;
  serverUrl?: string;
  username?: string;
  password?: string;
  listName?: string;
  m3uUrl?: string;
  remember: boolean;
}

export interface Profile {
  id: string;
  name: string;
  avatarIndex: number;
  kids: boolean;
  pinHash: string;
  createdAt: number;
}

export interface Category {
  id: string;
  name: string;
}

export interface LiveChannel {
  id: string;
  num: string;
  name: string;
  icon: string;
  categoryId: string;
  categoryName?: string;
  direct?: string;
  url?: string;
  ext?: string;
}

export interface MovieItem {
  id: string;
  name: string;
  poster: string;
  rating: string;
  added: number;
  ext: string;
  categoryId: string;
  categoryName?: string;
  url?: string;
}

export interface SeriesItem {
  id: string;
  name: string;
  poster: string;
  backdrop?: string;
  plot: string;
  cast: string;
  genre: string;
  rating: string;
  year: string;
  added: number;
  categoryId: string;
  categoryName?: string;
  url?: string;
  ext?: string;
}

export interface MovieDetail {
  plot: string;
  genre: string;
  year: string;
  duration: string;
  cast: string;
  director: string;
  rating: string;
  backdrop: string;
  ext?: string;
}

export interface EpisodeItem {
  id: string;
  seriesId: string;
  seriesName: string;
  seriesPoster: string;
  season: number;
  episodeNum: number;
  title: string;
  duration: string;
  plot: string;
  image: string;
  ext: string;
}

export interface SeriesDetail {
  plot: string;
  genre: string;
  year: string;
  cast: string;
  rating: string;
  backdrop: string;
  seasons: Array<{
    season: number;
    episodes: EpisodeItem[];
  }>;
}

export interface HistoryEntry {
  key: string; // movie:<id> or ep:<id>
  id: string;
  title: string;
  sub?: string;
  seriesId?: string;
  seriesName?: string;
  seriesPoster?: string;
  poster: string;
  season?: number;
  episodeNum?: number;
  ext: string;
  url?: string;
  positionSec: number;
  durationSec: number;
  updatedAt: number;
}

export interface PlayableItem {
  id: string;
  title: string;
  sub?: string;
  poster?: string;
  ext?: string;
  url?: string;
  direct?: string;
  seriesId?: string;
  seriesName?: string;
  seriesPoster?: string;
  season?: number;
  episodeNum?: number;
}

export interface PlayerQueueState {
  mode: 'live' | 'vod';
  items: PlayableItem[];
  index: number;
}

export interface LiveStreamConfig {
  origin: string;
  user: string;
  pass: string;
  ext: 'm3u8' | 'ts';
  prefix?: 'live' | '';
}

export interface LibraryData {
  live: LiveChannel[];
  movies: MovieItem[];
  series: SeriesItem[];
  liveCategories: Category[];
  movieCategories: Category[];
  seriesCategories: Category[];
}

export interface AppSettings {
  lang: Language;
  theme: ThemeMode;
}

export type DetailTarget =
  | { kind: 'movie'; item: MovieItem }
  | { kind: 'series'; item: SeriesItem };

export const AVATAR_PALETTE: ReadonlyArray<readonly [string, string]> = [
  ['#FF6B57', '#FF9D7A'],
  ['#33D6C0', '#7CE8D8'],
  ['#8B7CFF', '#C0B4FF'],
  ['#FFC24B', '#FFE29B'],
  ['#FF7EB6', '#FFB8D3'],
  ['#6EC1FF', '#A9DCFF'],
];

export const MAX_PROFILES = 3;
