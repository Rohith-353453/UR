import { useState } from 'react';
import { ArrowRight, BookOpen, Check, Flame, Palette, Sparkles, UserCheck, Zap } from 'lucide-react';
import type { AuthUser, InterestCategory } from '../../types/card';
import { GlassActionButton } from '../liquid-glass';

interface EmptyWallStateProps {
  user: AuthUser | null;
  onboardingDismissed: boolean;
  initialInterests: InterestCategory[];
  onApplyStarterPack: (interests: InterestCategory[]) => Promise<void> | void;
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
        <h2 className="mt-5 text-lg font-black tracking-tight text-ui-text">
          A clean canvas awaits.
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed text-ui-muted">
          Use the capture dock below to pin a note, snap a photo, record a voice
          memo, or paste AI research.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onOpenCreate}
            className="btn-block-yellow h-10 rounded-full px-5 text-xs"
          >
            Create First Card
          </button>
          <button
            type="button"
            onClick={() => onApplyStarterPack(selected)}
            className="h-10 rounded-full border border-ui-border-strong bg-ui-card px-4 text-xs font-semibold text-ui-text hover:border-black"
          >
            Load Starter Wall
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center px-5 py-8 sm:py-12">
      <div className="flex flex-col items-center text-center">
        <div className="h-16 w-16 overflow-hidden rounded-2xl border-2 border-black bg-[#FFDD3E] shadow-[4px_4px_0px_#000]">
          <img
            src="/brand-icon.png"
            alt="Your Space UR Logo"
            className="h-full w-full object-cover"
          />
        </div>

        <span className="mt-5 inline-flex items-center gap-1.5 rounded-full border border-ui-border-strong bg-ui-card px-3 py-1 text-[11px] font-semibold tracking-wide text-ui-text shadow-sm">
          <Sparkles className="h-3 w-3 text-[#D9B418]" />
          Private · Offline-First · Synced When You Sign In
        </span>

        <h2 className="mt-4 max-w-lg text-2xl font-black tracking-tight text-ui-text sm:text-3xl">
          Your phone, finally organized around you.
        </h2>

        <p className="mt-2.5 max-w-md text-sm leading-relaxed text-ui-muted">
          Collect notes, ChatGPT &amp; Gemini research, habits, photos, and
          voice memos in one calm, personal space.
        </p>
      </div>

      {/* Refined Interest Picker */}
      <div className="mt-8 w-full rounded-3xl border border-ui-border-strong bg-ui-card p-5 shadow-[6px_6px_0px_#000] sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-bold uppercase tracking-wider text-ui-muted">
            Tailor your starting wall
          </p>
          <span className="font-mono text-[11px] text-ui-subtle">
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
                    : 'border-ui-border bg-ui-inset text-ui-text hover:border-ui-border-strong'
                }`}
              >
                <div
                  className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                    active
                      ? 'bg-black text-[#FFDD3E]'
                      : 'bg-ui-card text-[#D9B418]'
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
                      active ? 'text-black/75' : 'text-ui-muted'
                    }`}
                  >
                    {item.desc}
                  </p>
                </div>
                <span
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                    active
                      ? 'border-black bg-black text-[#FFDD3E]'
                      : 'border-ui-border-strong bg-transparent text-transparent'
                  }`}
                >
                  <Check className="h-3 w-3 stroke-[3]" />
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
          <GlassActionButton
            material="tinted"
            size="lg"
            pendingLabel="Building"
            successLabel="Wall Ready"
            onAction={() => onApplyStarterPack(selected)}
            icon={<ArrowRight className="h-4 w-4" />}
            className="flex-1 justify-center border-2 border-black bg-[#FFDD3E] font-black text-black"
          >
            Build My Starter Wall
          </GlassActionButton>
          <button
            type="button"
            onClick={onStartBlankWall}
            className="flex h-12 items-center justify-center rounded-full border border-ui-border-strong bg-ui-inset px-6 text-xs font-bold text-ui-text transition hover:border-black"
          >
            Start with Blank Wall
          </button>
        </div>
      </div>

      {!user && (
        <button
          type="button"
          onClick={onOpenAccount}
          className="mt-5 inline-flex items-center gap-2 rounded-full border border-ui-border-strong bg-ui-card px-4 py-2 text-xs text-ui-muted transition hover:border-black hover:text-ui-text"
        >
          <UserCheck className="h-3.5 w-3.5 text-[#D9B418]" />
          <span>
            Using Guest Mode ·{' '}
            <strong className="font-semibold text-ui-text underline decoration-[#FFDD3E] decoration-2 underline-offset-2">
              Sign in to sync across devices
            </strong>
          </span>
        </button>
      )}
    </div>
  );
}
