import { ArrowLeft, Pin, Smartphone } from 'lucide-react';
import type { AnyWallCard } from '../types/card';
import type { WallThemeMode } from './WallCardFrame';
import { ChecklistCardContent } from './cards/ChecklistCardContent';
import { LockedCardContent } from './cards/LockedCardContent';
import { NoteCardContent } from './cards/NoteCardContent';
import { PhotoCardContent } from './cards/PhotoCardContent';
import { ResearchCardContent } from './cards/ResearchCardContent';
import { StreakCardContent } from './cards/StreakCardContent';
import { VoiceCardContent } from './cards/VoiceCardContent';

interface HomeWidgetsPreviewProps {
  cards: AnyWallCard[];
  wallTheme: WallThemeMode;
  onTogglePin: (id: string) => void;
  onUpdatePayload: (id: string, payload: AnyWallCard['payload']) => void;
  onOpenDetail: (card: AnyWallCard) => void;
  onRequestUnlock: () => void;
  loadMedia: (mediaId: string) => Promise<Blob | null>;
  onSwitchToWall: () => void;
}

export function HomeWidgetsPreview({
  cards,
  wallTheme,
  onTogglePin,
  onUpdatePayload,
  onOpenDetail,
  onRequestUnlock,
  loadMedia,
  onSwitchToWall,
}: HomeWidgetsPreviewProps) {
  const pinnedCards = cards.filter((c) => c.isPinned);

  const today = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });

  const boardClass =
    wallTheme === 'solar'
      ? 'corkboard-solar'
      : wallTheme === 'light'
      ? 'corkboard-light'
      : 'corkboard-dark';

  return (
    <div className={`${boardClass} flex-1 overflow-y-auto px-4 pb-32 pt-4`}>
      <div className="mx-auto max-w-3xl space-y-5">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onSwitchToWall}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-ui-border-strong bg-ui-card px-4 text-xs font-bold text-ui-text shadow-[2px_2px_0px_#000] hover:border-black"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Wall
          </button>
          <span className="rounded-full border border-black bg-[#FFDD3E] px-3 py-1 text-[10px] font-black uppercase tracking-wider text-black">
            Widget Preview
          </span>
        </div>

        <div className="rounded-2xl border border-ui-border-strong bg-ui-card p-5 shadow-[5px_5px_0px_#000]">
          <div className="flex items-center gap-3.5">
            <button
              type="button"
              onClick={onSwitchToWall}
              aria-label="Return to Home Wall"
              title="Back to Home Wall"
              className="h-11 w-11 shrink-0 overflow-hidden rounded-xl border-2 border-black bg-[#FFDD3E] transition hover:scale-105 active:scale-95"
            >
              <img
                src="/brand-icon.png"
                alt="Your Space"
                className="h-full w-full object-cover"
              />
            </button>
            <div>
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-[#D9B418]">
                <Smartphone className="h-3.5 w-3.5" />
                <span>Android / OriginOS Glance Preview</span>
              </div>
              <h2 className="mt-0.5 text-lg font-black text-ui-text">
                {today}
              </h2>
            </div>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-ui-muted">
            Pinned cards from your Wall appear below in widget format. Install
            Your Space to your Home Screen via Settings for instant one-tap
            access.
          </p>
        </div>

        {pinnedCards.length === 0 ? (
          <div className="rounded-2xl border border-ui-border-strong bg-ui-card p-8 text-center shadow-[4px_4px_0px_#000]">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-black bg-[#FFDD3E] text-black">
              <Pin className="h-5 w-5" />
            </div>
            <h3 className="mt-3 text-sm font-black text-ui-text">
              No pinned widgets yet
            </h3>
            <p className="mx-auto mt-1 max-w-xs text-xs text-ui-muted">
              Tap the Pin icon on any card on your Wall to feature it here.
            </p>
            <button
              type="button"
              onClick={onSwitchToWall}
              className="btn-block-yellow mt-4 h-10 rounded-xl px-5 text-xs"
            >
              Return to Wall
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {pinnedCards.map((card) => (
              <div
                key={card.id}
                className="flex h-[256px] flex-col overflow-hidden rounded-2xl border-2 border-black bg-ui-card shadow-[4px_4px_0px_#000]"
              >
                <div className="flex items-center justify-between gap-2 border-b-2 border-black bg-[#FFDD3E] px-3.5 py-2">
                  <h3 className="truncate text-xs font-black text-black">
                    {card.title}
                  </h3>
                  <button
                    type="button"
                    onClick={() => onTogglePin(card.id)}
                    className="flex h-6 items-center gap-1 rounded-full bg-black px-2.5 text-[10px] font-bold text-[#FFDD3E]"
                  >
                    <Pin className="h-3 w-3 fill-current" />
                    Pinned
                  </button>
                </div>

                <div className="flex-1 overflow-hidden p-3.5">
                  {card.isLockedView ? (
                    <LockedCardContent
                      type={card.type}
                      onRequestUnlock={onRequestUnlock}
                    />
                  ) : card.type === 'note' ? (
                    <NoteCardContent
                      payload={card.payload}
                      loadMedia={loadMedia}
                      onOpenDetail={() => onOpenDetail(card)}
                    />
                  ) : card.type === 'checklist' ? (
                    <ChecklistCardContent
                      payload={card.payload}
                      onUpdatePayload={(next) => onUpdatePayload(card.id, next)}
                    />
                  ) : card.type === 'streak' ? (
                    <StreakCardContent
                      payload={card.payload}
                      onUpdatePayload={(next) => onUpdatePayload(card.id, next)}
                    />
                  ) : card.type === 'photo' ? (
                    <PhotoCardContent
                      payload={card.payload}
                      loadMedia={loadMedia}
                      onOpenDetail={() => onOpenDetail(card)}
                    />
                  ) : card.type === 'voice' ? (
                    <VoiceCardContent
                      payload={card.payload}
                      loadMedia={loadMedia}
                      onOpenDetail={() => onOpenDetail(card)}
                    />
                  ) : (
                    <ResearchCardContent
                      payload={card.payload}
                      loadMedia={loadMedia}
                      onOpenDetail={() => onOpenDetail(card)}
                    />
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
