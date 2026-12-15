import { useEffect, useMemo, useState } from 'react';
import { ImagePlus, Maximize2, Minimize2, ZoomIn, ZoomOut } from 'lucide-react';
import type { AnyWallCard, AuthUser, InterestCategory } from '../types/card';
import { computeAutoArrangePositions } from '../utils/cardDefaults';
import { WallCardFrame, type WallThemeMode } from './WallCardFrame';
import { EmptyWallState } from './common/EmptyWallState';

interface WallCanvasProps {
  cards: AnyWallCard[];
  totalCardsCount: number;
  isLoading: boolean;
  snapToGrid: boolean;
  zoom: number;
  onZoomChange: (zoom: number) => void;
  wallTheme: WallThemeMode;
  user: AuthUser | null;
  onboardingDismissed: boolean;
  selectedInterests: InterestCategory[];
  scrollContainerRef: React.RefObject<HTMLDivElement | null>;
  onMoveCard: (id: string, x: number, y: number) => void;
  onApplyCardPositions: (
    positions: Array<{ id: string; x: number; y: number; width?: number }>
  ) => void;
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
  onApplyStarterPack: (interests: InterestCategory[]) => Promise<void> | void;
  onStartBlankWall: () => void;
  onOpenCreate: () => void;
  onOpenAccount: () => void;
  onDropFiles: (files: FileList) => void;
}

