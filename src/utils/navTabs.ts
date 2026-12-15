import type { NavTabConfig, WallFilterId } from '../types/card';

const STORAGE_KEY = 'myspace_custom_nav_tabs_v1';

export const BUILTIN_NAV_DESCRIPTIONS: Record<WallFilterId, string> = {
  all: 'Every card on your wall',
  research: 'AI & web research snippets',
  note: 'Diary entries & freeform notes',
  checklist: 'Task lists & daily priorities',
  streak: 'Habit trackers & streak logs',
  photo: 'Camera snaps & gallery images',
  voice: 'Voice memos & transcripts',
};

export const DEFAULT_NAV_TABS: NavTabConfig[] = [
  { id: 'all', label: 'All', visible: true },
  { id: 'research', label: 'Research', visible: true },
  { id: 'note', label: 'Notes', visible: true },
  { id: 'checklist', label: 'Checklists', visible: true },
  { id: 'streak', label: 'Streaks', visible: true },
  { id: 'photo', label: 'Photos', visible: true },
  { id: 'voice', label: 'Voice', visible: true },
];

const VALID_IDS = new Set<WallFilterId>(DEFAULT_NAV_TABS.map((t) => t.id));

export function normalizeNavTabs(raw: unknown): NavTabConfig[] {
  if (!Array.isArray(raw)) {
    return DEFAULT_NAV_TABS.map((t) => ({ ...t }));
  }

  const seen = new Set<WallFilterId>();
  const result: NavTabConfig[] = [];

  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const candidate = item as Partial<NavTabConfig>;
    if (!candidate.id || !VALID_IDS.has(candidate.id) || seen.has(candidate.id)) {
      continue;
    }
    seen.add(candidate.id);
    const fallback = DEFAULT_NAV_TABS.find((t) => t.id === candidate.id)!;
    const cleanLabel =
      typeof candidate.label === 'string' && candidate.label.trim().length > 0
        ? candidate.label.trim().slice(0, 20)
        : fallback.label;

    result.push({
      id: candidate.id,
      label: cleanLabel,
      // Keep "all" always enabled so users never lock out all cards
      visible: candidate.id === 'all' ? true : candidate.visible !== false,
    });
  }

  // Append any default categories missing from stored preferences
  for (const def of DEFAULT_NAV_TABS) {
    if (!seen.has(def.id)) {
      result.push({ ...def });
    }
  }

  return result;
}

export function loadNavTabs(): NavTabConfig[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_NAV_TABS.map((t) => ({ ...t }));
    return normalizeNavTabs(JSON.parse(raw));
  } catch {
    return DEFAULT_NAV_TABS.map((t) => ({ ...t }));
  }
}

export function saveNavTabs(tabs: NavTabConfig[]): NavTabConfig[] {
  const normalized = normalizeNavTabs(tabs);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
  } catch {
    // Ignore storage quota errors
  }
  return normalized;
}
