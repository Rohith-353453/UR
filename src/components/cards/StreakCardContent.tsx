import { CheckCircle2, Flame, XCircle } from 'lucide-react';
import type { StreakDayStatus, StreakPayload } from '../../types/card';
import {
  calculateCurrentStreak,
  getRecentDateKeys,
  getShortWeekdayLabel,
  toLocalDateKey,
} from '../../utils/dateUtils';

interface StreakCardContentProps {
  payload: StreakPayload;
  onUpdatePayload: (next: StreakPayload) => void;
}

export function StreakCardContent({
  payload,
  onUpdatePayload,
}: StreakCardContentProps) {
  const todayKey = toLocalDateKey();
  const recentKeys = getRecentDateKeys(7);
  const currentStreak = calculateCurrentStreak(payload.history);
  const todayStatus = payload.history[todayKey];

  const setDayStatus = (dateKey: string, nextStatus?: StreakDayStatus) => {
    const nextHistory = { ...payload.history };
    if (!nextStatus) {
      delete nextHistory[dateKey];
    } else {
      nextHistory[dateKey] = nextStatus;
    }
    onUpdatePayload({
      ...payload,
      history: nextHistory,
    });
  };

  const cycleDay = (dateKey: string) => {
    const current = payload.history[dateKey];
    if (!current) setDayStatus(dateKey, 'done');
    else if (current === 'done') setDayStatus(dateKey, 'missed');
    else setDayStatus(dateKey, undefined);
  };

  return (
    <div
      className="flex h-full flex-col justify-between gap-2.5"
      onPointerDown={(e) => e.stopPropagation()}
    >
      {/* Habit Summary */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-2 border-black bg-[#FFDD3E] text-base shadow-[2px_2px_0px_#000] sm:h-10 sm:w-10 sm:text-lg">
            {payload.emoji || '⚡'}
          </span>
          <div className="min-w-0">
            <p className="truncate text-xs font-black text-ui-text sm:text-sm">
              {payload.habitName}
            </p>
            <p className="truncate text-[10px] text-ui-muted sm:text-[11px]">
              Tap days or log today
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1 rounded-full border-2 border-black bg-[#FFDD3E] px-2 py-0.5 shadow-[2px_2px_0px_#000] sm:px-2.5 sm:py-1">
          <Flame className="h-3 w-3 fill-black text-black sm:h-3.5 sm:w-3.5" />
          <span className="font-mono text-[11px] font-black text-black sm:text-xs">
            {currentStreak}d
          </span>
        </div>
      </div>

      {/* 7-day matrix */}
      <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
        {recentKeys.map((key) => {
          const st = payload.history[key];
          const isToday = key === todayKey;
          return (
            <button
              key={key}
              type="button"
              onClick={() => cycleDay(key)}
              title={`${key}: ${st ?? 'unmarked'}`}
              className={`flex min-w-0 flex-col items-center justify-center rounded-lg border-2 py-1 transition-all active:scale-95 sm:rounded-xl sm:py-1.5 ${
                st === 'done'
                  ? 'border-black bg-[#FFDD3E] text-black shadow-[2px_2px_0px_#000]'
                  : st === 'missed'
                  ? 'border-black bg-[#FF7849] text-black'
                  : 'border-ui-border-strong bg-ui-inset text-ui-subtle'
              } ${isToday && !st ? 'border-[#D9B418] text-ui-text' : ''}`}
            >
              <span className="text-[9px] font-bold sm:text-[10px]">
                {getShortWeekdayLabel(key)}
              </span>
              <span className="mt-0.5 text-[10px] font-black sm:text-[11px]">
                {st === 'done' ? '✓' : st === 'missed' ? '×' : '·'}
              </span>
            </button>
          );
        })}
      </div>

      {/* Big Android-friendly tap controls */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        <button
          type="button"
          onClick={() =>
            setDayStatus(todayKey, todayStatus === 'done' ? undefined : 'done')
          }
          className={`flex h-9 flex-1 items-center justify-center gap-1 rounded-full border-2 border-black px-2 text-[11px] font-black uppercase tracking-wide transition-all active:translate-x-[1.5px] active:translate-y-[1.5px] active:shadow-none sm:h-10 sm:gap-1.5 sm:text-xs ${
            todayStatus === 'done'
              ? 'bg-[#FFDD3E] text-black shadow-[2px_2px_0px_#000]'
              : 'bg-ui-inset text-ui-text shadow-[2px_2px_0px_#000] hover:bg-ui-elevated'
          }`}
        >
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
          <span className="truncate">
            {todayStatus === 'done' ? 'Done Today' : 'Mark Done'}
          </span>
        </button>

        <button
          type="button"
          onClick={() =>
            setDayStatus(
              todayKey,
              todayStatus === 'missed' ? undefined : 'missed'
            )
          }
          aria-label="Mark today missed"
          className={`flex h-9 shrink-0 items-center justify-center gap-1 rounded-full border-2 border-black px-2.5 text-[11px] font-bold transition-all active:scale-95 sm:h-10 sm:px-3.5 sm:text-xs ${
            todayStatus === 'missed'
              ? 'bg-[#FF7849] text-black'
              : 'bg-ui-inset text-ui-muted hover:bg-[#FF7849]/20 hover:text-ui-text'
          }`}
        >
          <XCircle className="h-3.5 w-3.5 shrink-0" />
          <span>Miss</span>
        </button>
      </div>
    </div>
  );
}
