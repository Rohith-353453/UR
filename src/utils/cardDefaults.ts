import type {
  AnyWallCard,
  CardColor,
  CardPayloadMap,
  CardType,
  InterestCategory,
  ResearchSource,
} from '../types/card';
import { toLocalDateKey } from './dateUtils';

export function createId(prefix: string = 'card'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export const CARD_DIMENSIONS: Record<CardType, { width: number; height: number }> = {
  note: { width: 312, height: 228 },
  checklist: { width: 312, height: 268 },
  streak: { width: 312, height: 214 },
  photo: { width: 312, height: 292 },
  voice: { width: 312, height: 196 },
  research: { width: 328, height: 292 },
};

const MOBILE_CARD_HEIGHTS: Record<CardType, number> = {
  note: 196,
  checklist: 236,
  streak: 196,
  photo: 244,
  voice: 176,
  research: 244,
};

/**
 * Returns viewport-appropriate card dimensions: full spacious cards on computer,
 * balanced non-overflowing proportions on mobile screens (< 640px).
 */
export function getResponsiveCardDimensions(
  type: CardType,
  viewportWidth: number
): { width: number; height: number } {
  const desktop = CARD_DIMENSIONS[type];
  if (viewportWidth >= 640) {
    return desktop;
  }
  const mobileWidth = Math.min(324, Math.max(256, viewportWidth - 36));
  return {
    width: mobileWidth,
    height: MOBILE_CARD_HEIGHTS[type],
  };
}

export const DEFAULT_CARD_COLORS: Record<CardType, CardColor> = {
  note: 'amber',
  checklist: 'emerald',
  streak: 'violet',
  photo: 'sky',
  voice: 'rose',
  research: 'indigo',
};

export function createCardObject<T extends CardType>(params: {
  type: T;
  title: string;
  payload: CardPayloadMap[T];
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  zIndex?: number;
  isPinned?: boolean;
  isEncrypted?: boolean;
  color?: CardColor;
}): AnyWallCard {
  const now = Date.now();
  const dims = CARD_DIMENSIONS[params.type];
  return {
    id: createId(params.type),
    type: params.type,
    title: params.title,
    x: params.x ?? 20,
    y: params.y ?? 20,
    width: params.width ?? dims.width,
    height: params.height ?? dims.height,
    zIndex: params.zIndex ?? 1,
    isPinned: params.isPinned ?? false,
    isPositionLocked: false,
    isEncrypted: params.isEncrypted ?? false,
    color: params.color ?? DEFAULT_CARD_COLORS[params.type],
    createdAt: now,
    updatedAt: now,
    payload: params.payload,
  } as AnyWallCard;
}

/**
 * Computes a smart non-overlapping placement for newly pinned cards
 * based on existing cards and current viewport width.
 */
export function findNextCardPosition(
  existingCards: AnyWallCard[],
  cardWidth: number,
  viewportWidth: number
): { x: number; y: number } {
  const isMobile = viewportWidth < 640;
  const padding = isMobile ? Math.max(14, Math.round((viewportWidth - cardWidth) / 2)) : 20;
  const gap = isMobile ? 14 : 18;
  const cols = viewportWidth >= 980 ? 3 : viewportWidth >= 660 ? 2 : 1;

  if (existingCards.length === 0) {
    return { x: padding, y: padding };
  }

  // Track column bottoms for clean automatic placement
  const colBottoms = new Array<number>(cols).fill(padding);
  for (const card of existingCards) {
    const colIdx = Math.min(
      cols - 1,
      Math.max(0, Math.floor((card.x - padding) / (cardWidth + gap)))
    );
    colBottoms[colIdx] = Math.max(colBottoms[colIdx], card.y + card.height + gap);
  }

  let bestCol = 0;
  for (let i = 1; i < cols; i++) {
    if (colBottoms[i] < colBottoms[bestCol]) {
      bestCol = i;
    }
  }

  return {
    x: padding + bestCol * (cardWidth + gap),
    y: colBottoms[bestCol],
  };
}

/**
 * Auto-arranges all cards into a balanced multi-column masonry layout on the wall.
 */
export function computeAutoArrangePositions(
  cards: AnyWallCard[],
  viewportWidth: number
): Array<{ id: string; x: number; y: number; width?: number }> {
  const isMobile = viewportWidth < 640;
  const gap = isMobile ? 14 : 18;
  const cols = viewportWidth >= 1020 ? 3 : viewportWidth >= 680 ? 2 : 1;
  const colWidth = isMobile
    ? Math.min(324, Math.max(256, viewportWidth - 36))
    : cols === 1
    ? Math.min(340, Math.max(280, viewportWidth - 40))
    : 322;
  const padding = isMobile
    ? Math.max(14, Math.round((viewportWidth - colWidth) / 2))
    : 20;
  const colHeights = new Array<number>(cols).fill(padding);

  const sorted = [...cards].sort((a, b) => {
    if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
    return b.updatedAt - a.updatedAt;
  });

  return sorted.map((card) => {
    let minCol = 0;
    for (let i = 1; i < cols; i++) {
      if (colHeights[i] < colHeights[minCol]) minCol = i;
    }
    const x = padding + minCol * (colWidth + gap);
    const y = colHeights[minCol];
    colHeights[minCol] = y + card.height + gap;
    return isMobile
      ? { id: card.id, x, y, width: colWidth }
      : { id: card.id, x, y };
  });
}

/**
 * Heuristically parses pasted text from ChatGPT, Gemini, or web articles.
 */
export function parsePastedContent(rawText: string): {
  suggestedType: 'research' | 'checklist' | 'note';
  title: string;
  source: ResearchSource;
  highlights: string[];
  checklistLines: string[];
  sourceUrl?: string;
} {
  const trimmed = rawText.trim();
  const lines = trimmed.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

  // Detect URL
  const urlMatch = trimmed.match(/https?:\/\/[^\s)]+/i);
  const sourceUrl = urlMatch?.[0];

  // Detect AI/source hint
  let source: ResearchSource = 'Other';
  const lower = trimmed.toLowerCase();
  if (lower.includes('chatgpt') || lower.includes('openai.com')) {
    source = 'ChatGPT';
  } else if (lower.includes('gemini') || lower.includes('bard') || lower.includes('g.co/gemini')) {
    source = 'Gemini';
  } else if (lower.includes('perplexity')) {
    source = 'Perplexity';
  } else if (lower.includes('claude')) {
    source = 'Claude';
  } else if (sourceUrl) {
    source = 'Web';
  } else if (trimmed.length > 260) {
    source = 'Gemini';
  }

  // Extract checklist / bullet lines
  const bulletLines = lines
    .filter((l) => /^([-*•]|\d+[.)]|\[[ xX]\])\s+/.test(l))
    .map((l) => l.replace(/^([-*•]|\d+[.)]|\[[ xX]\])\s+/, '').trim())
    .filter(Boolean);

  const firstLineClean = (lines[0] ?? 'Captured Snippet')
    .replace(/^#+\s*/, '')
    .replace(/\*\*/g, '')
    .slice(0, 64);

  const looksLikeChecklist =
    bulletLines.length >= 2 &&
    bulletLines.length >= lines.length * 0.6 &&
    trimmed.length < 700;

  if (looksLikeChecklist) {
    return {
      suggestedType: 'checklist',
      title: firstLineClean || 'Quick Checklist',
      source,
      highlights: [],
      checklistLines: bulletLines.slice(0, 12),
      sourceUrl,
    };
  }

  if (trimmed.length >= 160 || sourceUrl || bulletLines.length >= 2) {
    return {
      suggestedType: 'research',
      title: firstLineClean || 'Saved Research',
      source,
      highlights: bulletLines.slice(0, 4),
      checklistLines: [],
      sourceUrl,
    };
  }

  return {
    suggestedType: 'note',
    title: firstLineClean || 'Quick Note',
    source,
    highlights: [],
    checklistLines: [],
    sourceUrl,
  };
}

