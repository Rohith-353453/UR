import { Lock, ShieldCheck } from 'lucide-react';
import type { CardType } from '../../types/card';

interface LockedCardContentProps {
  type: CardType;
  onRequestUnlock: () => void;
}

const TYPE_LABELS: Record<CardType, string> = {
  note: 'Private Note',
  checklist: 'Private Checklist',
  streak: 'Private Habit',
  photo: 'Private Photo',
  voice: 'Private Voice Memo',
  research: 'Private Research',
};

export function LockedCardContent({
  type,
  onRequestUnlock,
}: LockedCardContentProps) {
  return (
    <div
      className="flex h-full flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-ui-border-strong bg-ui-inset p-4 text-center"
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="flex h-11 w-11 items-center justify-center rounded-xl border-2 border-black bg-[#FFDD3E] text-black shadow-[2px_2px_0px_#000]">
        <Lock className="h-5 w-5" />
      </div>
      <div>
        <p className="text-xs font-black uppercase tracking-wide text-ui-text">
          {TYPE_LABELS[type]}
        </p>
        <p className="mt-0.5 flex items-center justify-center gap-1 text-[11px] text-ui-muted">
          <ShieldCheck className="h-3 w-3 text-[#D9B418]" />
          AES-256 encrypted locally
        </p>
      </div>
      <button
        type="button"
        onClick={onRequestUnlock}
        className="btn-block-yellow h-9 rounded-xl px-4 text-xs"
      >
        Unlock Vault
      </button>
    </div>
  );
}
