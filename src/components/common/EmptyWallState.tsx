import { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  Flame,
  Palette,
  Sparkles,
  UserCheck,
  Zap,
} from 'lucide-react';
import type { AuthUser, InterestCategory } from '../../types/card';

interface EmptyWallStateProps {
  user: AuthUser | null;
  onboardingDismissed: boolean;
  initialInterests: InterestCategory[];
  onApplyStarterPack: (interests: InterestCategory[]) => void;
  onStartBlankWall: () => void;
  onOpenCreate: () => void;
  onOpenAccount: () => void;
}

const INTERESTS: Array<{
  id: InterestCategory;
  label: string;
  desc: string;
  icon: typeof BookOpen;
}> = [
  {
    id: 'student',
    label: 'Study & AI Research',
    desc: 'Save ChatGPT & Gemini breakthroughs cleanly',
    icon: BookOpen,
  },
  {
    id: 'habits',
    label: 'Habits & Streaks',
    desc: 'One-tap daily routines & focus trackers',
    icon: Flame,
  },
  {
    id: 'productivity',
    label: 'Daily Checklists',
    desc: 'Task stacks, quick priorities & voice notes',
    icon: Zap,
  },
  {
    id: 'creative',
    label: 'Journal & Memories',
    desc: 'Private reflections & instant camera snaps',
    icon: Palette,
  },
];

export function EmptyWallState({
  user,
  onboardingDismissed,
  initialInterests,
  onApplyStarterPack,
  onStartBlankWall,
  onOpenCreate,
  onOpenAccount,
}: EmptyWallStateProps) {
  const [selected, setSelected] = useState<InterestCategory[]>(
    initialInterests.length > 0 ? initialInterests : ['student', 'habits']
  );

  const toggle = (id: InterestCategory) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Minimal serene blank-wall view once user explicitly chose "Start with Blank Wall"
  if (onboardingDismissed) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center px-6 py-20 text-center">
        <div className="h-14 w-14 overflow-hidden rounded-2xl border-2 border-black bg-[#FFDD3E] shadow-[4px_4px_0px_#000]">
          <img
            src="/brand-icon.png"
            alt="Your Space"
            className="h-full w-full object-cover"
          />
        </div>
        <h2 className="mt-5 text-lg font-black tracking-tight text-[#FAF7EB]">
          A clean canvas awaits.
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
          Use the capture dock below to pin a note, snap a photo, record a voice
          memo, or paste AI research.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onOpenCreate}
            className="btn-block-yellow h-10 rounded-xl px-5 text-xs"
          >
            Create First Card
          </button>
          <button
            type="button"
            onClick={() => onApplyStarterPack(selected)}
            className="h-10 rounded-xl border border-[#2D2D25] bg-[#141411] px-4 text-xs font-semibold text-zinc-300 hover:border-[#FFDD3E]/60 hover:text-[#FAF7EB]"
          >
            Load Starter Wall
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center px-5 py-8 sm:py-12">
      {/* Calm Brand Hero */}
      <div className="flex flex-col items-center text-center">
        <div className="h-16 w-16 overflow-hidden rounded-2xl border-2 border-black bg-[#FFDD3E] shadow-[4px_4px_0px_#000]">
          <img
            src="/brand-icon.png"
            alt="Your Space UR Logo"
            className="h-full w-full object-cover"
          />
        </div>

        <span className="mt-5 inline-flex items-center gap-1.5 rounded-full border border-[#2D2D25] bg-[#141411] px-3 py-1 text-[11px] font-semibold tracking-wide text-[#FDD34D]">
          <Sparkles className="h-3 w-3" />
          Private · Offline-First · Synced When You Sign In
        </span>

        <h2 className="mt-4 max-w-lg text-2xl font-black tracking-tight text-[#FAF7EB] sm:text-3xl">
          Your phone, finally organized around you.
        </h2>

        <p className="mt-2.5 max-w-md text-sm leading-relaxed text-zinc-400">
          Collect notes, ChatGPT &amp; Gemini research, habits, photos, and
          voice memos in one calm, personal space.
        </p>
      </div>

      {/* Refined Interest Picker */}
      <div className="mt-8 w-full rounded-3xl border border-[#282820] bg-[#131310]/95 p-5 shadow-[6px_6px_0px_#000] sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-bold uppercase tracking-wider text-zinc-300">
            Tailor your starting wall
          </p>
          <span className="font-mono text-[11px] text-zinc-500">
            {selected.length} selected
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {INTERESTS.map((item) => {
            const Icon = item.icon;
            const active = selected.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => toggle(item.id)}
                className={`group flex items-start gap-3 rounded-2xl border-2 p-4 text-left transition-all active:scale-[0.99] ${
                  active
                    ? 'border-black bg-[#FFDD3E] text-black shadow-[3px_3px_0px_#000]'
                    : 'border-[#26261E] bg-[#0E0E0B] text-[#FAF7EB] hover:border-[#3D3D31]'
                }`}
              >
                <div
                  className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                    active
                      ? 'bg-black text-[#FFDD3E]'
                      : 'bg-[#1A1A15] text-[#FFDD3E]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-extrabold tracking-tight">
                    {item.label}
                  </p>
                  <p
                    className={`mt-1 text-[11.5px] leading-snug ${
                      active ? 'text-black/75' : 'text-zinc-400'
                    }`}
                  >
                    {item.desc}
                  </p>
                </div>
                <span
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                    active
                      ? 'border-black bg-black text-[#FFDD3E]'
                      : 'border-[#333329] bg-transparent text-transparent'
                  }`}
                >
                  <Check className="h-3 w-3 stroke-[3]" />
                </span>
              </button>
            );
          })}
        </div>

        {/* Clear Hierarchy CTAs */}
        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={() => onApplyStarterPack(selected)}
            className="btn-block-yellow flex h-12 flex-1 items-center justify-center gap-2 rounded-xl px-5 text-sm"
          >
            <span>Build My Starter Wall</span>
            <ArrowRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onStartBlankWall}
            className="flex h-12 items-center justify-center rounded-xl border border-[#2D2D25] bg-[#0E0E0B] px-5 text-xs font-bold text-zinc-300 transition hover:border-[#FFDD3E]/60 hover:text-[#FAF7EB]"
          >
            Start with Blank Wall
          </button>
        </div>
      </div>

      {/* Calm Guest / Sync Nudge */}
      {!user && (
        <button
          type="button"
          onClick={onOpenAccount}
          className="mt-5 inline-flex items-center gap-2 rounded-full border border-[#26261E] bg-[#131310] px-4 py-2 text-xs text-zinc-400 transition hover:border-[#FFDD3E]/50 hover:text-[#FAF7EB]"
        >
          <UserCheck className="h-3.5 w-3.5 text-[#FFDD3E]" />
          <span>
            Using Guest Mode ·{' '}
            <strong className="font-semibold text-[#FFDD3E]">
              Sign in to sync across devices
            </strong>
          </span>
        </button>
      )}
    </div>
  );
}
