import { Search, SlidersHorizontal, User, X } from 'lucide-react';
import type { AuthUser, CardType, SyncState } from '../types/card';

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
    ? 'bg-zinc-500'
    : syncState.status === 'syncing'
    ? 'bg-[#FFDD3E] animate-pulse'
    : syncState.status === 'offline' || syncState.status === 'error'
    ? 'bg-[#FF7849]'
    : 'bg-emerald-400';

  return (
    <header className="pt-safe z-30 shrink-0 border-b border-[#24241D] bg-[#0B0B09]/95 px-3.5 pb-2.5 backdrop-blur-xl sm:px-5">
      <div className="mx-auto flex max-w-7xl flex-col gap-2.5">
        {/* Row 1: Left Brand | Center Search (desktop) | Right 2 Elements ONLY */}
        <div className="flex items-center justify-between gap-3">
          {/* Left: UR Logo + small "Your Space" wordmark */}
          <div className="flex shrink-0 items-center gap-2.5">
            <div className="h-9 w-9 overflow-hidden rounded-xl border-2 border-black bg-[#FFDD3E] shadow-[2px_2px_0px_#FFDD3E]">
              <img
                src="/brand-icon.png"
                alt="Your Space UR Logo"
                className="h-full w-full object-cover"
              />
            </div>
            <span className="text-sm font-black tracking-tight text-[#FAF7EB]">
              Your Space
            </span>
          </div>

          {/* Center Search (inline on md+ desktop, drops cleanly below on mobile) */}
          <div className="relative hidden max-w-md flex-1 md:block">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search notes, research, habits..."
              className="h-9 w-full rounded-xl border border-[#2B2B22] bg-[#141411] pl-9 pr-8 text-xs text-[#FAF7EB] placeholder-zinc-500 outline-none transition focus:border-[#FFDD3E]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-[#FFDD3E]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Right Side: Strictly 2 elements (Account Button + Primary Settings Button) */}
          <div className="flex shrink-0 items-center gap-2">
            {/* Element 1: Account Avatar / Profile Button */}
            <button
              type="button"
              onClick={onOpenAccount}
              aria-label={user ? `Account: ${user.displayName}` : 'Sign in or Account'}
              className="flex h-9 items-center gap-2 rounded-xl border border-[#2B2B22] bg-[#141411] px-2.5 text-xs font-semibold text-[#FAF7EB] transition hover:border-[#FFDD3E]/60 active:scale-95"
            >
              <span className="relative flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#23231C] text-[10px] font-black text-[#FFDD3E]">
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
                  <User className="h-3.5 w-3.5 text-zinc-300" />
                )}
                <span
                  className={`absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full border border-[#141411] ${syncDotClass}`}
                />
              </span>
              <span className="hidden max-w-[110px] truncate sm:inline">
                {user ? user.displayName : 'Guest'}
              </span>
            </button>

            {/* Element 2: Primary Action / Settings Button */}
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Open Settings"
              className="flex h-9 items-center gap-1.5 rounded-xl border-2 border-black bg-[#FFDD3E] px-3 text-xs font-black text-black shadow-[2px_2px_0px_#000] transition hover:bg-[#FDD34D] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Settings</span>
            </button>
          </div>
        </div>

        {/* Mobile Search Input */}
        <div className="relative md:hidden">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search your wall..."
            className="h-9 w-full rounded-xl border border-[#2B2B22] bg-[#141411] pl-9 pr-8 text-xs text-[#FAF7EB] placeholder-zinc-500 outline-none focus:border-[#FFDD3E]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-[#FFDD3E]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Clean Filter Bar */}
        <div className="thin-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {FILTER_OPTIONS.map((opt) => {
            const active = filterType === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onFilterTypeChange(opt.value)}
                className={`shrink-0 rounded-lg px-3 py-1 text-[11px] font-bold transition ${
                  active
                    ? 'bg-[#FFDD3E] text-black'
                    : 'bg-[#161612] text-zinc-400 hover:bg-[#1E1E19] hover:text-[#FAF7EB]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
}
