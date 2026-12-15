import { useEffect, useRef, useState } from 'react';
import { motion, useDragControls, useMotionValue } from 'framer-motion';
import {
  BookOpen,
  Camera,
  CheckSquare,
  Flame,
  GripHorizontal,
  Lock,
  Mic,
  Pin,
  Shield,
  ShieldCheck,
  StickyNote,
  Trash2,
  Unlock,
} from 'lucide-react';
import type { AnyWallCard, CardColor, CardType } from '../types/card';
import { CARD_DIMENSIONS } from '../utils/cardDefaults';
import { formatRelativeTime } from '../utils/dateUtils';
import { computeAdaptiveImageCardHeight } from '../utils/mediaUtils';
import { ChecklistCardContent } from './cards/ChecklistCardContent';
import { LockedCardContent } from './cards/LockedCardContent';
import { NoteCardContent } from './cards/NoteCardContent';
import { PhotoCardContent } from './cards/PhotoCardContent';
import { ResearchCardContent } from './cards/ResearchCardContent';
import { StreakCardContent } from './cards/StreakCardContent';
import { VoiceCardContent } from './cards/VoiceCardContent';

export type WallThemeMode = 'dark' | 'light' | 'solar';

interface WallCardFrameProps {
  card: AnyWallCard;
  snapToGrid: boolean;
  wallTheme: WallThemeMode;
  isOverviewMode?: boolean;
  onMove: (id: string, x: number, y: number) => void;
  onResize: (id: string, width: number, height: number) => void;
  onFocus: (id: string) => void;
  onTogglePin: (id: string) => void;
  onTogglePositionLock: (id: string) => void;
  onToggleEncrypt: (id: string) => void;
  onDelete: (id: string) => void;
  onUpdatePayload: (id: string, payload: AnyWallCard['payload']) => void;
  onOpenDetail: (card: AnyWallCard) => void;
  onRequestUnlock: () => void;
  loadMedia: (mediaId: string) => Promise<Blob | null>;
}

const TYPE_ACCENT_DOT: Record<CardColor, string> = {
  amber: 'bg-[#FFDD3E]',
  indigo: 'bg-[#FDD34D]',
  violet: 'bg-[#FFDD3E]',
  emerald: 'bg-[#4ADE80]',
  sky: 'bg-[#FAF7EB]',
  rose: 'bg-[#FF7849]',
  slate: 'bg-zinc-400',
};

function CardTypeIcon({ type, darkText }: { type: CardType; darkText: boolean }) {
  const cls = `h-3.5 w-3.5 shrink-0 ${
    darkText ? 'text-black' : 'text-[#FFDD3E]'
  }`;
  switch (type) {
    case 'note':
      return <StickyNote className={cls} />;
    case 'checklist':
      return <CheckSquare className={cls} />;
    case 'streak':
      return <Flame className={cls} />;
    case 'photo':
      return <Camera className={cls} />;
    case 'voice':
      return <Mic className={cls} />;
    case 'research':
      return <BookOpen className={cls} />;
  }
}