/**
 * Generates personalized starter cards based on selected interest profiles.
 */
export function buildStarterPackCards(
  interests: InterestCategory[],
  viewportWidth: number
): AnyWallCard[] {
  const chosen = interests.length > 0 ? interests : (['student', 'habits'] as InterestCategory[]);
  const today = toLocalDateKey();
  const yDate = new Date();
  yDate.setDate(yDate.getDate() - 1);
  const yesterday = toLocalDateKey(yDate);
  const d2 = new Date();
  d2.setDate(d2.getDate() - 2);
  const twoDaysAgo = toLocalDateKey(d2);

  const cards: AnyWallCard[] = [];
  const pushCard = <T extends CardType>(
    type: T,
    title: string,
    payload: CardPayloadMap[T],
    isPinned: boolean,
    color?: CardColor
  ) => {
    const dims = getResponsiveCardDimensions(type, viewportWidth);
    const pos = findNextCardPosition(cards, dims.width, viewportWidth);
    cards.push(
      createCardObject({
        type,
        title,
        payload,
        x: pos.x,
        y: pos.y,
        width: dims.width,
        height: dims.height,
        zIndex: cards.length + 1,
        isPinned,
        color,
      })
    );
  };

  if (chosen.includes('habits')) {
    pushCard(
      'streak',
      'Daily Deep Focus',
      {
        habitName: '45m Phone-Free Study',
        emoji: '🔥',
        history: {
          [twoDaysAgo]: 'done',
          [yesterday]: 'done',
        },
      },
      true,
      'violet'
    );
  }

  if (chosen.includes('student')) {
    pushCard(
      'research',
      'Spaced Repetition Protocol (Gemini)',
      {
        source: 'Gemini',
        body:
          'Active recall paired with spaced intervals beats passive rereading by 2-3x.\n\n• Review new concepts after 24 hours\n• Summarize from memory before checking notes\n• Pin hardest formulas on your MySpace wall for 1-glance recall',
        highlights: [
          'Review after 24h, 3d, 7d',
          'Summarize from memory first',
        ],
      },
      true,
      'indigo'
    );
  }

  if (chosen.includes('productivity')) {
    pushCard(
      'checklist',
      'Today’s Priority Stack',
      {
        items: [
          { id: createId('chk'), text: 'Review morning research cards', done: true },
          { id: createId('chk'), text: 'Record 30s lecture recap memo', done: false },
          { id: createId('chk'), text: 'Snap whiteboard notes with Camera', done: false },
        ],
      },
      true,
      'emerald'
    );
  }

  if (chosen.includes('creative') || cards.length < 2) {
    pushCard(
      'note',
      'Welcome to Your Private Wall',
      {
        tag: 'Diary · Local-First',
        content:
          `Pinned ${today} — Everything on this corkboard stays strictly on your phone inside IndexedDB.\n\nDrag card headers to arrange, resize from the bottom-right corner, or lock sensitive cards with AES-256 in the Privacy Vault.`,
      },
      false,
      'amber'
    );
  }

  return cards;
}