export function WallCanvas({
  cards,
  totalCardsCount,
  isLoading,
  snapToGrid,
  zoom,
  onZoomChange,
  wallTheme,
  user,
  onboardingDismissed,
  selectedInterests,
  scrollContainerRef,
  onMoveCard,
  onApplyCardPositions,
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
  onDropFiles,
}: WallCanvasProps) {
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [viewportSize, setViewportSize] = useState<{
    width: number;
    height: number;
  }>(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 390,
    height: typeof window !== 'undefined' ? window.innerHeight - 160 : 620,
  }));

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;

    const update = () => {
      if (el.clientWidth > 0 && el.clientHeight > 0) {
        setViewportSize({ width: el.clientWidth, height: el.clientHeight });
      }
    };
    update();

    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', update);
      return () => window.removeEventListener('resize', update);
    }

    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [scrollContainerRef, totalCardsCount, isLoading]);

  const isMobile = viewportSize.width < 640;
  const isOverviewMode = zoom < 0.78;

  const { displayCards, needsMobileReflow } = useMemo(() => {
    if (!isMobile || isOverviewMode) {
      return { displayCards: cards, needsMobileReflow: false };
    }

    const mobileMaxW = Math.min(324, Math.max(252, viewportSize.width - 36));
    const hasOverflow = cards.some((c) => {
      const clampedW = Math.min(c.width, mobileMaxW);
      return c.width > mobileMaxW + 8 || c.x + clampedW > viewportSize.width - 8;
    });

    if (!hasOverflow) {
      return { displayCards: cards, needsMobileReflow: false };
    }

    const arranged = computeAutoArrangePositions(cards, viewportSize.width);
    const posMap = new Map(arranged.map((p) => [p.id, p]));
    const mapped = cards.map((c) => {
      const p = posMap.get(c.id);
      if (!p) return c;
      return {
        ...c,
        x: p.x,
        y: p.y,
        width: p.width ?? mobileMaxW,
      };
    });

    return { displayCards: mapped, needsMobileReflow: true };
  }, [cards, isMobile, isOverviewMode, viewportSize.width]);

  const fitAllZoom = useMemo(() => {
    if (cards.length === 0) return 1;
    let maxRight = 320;
    let maxBottom = 320;
    for (const c of cards) {
      maxRight = Math.max(maxRight, c.x + c.width + 20);
      maxBottom = Math.max(maxBottom, c.y + c.height + 24);
    }
    const zx = (viewportSize.width - 16) / maxRight;
    const zy = (viewportSize.height - 96) / maxBottom;
    return Math.max(0.3, Math.min(0.85, Number(Math.min(zx, zy).toFixed(2))));
  }, [cards, viewportSize.height, viewportSize.width]);

  const boardClass =
    wallTheme === 'solar'
      ? 'corkboard-solar'
      : wallTheme === 'light'
      ? 'corkboard-light'
      : 'corkboard-dark';

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    if (e.dataTransfer?.types?.includes('Files')) {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
      if (!isDraggingFile) setIsDraggingFile(true);
    }
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    if (e.currentTarget.contains(e.relatedTarget as Node)) return;
    setIsDraggingFile(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingFile(false);
    if (e.dataTransfer?.files && e.dataTransfer.files.length > 0) {
      onDropFiles(e.dataTransfer.files);
    }
  };

  const boardDimensions = useMemo(() => {
    const activeSet = isOverviewMode ? cards : displayCards;
    let maxRight = isMobile && !isOverviewMode ? viewportSize.width : isOverviewMode ? 320 : 1080;
    let maxBottom = isOverviewMode ? 360 : 960;
    for (const c of activeSet) {
      maxRight = Math.max(
        maxRight,
        c.x + c.width + (isMobile || isOverviewMode ? 20 : 180)
      );
      maxBottom = Math.max(
        maxBottom,
        c.y + c.height + (isOverviewMode ? 48 : 220)
      );
    }
    return { width: maxRight, height: maxBottom };
  }, [cards, displayCards, isMobile, isOverviewMode, viewportSize.width]);

  const handleCardMove = (id: string, x: number, y: number) => {
    if (needsMobileReflow) {
      onApplyCardPositions(
        displayCards.map((c) =>
          c.id === id
            ? { id: c.id, x, y, width: c.width }
            : { id: c.id, x: c.x, y: c.y, width: c.width }
        )
      );
      return;
    }
    onMoveCard(id, x, y);
  };

  if (isLoading) {
    return (
      <div className={`${boardClass} flex flex-1 items-center justify-center`}>
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-ui-border-strong bg-ui-card px-6 py-5 shadow-[4px_4px_0px_#000]">
          <div className="h-7 w-7 animate-spin rounded-full border-2 border-[#FFDD3E]/40 border-t-[#D9B418]" />
          <p className="font-mono text-xs font-semibold text-ui-text">
            Loading Your Space...
          </p>
        </div>
      </div>
    );
  }

  if (totalCardsCount === 0) {
    return (
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`${boardClass} relative flex-1 overflow-y-auto pb-32 pt-2`}
      >
        <EmptyWallState
          user={user}
          onboardingDismissed={onboardingDismissed}
          initialInterests={selectedInterests}
          onApplyStarterPack={onApplyStarterPack}
          onStartBlankWall={onStartBlankWall}
          onOpenCreate={onOpenCreate}
          onOpenAccount={onOpenAccount}
        />
        {isDraggingFile && (
          <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
            <div className="flex flex-col items-center gap-2 rounded-2xl border-2 border-black bg-[#FFDD3E] px-8 py-6 text-black shadow-[6px_6px_0px_#000]">
              <ImagePlus className="h-8 w-8" />
              <p className="text-sm font-black uppercase">
                Drop media to pin on your wall
              </p>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (cards.length === 0) {
    return (
      <div className={`${boardClass} flex flex-1 items-center justify-center px-4 pb-28`}>
        <div className="rounded-2xl border border-ui-border-strong bg-ui-card px-6 py-5 text-center shadow-[4px_4px_0px_#000]">
          <p className="text-sm font-bold text-ui-text">No matching cards</p>
          <p className="mt-1 text-xs text-ui-muted">
            Try clearing your search or switching filter tabs.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={scrollContainerRef}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`${boardClass} relative flex-1 overflow-auto pb-32`}
      style={{ WebkitOverflowScrolling: 'touch' }}
    >
      {isDraggingFile && (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
          <div className="flex flex-col items-center gap-2 rounded-2xl border-2 border-black bg-[#FFDD3E] px-8 py-6 text-black shadow-[6px_6px_0px_#000]">
            <ImagePlus className="h-8 w-8" />
            <p className="text-sm font-black uppercase">
              Drop photos, audio, or notes to pin
            </p>
          </div>
        </div>
      )}
      <div
        style={{
          width: Math.ceil(boardDimensions.width * zoom),
          height: Math.ceil(boardDimensions.height * zoom),
        }}
        className="relative"
      >
        <div
          className="relative origin-top-left transition-transform duration-150"
          style={{
            width: boardDimensions.width,
            height: boardDimensions.height,
            transform: `scale(${zoom})`,
          }}
        >
          {displayCards.map((card) => (
            <WallCardFrame
              key={card.id}
              card={card}
              snapToGrid={snapToGrid}
              wallTheme={wallTheme}
              isOverviewMode={isOverviewMode}
              onMove={handleCardMove}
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

      {/* Floating Wall Zoom & Fit-All Overview Pill */}
      <div
        className={`fixed bottom-24 right-3 z-30 flex items-center gap-0.5 rounded-full border-2 p-1 shadow-[3px_3px_0px_#000] sm:bottom-5 sm:right-5 ${
          wallTheme === 'light'
            ? 'border-black bg-white text-black'
            : 'border-[#2E2E24] bg-[#141411] text-[#FAF7EB]'
        }`}
      >
        <button
          type="button"
          onClick={() =>
            onZoomChange(Math.max(0.3, +(zoom - 0.15).toFixed(2)))
          }
          aria-label="Zoom out wall"
          title="Zoom out to see more"
          className="flex h-7 w-7 items-center justify-center rounded-full transition hover:bg-[#FFDD3E] hover:text-black active:scale-95"
        >
          <ZoomOut className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={() => onZoomChange(zoom < 0.85 ? 1 : fitAllZoom)}
          title={zoom < 0.85 ? 'Reset to 100%' : 'Fit all cards in view'}
          className={`flex h-7 items-center gap-1 rounded-full px-2.5 font-mono text-[10px] font-black transition ${
            zoom < 0.85
              ? 'bg-[#FFDD3E] text-black'
              : 'hover:bg-[#FFDD3E]/20'
          }`}
        >
          {zoom < 0.85 ? (
            <>
              <Maximize2 className="h-3 w-3" />
              <span>100%</span>
            </>
          ) : (
            <>
              <Minimize2 className="h-3 w-3" />
              <span>Fit All</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() =>
            onZoomChange(Math.min(1.25, +(zoom + 0.15).toFixed(2)))
          }
          aria-label="Zoom in wall"
          title="Zoom in"
          className="flex h-7 w-7 items-center justify-center rounded-full transition hover:bg-[#FFDD3E] hover:text-black active:scale-95"
        >
          <ZoomIn className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