export function WallCardFrame({
  card,
  snapToGrid,
  wallTheme,
  isOverviewMode = false,
  onMove,
  onResize,
  onFocus,
  onTogglePin,
  onTogglePositionLock,
  onToggleEncrypt,
  onDelete,
  onUpdatePayload,
  onOpenDetail,
  onRequestUnlock,
  loadMedia,
}: WallCardFrameProps) {
  const dragControls = useDragControls();
  const mx = useMotionValue(card.x);
  const my = useMotionValue(card.y);
  const isDraggingRef = useRef(false);

  const [size, setSize] = useState({ width: card.width, height: card.height });
  const [isResizing, setIsResizing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const autoSizedRef = useRef(false);

  const handleImageLoaded = (naturalWidth: number, naturalHeight: number) => {
    if (autoSizedRef.current || isResizing || naturalWidth <= 0 || naturalHeight <= 0) {
      return;
    }
    autoSizedRef.current = true;
    const defaultH = CARD_DIMENSIONS[card.type].height;
    if (card.height !== defaultH) return;

    let extraChrome = 96;
    if (card.type === 'photo') {
      extraChrome = card.payload.caption ? 104 : 82;
    } else if (card.type === 'note') {
      extraChrome = card.payload.content ? 175 : 120;
    } else if (card.type === 'research') {
      extraChrome = 230;
    }

    const idealHeight = computeAdaptiveImageCardHeight(
      card.width,
      naturalWidth,
      naturalHeight,
      extraChrome,
      190,
      560
    );

    if (Math.abs(idealHeight - card.height) >= 16) {
      setSize((prev) => ({ ...prev, height: idealHeight }));
      onResize(card.id, card.width, idealHeight);
    }
  };

  useEffect(() => {
    if (!isDraggingRef.current) {
      mx.set(card.x);
      my.set(card.y);
    }
  }, [card.x, card.y, mx, my]);

  useEffect(() => {
    if (!isResizing) {
      setSize({ width: card.width, height: card.height });
    }
  }, [card.width, card.height, isResizing]);

  useEffect(() => {
    if (!confirmDelete) return;
    const t = window.setTimeout(() => setConfirmDelete(false), 2600);
    return () => window.clearTimeout(t);
  }, [confirmDelete]);

  const handleDragStart = () => {
    isDraggingRef.current = true;
    onFocus(card.id);
  };

  const handleDragEnd = () => {
    isDraggingRef.current = false;
    let nextX = Math.max(12, mx.get());
    let nextY = Math.max(12, my.get());
    if (snapToGrid) {
      nextX = Math.max(12, Math.round(nextX / 16) * 16);
      nextY = Math.max(12, Math.round(nextY / 16) * 16);
    }
    mx.set(nextX);
    my.set(nextY);
    onMove(card.id, nextX, nextY);
  };

  const handleResizePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.preventDefault();
    onFocus(card.id);
    const target = e.currentTarget;
    target.setPointerCapture(e.pointerId);
    setIsResizing(true);

    const startX = e.clientX;
    const startY = e.clientY;
    const startW = size.width;
    const startH = size.height;

    let latestW = startW;
    let latestH = startH;

    const onPointerMove = (ev: PointerEvent) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      latestW = Math.max(220, Math.min(580, startW + dx));
      latestH = Math.max(150, Math.min(720, startH + dy));
      setSize({ width: latestW, height: latestH });
    };

    const onPointerUp = (ev: PointerEvent) => {
      if (target.hasPointerCapture(ev.pointerId)) {
        target.releasePointerCapture(ev.pointerId);
      }
      target.removeEventListener('pointermove', onPointerMove);
      target.removeEventListener('pointerup', onPointerUp);
      target.removeEventListener('pointercancel', onPointerUp);
      setIsResizing(false);
      onResize(card.id, latestW, latestH);
    };

    target.addEventListener('pointermove', onPointerMove);
    target.addEventListener('pointerup', onPointerUp);
    target.addEventListener('pointercancel', onPointerUp);
  };

  // Refined Neo-Brutalist hierarchy: Pinned cards feature Solar Yellow header, unpinned stay calm obsidian
  const isPinnedHeader = card.isPinned;
  const frameClass =
    wallTheme === 'solar'
      ? 'border-2 border-black shadow-[5px_5px_0px_#000000]'
      : wallTheme === 'light'
      ? card.isPinned
        ? 'border-2 border-black shadow-[4px_4px_0px_#000000]'
        : 'border border-[#D5D1C3] shadow-[3px_3px_0px_rgba(0,0,0,0.08)] hover:border-black'
      : card.isPinned
      ? 'border-2 border-[#FFDD3E] shadow-[4px_4px_0px_#FFDD3E]'
      : 'border border-[#2A2A22] shadow-[4px_4px_0px_#000000] hover:border-[#3E3E32]';

  const actionBtnClass = isPinnedHeader
    ? 'text-black/70 hover:bg-black/15 hover:text-black'
    : wallTheme === 'light'
    ? 'text-zinc-500 hover:bg-black/5 hover:text-black'
    : 'text-zinc-500 hover:bg-white/5 hover:text-[#FFDD3E]';

  return (
    <motion.article
      layout={false}
      drag={!card.isPositionLocked && !isOverviewMode}
      dragListener={false}
      dragControls={dragControls}
      dragMomentum={false}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      whileDrag={{ scale: 1.015 }}
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: 'spring', stiffness: 360, damping: 30 }}
      onPointerDown={() => onFocus(card.id)}
      style={{
        x: mx,
        y: my,
        width: size.width,
        height: size.height,
        zIndex: card.zIndex,
      }}
      className={`group absolute left-0 top-0 flex flex-col overflow-hidden rounded-2xl bg-ui-card transition-colors ${frameClass}`}
    >
      {/* Draggable Card Header */}
      <header
        onPointerDown={(e) => {
          onFocus(card.id);
          if (!card.isPositionLocked && !isOverviewMode) {
            dragControls.start(e);
          }
        }}
        style={{ touchAction: card.isPositionLocked || isOverviewMode ? 'auto' : 'none' }}
        className={`flex items-center justify-between gap-1.5 px-2.5 py-2 select-none sm:gap-2 sm:px-3.5 sm:py-2.5 ${
          isPinnedHeader
            ? 'border-b-2 border-black bg-[#FFDD3E]'
            : 'border-b border-ui-border bg-ui-header'
        } ${card.isPositionLocked || isOverviewMode ? 'cursor-pointer' : 'cursor-grab active:cursor-grabbing'}`}
      >
        <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:gap-2">
          <GripHorizontal
            className={`h-3.5 w-3.5 shrink-0 ${
              isPinnedHeader ? 'text-black/50' : 'text-ui-subtle'
            }`}
          />
          {!isPinnedHeader && (
            <span
              className={`h-2 w-2 shrink-0 rounded-full ${
                TYPE_ACCENT_DOT[card.color] ?? 'bg-[#FFDD3E]'
              }`}
            />
          )}
          <CardTypeIcon type={card.type} darkText={isPinnedHeader || wallTheme === 'light'} />
          <h3
            className={`truncate text-xs font-extrabold tracking-tight ${
              isPinnedHeader ? 'text-black' : 'text-ui-text'
            }`}
          >
            {card.title}
          </h3>
        </div>

        {/* Quiet Quick Controls */}
        <div
          className="flex shrink-0 items-center gap-0.5 opacity-95 sm:opacity-70 sm:group-hover:opacity-100 transition-opacity"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => onTogglePin(card.id)}
            title={card.isPinned ? 'Unpin from Home Widgets' : 'Pin to Home Widgets'}
            aria-label={card.isPinned ? 'Unpin card' : 'Pin card'}
            className={`flex h-6 w-6 items-center justify-center rounded-lg transition-colors sm:h-7 sm:w-7 ${
              card.isPinned ? 'bg-black text-[#FFDD3E]' : actionBtnClass
            }`}
          >
            <Pin className={`h-3 w-3 sm:h-3.5 sm:w-3.5 ${card.isPinned ? 'fill-current' : ''}`} />
          </button>

          <button
            type="button"
            onClick={() => onTogglePositionLock(card.id)}
            title={
              card.isPositionLocked
                ? 'Unlock card position'
                : 'Lock card position on wall'
            }
            aria-label={
              card.isPositionLocked ? 'Unlock position' : 'Lock position'
            }
            className={`flex h-6 w-6 items-center justify-center rounded-lg transition-colors sm:h-7 sm:w-7 ${
              card.isPositionLocked
                ? isPinnedHeader
                  ? 'bg-black text-[#FFDD3E]'
                  : 'bg-[#FFDD3E]/15 text-[#FFDD3E]'
                : actionBtnClass
            }`}
          >
            {card.isPositionLocked ? (
              <Lock className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
            ) : (
              <Unlock className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
            )}
          </button>

          {!card.isLockedView && (
            <button
              type="button"
              onClick={() => onToggleEncrypt(card.id)}
              title={
                card.isEncrypted
                  ? 'Encrypted locally (tap to decrypt)'
                  : 'Encrypt this card locally'
              }
              aria-label={card.isEncrypted ? 'Remove encryption' : 'Encrypt card'}
              className={`flex h-6 w-6 items-center justify-center rounded-lg transition-colors sm:h-7 sm:w-7 ${
                card.isEncrypted
                  ? isPinnedHeader
                    ? 'bg-black text-[#FFDD3E]'
                    : 'bg-[#FFDD3E]/15 text-[#FFDD3E]'
                  : actionBtnClass
              }`}
            >
              {card.isEncrypted ? (
                <ShieldCheck className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
              ) : (
                <Shield className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              if (confirmDelete) {
                onDelete(card.id);
              } else {
                setConfirmDelete(true);
              }
            }}
            title={confirmDelete ? 'Tap again to delete' : 'Delete card'}
            aria-label="Delete card"
            className={`flex h-6 items-center justify-center rounded-lg px-1 transition-colors sm:h-7 sm:px-1.5 ${
              confirmDelete
                ? 'bg-[#FF7849] text-black text-[10px] font-black'
                : actionBtnClass
            }`}
          >
            {confirmDelete ? (
              <span>DELETE?</span>
            ) : (
              <Trash2 className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
            )}
          </button>
        </div>
      </header>

      {/* Card Body */}
      <div className="relative flex-1 overflow-hidden p-2.5 sm:p-3.5">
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
            onImageLoaded={handleImageLoaded}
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
            onImageLoaded={handleImageLoaded}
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
            onImageLoaded={handleImageLoaded}
          />
        )}
      </div>

      {/* Subtle Footer + Corner Resize Grip */}
      <div className="flex items-center justify-between border-t border-ui-border bg-ui-footer px-2.5 py-1 font-mono text-[10px] text-ui-subtle sm:px-3.5 sm:py-1.5">
        <span>{formatRelativeTime(card.updatedAt)}</span>
        <span className="pr-5 text-ui-muted">
          {card.isEncrypted ? 'AES-256' : card.syncStatus === 'synced' ? 'Synced' : 'Local'}
        </span>
      </div>

      {/* Overview Mode: tap card to open complete view */}
      {isOverviewMode && (
        <button
          type="button"
          onClick={() => onOpenDetail(card)}
          aria-label={`Open ${card.title}`}
          className="absolute inset-0 z-20 cursor-pointer bg-transparent"
        />
      )}

      {/* Touch-friendly Resize Handle */}
      <div
        onPointerDown={handleResizePointerDown}
        style={{ touchAction: 'none' }}
        title="Drag to resize card"
        aria-label="Resize card"
        className="absolute bottom-0 right-0 flex h-8 w-8 cursor-nwse-resize items-end justify-end p-1.5 text-zinc-500 hover:text-[#FFDD3E]"
      >
        <svg width="11" height="11" viewBox="0 0 12 12" fill="none">
          <path
            d="M11 3L3 11M11 7L7 11"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      </div>
    </motion.article>
  );
}
