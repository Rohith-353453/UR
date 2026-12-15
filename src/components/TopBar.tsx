import { Pencil, Search, Settings, User, X } from 'lucide-react';
import type {
  AuthUser,
  NavTabConfig,
  SyncState,
  WallFilterId,
} from '../types/card';
import { GlassPillTabs } from './common/GlassPillTabs';
import { GlassLayer, GlassStyles } from './liquid-glass';

export type ViewMode = 'wall' | 'widgets';

interface TopBarProps {
  user: AuthUser | null;
  syncState: SyncState;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  filterType: WallFilterId;
  onFilterTypeChange: (t: WallFilterId) => void;
  navTabs: NavTabConfig[];
  onGoHome: () => void;
  onOpenCustomizeNav: () => void;
  onOpenAccount: () => void;
  onOpenSettings: () => void;
}

export function TopBar({
  user,
  syncState,
  searchQuery,
  onSearchChange,
  filterType,
  onFilterTypeChange,
  navTabs,
  onGoHome,
  onOpenCustomizeNav,
  onOpenAccount,
  onOpenSettings,
}: TopBarProps) {
  const visibleTabs = navTabs
    .filter((t) => t.visible)
    .map((t) => ({ value: t.id, label: t.label }));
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
          {/* Left: Clickable UR Logo + "Your Space" -> returns to Home Wall */}
          <button
            type="button"
            onClick={onGoHome}
            aria-label="Return to Home Wall"
            title="Home Wall"
            className="group flex shrink-0 items-center gap-2.5 rounded-full pr-2 text-left transition active:scale-95"
          >
            <div className="h-9 w-9 overflow-hidden rounded-xl border-2 border-black bg-[#FFDD3E] shadow-[2px_2px_0px_#000] transition-transform group-hover:scale-105">
              <img
                src="/brand-icon.png"
                alt="Your Space UR Logo"
                className="h-full w-full object-cover"
              />
            </div>
            <span className="text-sm font-black tracking-tight text-ui-text">
              Your Space
            </span>
          </button>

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

          {/* Right Side: Unified Account Hub Pill + Desktop-Only Gear Icon */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              data-glass-host=""
              onClick={onOpenAccount}
              aria-label={
                user
                  ? `Account & menu: ${user.displayName}`
                  : 'Account, Settings & Menu'
              }
              className="flex h-9 items-center gap-2 rounded-full border border-ui-border-strong bg-ui-card px-2.5 pr-3 text-xs font-semibold text-ui-text transition hover:border-black active:scale-95 sm:px-3"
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
              <span className="max-w-[92px] truncate text-[11px] font-bold sm:max-w-[120px] sm:text-xs">
                {user ? user.displayName : 'Account'}
              </span>
            </button>

            <button
              type="button"
              data-glass-host=""
              onClick={onOpenSettings}
              aria-label="Open Settings"
              title="Settings"
              className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-black bg-[#FFDD3E] text-black shadow-[2px_2px_0px_#000] transition hover:bg-[#FDD34D] active:scale-95 sm:inline-flex"
            >
              <GlassLayer material="tinted" />
              <Settings className="h-4 w-4" />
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

        {/* Horizontally Sliding Pill Navbar + Customize Button */}
        <div className="flex items-center gap-2 pb-0.5">
          <GlassPillTabs
            scrollable
            ariaLabel="Filter cards by type"
            options={visibleTabs}
            value={filterType}
            onChange={onFilterTypeChange}
            size="sm"
            className="min-w-0 flex-1 sm:flex-initial"
          />

          <button
            type="button"
            onClick={onOpenCustomizeNav}
            aria-label="Customize navbar tabs"
            title="Edit, rename & reorder navbar tabs"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-ui-border-strong bg-ui-inset text-ui-muted transition hover:border-black hover:bg-[#FFDD3E] hover:text-black active:scale-95 sm:w-auto sm:gap-1.5 sm:px-3"
          >
            <Pencil className="h-3.5 w-3.5" />
            <span className="hidden text-[11px] font-bold sm:inline">
              Edit Tabs
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
