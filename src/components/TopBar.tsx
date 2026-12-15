import { Search, SlidersHorizontal, User, X } from 'lucide-react';
import type { AuthUser, CardType, SyncState } from '../types/card';
import { GlassPillTabs } from './common/GlassPillTabs';
import { GlassLayer, GlassStyles } from './liquid-glass';

export type ViewMode = 'wall' | 'widgets';

interface TopBarProps {
  user: AuthUser | null;
  syncState: SyncState;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  filterType: CardType | 'all';
  onFilterTypeChange: (t: CardType | 'all') => void;
  onOpenAccount: () => void;
  onOpenSettings: () => void;
}

const FILTER_OPTIONS: Array<{ value: CardType | 'all'; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'research', label: 'Research' },
  { value: 'note', label: 'Notes' },
  { value: 'checklist', label: 'Checklists' },
  { value: 'streak', label: 'Streaks' },
  { value: 'photo', label: 'Photos' },
  { value: 'voice', label: 'Voice' },
];

export function TopBar({
  user,
  syncState,
  searchQuery,
  onSearchChange,
  filterType,
  onFilterTypeChange,
  onOpenAccount,
  onOpenSettings,
}: TopBarProps) {
  const initials = user?.displayName
    ? user.displayName
        .split(' ')
        .map((p) => p[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : '';

  const syncDotClass = !user
    ? 'bg-zinc-400'
    : syncState.status === 'syncing'
    ? 'bg-[#FFDD3E] animate-pulse'
    : syncState.status === 'offline' || syncState.status === 'error'
    ? 'bg-[#FF7849]'
    : 'bg-emerald-500';

  return (
    <header className="pt-safe z-30 shrink-0 border-b border-ui-border bg-ui-top px-3.5 pb-2.5 sm:px-5">
      <GlassStyles />
      <div className="mx-auto flex max-w-7xl flex-col gap-2.5">
        {/* Row 1: Left Brand | Center Search Capsule | Right 2 Pill Capsules */}
        <div className="flex items-center justify-between gap-3">
          {/* Left: UR Logo + small "Your Space" wordmark */}
          <div className="flex shrink-0 items-center gap-2.5">
            <div className="h-9 w-9 overflow-hidden rounded-xl border-2 border-black bg-[#FFDD3E] shadow-[2px_2px_0px_#000]">
              <img
                src="/brand-icon.png"
                alt="Your Space UR Logo"
                className="h-full w-full object-cover"
              />
            </div>
            <span className="text-sm font-black tracking-tight text-ui-text">
              Your Space
            </span>
          </div>

          {/* Center Search Capsule (desktop) */}
          <div className="relative hidden max-w-md flex-1 md:block">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ui-subtle" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search notes, research, habits..."
              className="h-9 w-full rounded-full border border-ui-border-strong bg-ui-inset pl-9 pr-8 text-xs text-ui-text placeholder:text-ui-subtle outline-none transition focus:border-[#FFDD3E]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-ui-muted hover:text-ui-text"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Right Side: Strictly 2 Liquid-Glass Pill Capsules */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              data-glass-host=""
              onClick={onOpenAccount}
              aria-label={user ? `Account: ${user.displayName}` : 'Sign in or Account'}
              className="flex h-9 items-center gap-2 rounded-full border border-ui-border-strong bg-ui-card px-3 text-xs font-semibold text-ui-text transition hover:border-black active:scale-95"
            >
              <GlassLayer material="tinted" pull={false} />
              <span className="relative flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded-full bg-ui-elevated text-[10px] font-black text-ui-text">
                {user?.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.displayName}
                    className="h-full w-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : user ? (
                  initials || 'U'
                ) : (
                  <User className="h-3.5 w-3.5 text-ui-muted" />
                )}
                <span
                  className={`absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full border border-ui-card ${syncDotClass}`}
                />
              </span>
              <span className="hidden max-w-[110px] truncate sm:inline">
                {user ? user.displayName : 'Guest'}
              </span>
            </button>

            <button
              type="button"
              data-glass-host=""
              onClick={onOpenSettings}
              aria-label="Open Settings"
              className="flex h-9 items-center gap-1.5 rounded-full border-2 border-black bg-[#FFDD3E] px-4 text-xs font-black text-black shadow-[2px_2px_0px_#000] transition hover:bg-[#FDD34D]"
            >
              <GlassLayer material="tinted" />
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Settings</span>
            </button>
          </div>
        </div>

        {/* Mobile Search Capsule */}
        <div className="relative md:hidden">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ui-subtle" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search your wall..."
            className="h-9 w-full rounded-full border border-ui-border-strong bg-ui-inset pl-9 pr-8 text-xs text-ui-text placeholder:text-ui-subtle outline-none focus:border-[#FFDD3E]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-ui-muted hover:text-ui-text"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Traveling Liquid-Glass Lens Pill Filter Bar */}
        <div className="thin-scrollbar flex items-center overflow-x-auto pb-0.5">
          <GlassPillTabs
            ariaLabel="Filter cards by type"
            options={FILTER_OPTIONS}
            value={filterType}
            onChange={onFilterTypeChange}
            size="sm"
          />
        </div>
      </div>
    </header>
  );
}
