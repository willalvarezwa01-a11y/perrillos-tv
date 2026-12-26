import React from 'react';
import { Clapperboard, Film, Home, Search, Settings, Tv } from 'lucide-react';
import type { Language, NavRoute, Profile } from '../types';
import { translate } from '../i18n';
import { AppLogo, ProfileAvatar } from './Common';

export function ShellLayout({
  lang,
  route,
  profile,
  onNavigate,
  onSwitchProfile,
  children,
}: {
  lang: Language;
  route: NavRoute;
  profile: Profile;
  onNavigate: (r: NavRoute) => void;
  onSwitchProfile: () => void;
  children: React.ReactNode;
}) {
  const t = (k: Parameters<typeof translate>[1]) => translate(lang, k);

  const navItems: Array<{ id: NavRoute; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'home', label: t('navHome'), icon: Home },
    { id: 'live', label: t('navLive'), icon: Tv },
    { id: 'movies', label: t('navMovies'), icon: Film },
    { id: 'series', label: t('navSeries'), icon: Clapperboard },
    { id: 'search', label: t('navSearch'), icon: Search },
    { id: 'settings', label: t('navSettings'), icon: Settings },
  ];

  const mobileTabs = navItems.slice(0, 5);

  return (
    <div className="min-h-dvh flex flex-col md:flex-row bg-canvas text-fg">
      {/* Desktop Left Navigation Rail */}
      <aside className="hidden md:flex md:w-[230px] lg:w-[246px] shrink-0 flex-col bg-surface border-r border-outline p-4 sticky top-0 h-dvh">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="px-2 py-1 text-left rounded-xl"
        >
          <AppLogo size="sm" />
        </button>

        <nav className="mt-7 flex flex-col gap-1" aria-label="Primary">
          {navItems.map(({ id, label, icon: Icon }) => {
            const active = route === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onNavigate(id)}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-coral/15 text-coral font-extrabold'
                    : 'text-muted hover:bg-surface-2 hover:text-fg font-semibold'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        <div className="flex-1" />

        <button
          type="button"
          onClick={onSwitchProfile}
          className="flex items-center gap-3 p-2.5 rounded-2xl bg-surface-2 border border-outline hover:border-coral transition-colors text-left"
        >
          <ProfileAvatar name={profile.name} avatarIndex={profile.avatarIndex} size={40} kids={profile.kids} />
          <div className="min-w-0 flex-1">
            <div className="text-sm font-extrabold text-fg truncate">{profile.name}</div>
            <div className="text-[11px] text-muted truncate">
              {profile.kids ? t('kidsBadge') : t('switchProfile')}
            </div>
          </div>
        </button>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile Top Bar */}
        <header className="md:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-2.5 bg-surface/95 backdrop-blur-md border-b border-outline">
          <button type="button" onClick={() => onNavigate('home')}>
            <AppLogo size="xs" />
          </button>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onNavigate('search')}
              aria-label={t('navSearch')}
              className="w-10 h-10 rounded-full flex items-center justify-center bg-surface-2 text-fg"
            >
              <Search className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              aria-label={t('navSettings')}
              className="w-10 h-10 rounded-full flex items-center justify-center bg-surface-2 text-fg"
            >
              <Settings className="w-5 h-5" />
            </button>
          </div>
        </header>

        <main className="flex-1 pb-24 md:pb-10">{children}</main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 flex items-center justify-around px-1 pt-1.5 pb-[max(0.45rem,env(safe-area-inset-bottom))] bg-surface/95 backdrop-blur-md border-t border-outline"
        aria-label="Mobile"
      >
        {mobileTabs.map(({ id, label, icon: Icon }) => {
          const active = route === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onNavigate(id)}
              className={`flex-1 flex flex-col items-center gap-0.5 py-1.5 rounded-xl text-[11px] font-semibold transition-colors ${
                active ? 'text-coral' : 'text-muted'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="truncate max-w-[68px]">{label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
