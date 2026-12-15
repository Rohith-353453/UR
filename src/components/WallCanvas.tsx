import { useMemo } from 'react';
import type { AnyWallCard, AuthUser, InterestCategory } from '../types/card';
import { WallCardFrame, type WallThemeMode } from './WallCardFrame';
import { EmptyWallState } from './common/EmptyWallState';

interface WallCanvasProps {
  cards: AnyWallCard[];
  totalCardsCount: number;
  isLoading: boolean;
  snapToGrid: boolean;
  zoom: number;
  wallTheme: WallThemeMode;
  user: AuthUser | null;
  onboardingDismissed: boolean;
  selectedInterests: InterestCategory[];
  scrollContainerRef: React.RefObject<HTMLDivElement | null>;
  onMoveCard: (id: string, x: number, y: number) => void;
  onResizeCard: (id: string, width: number, height: number) => void;
  onFocusCard: (id: string) => void;
  onTogglePin: (id: string) => void;
  onTogglePositionLock: (id: string) => void;
  onToggleEncrypt: (id: string) => void;
  onDeleteCard: (id: string) => void;
  onUpdatePayload: (id: string, payload: AnyWallCard['payload']) => void;
  onOpenDetail: (card: AnyWallCard) => void;
  onRequestUnlock: () => void;
  loadMedia: (mediaId: string) => Promise<Blob | null>;
  onApplyStarterPack: (interests: InterestCategory[]) => void;
  onStartBlankWall: () => void;
  onOpenCreate: () => void;
  onOpenAccount: () => void;
}

export function WallCanvas({
  cards,
  totalCardsCount,
  isLoading,
  snapToGrid,
  zoom,
  wallTheme,
  user,
  onboardingDismissed,
  selectedInterests,
  scrollContainerRef,
  onMoveCard,
  onResizeCard,
  onFocusCard,
  onTogglePin,
  onTogglePositionLock,
  onToggleEncrypt,
  onDeleteCard,
  onUpdatePayload,
  onOpenDetail,
  onRequestUnlock,
  loadMedia,
  onApplyStarterPack,
  onStartBlankWall,
  onOpenCreate,
  onOpenAccount,
}: WallCanvasProps) {
  const boardClass =
    wallTheme === 'solar' ? 'corkboard-solar' : 'corkboard-dark';

  const boardDimensions = useMemo(() => {
    let maxRight = 1200;
    let maxBottom = 1500;
    for (const c of cards) {
      maxRight = Math.max(maxRight, c.x + c.width + 180);
      maxBottom = Math.max(maxBottom, c.y + c.height + 260);
    }
    return { width: maxRight, height: maxBottom };
  }, [cards]);

  if (isLoading) {
    return (
      <div className={`${boardClass} flex flex-1 items-center justify-center`}>
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-[#2A2A22] bg-[#141411] px-6 py-5 shadow-[4px_4px_0px_#000]">
          <div className="h-7 w-7 animate-spin rounded-full border-2 border-[#FFDD3E]/30 border-t-[#FFDD3E]" />
          <p className="font-mono text-xs font-semibold text-[#FFDD3E]">
            Loading Your Space...
          </p>
        </div>
      </div>
    );
  }

  if (totalCardsCount === 0) {
    return (
      <div className={`${boardClass} flex-1 overflow-y-auto pb-32 pt-2`}>
        <EmptyWallState
          user={user}
          onboardingDismissed={onboardingDismissed}
          initialInterests={selectedInterests}
          onApplyStarterPack={onApplyStarterPack}
          onStartBlankWall={onStartBlankWall}
          onOpenCreate={onOpenCreate}
          onOpenAccount={onOpenAccount}
        />
      </div>
    );
  }

  if (cards.length === 0) {
    return (
      <div className={`${boardClass} flex flex-1 items-center justify-center px-4 pb-28`}>
        <div className="rounded-2xl border border-[#2A2A22] bg-[#141411] px-6 py-5 text-center shadow-[4px_4px_0px_#000]">
          <p className="text-sm font-bold text-[#FAF7EB]">No matching cards</p>
          <p className="mt-1 text-xs text-zinc-400">
            Try clearing your search or switching filter tabs.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={scrollContainerRef}
      className={`${boardClass} relative flex-1 overflow-auto pb-32`}
      style={{ WebkitOverflowScrolling: 'touch' }}
    >
      <div
        className="relative origin-top-left transition-transform duration-150"
        style={{
          width: boardDimensions.width,
          height: boardDimensions.height,
          transform: `scale(${zoom})`,
        }}
      >
        {cards.map((card) => (
          <WallCardFrame
            key={card.id}
            card={card}
            snapToGrid={snapToGrid}
            wallTheme={wallTheme}
            onMove={onMoveCard}
            onResize={onResizeCard}
            onFocus={onFocusCard}
            onTogglePin={onTogglePin}
            onTogglePositionLock={onTogglePositionLock}
            onToggleEncrypt={onToggleEncrypt}
            onDelete={onDeleteCard}
            onUpdatePayload={onUpdatePayload}
            onOpenDetail={onOpenDetail}
            onRequestUnlock={onRequestUnlock}
            loadMedia={loadMedia}
          />
        ))}
      </div>
    </div>
  );
}
