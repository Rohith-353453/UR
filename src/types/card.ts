export type CardType =
  | 'note'
  | 'checklist'
  | 'streak'
  | 'photo'
  | 'voice'
  | 'research';

export type WallFilterId = CardType | 'all';

export interface NavTabConfig {
  id: WallFilterId;
  label: string;
  visible: boolean;
}

export type CardColor =
  | 'slate'
  | 'indigo'
  | 'emerald'
  | 'amber'
  | 'rose'
  | 'violet'
  | 'sky';

export type ResearchSource =
  | 'ChatGPT'
  | 'Gemini'
  | 'Perplexity'
  | 'Claude'
  | 'Web'
  | 'Other';

export type InterestCategory =
  | 'student'
  | 'habits'
  | 'creative'
  | 'productivity';

export type SyncStatus = 'synced' | 'pending' | 'error';

export interface SyncState {
  status: 'idle' | 'syncing' | 'synced' | 'offline' | 'error';
  pendingCount: number;
  lastSyncedAt: number | null;
  errorMessage?: string;
}

export interface AuthUser {
  id: string;
  email: string | null;
  displayName: string;
  avatarUrl: string | null;
  provider: 'google' | 'email';
}

export interface NotePayload {
  content: string;
  tag?: string;
  attachmentMediaId?: string;
  attachmentMimeType?: string;
  attachmentName?: string;
}

export interface ChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

export interface ChecklistPayload {
  items: ChecklistItem[];
}

export type StreakDayStatus = 'done' | 'missed';

export interface StreakPayload {
  habitName: string;
  emoji: string;
  /** Map of YYYY-MM-DD -> 'done' | 'missed' */
  history: Record<string, StreakDayStatus>;
}

export interface PhotoPayload {
  mediaId: string;
  caption: string;
  source: 'camera' | 'gallery' | 'clipboard';
}

export interface VoicePayload {
  mediaId: string;
  durationSec: number;
  transcript: string;
  mimeType: string;
}

export interface ResearchPayload {
  source: ResearchSource;
  body: string;
  highlights: string[];
  sourceUrl?: string;
  attachmentMediaId?: string;
  attachmentMimeType?: string;
  attachmentName?: string;
}

export type CardPayloadMap = {
  note: NotePayload;
  checklist: ChecklistPayload;
  streak: StreakPayload;
  photo: PhotoPayload;
  voice: VoicePayload;
  research: ResearchPayload;
};

export type AnyCardPayload = CardPayloadMap[CardType];

export interface EncryptedBlobPayload {
  cipher: string;
  iv: string;
}

export interface WallCardBase<T extends CardType = CardType> {
  id: string;
  type: T;
  title: string;
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;
  isPinned: boolean;
  isPositionLocked: boolean;
  isEncrypted: boolean;
  color: CardColor;
  createdAt: number;
  updatedAt: number;
  /** Cloud sync metadata (null/undefined in local guest mode) */
  userId?: string | null;
  syncStatus?: SyncStatus;
  deletedAt?: number | null;
}

export type WallCard<T extends CardType = CardType> = WallCardBase<T> & {
  payload: CardPayloadMap[T];
  /** True only in-memory when the card is encrypted and Vault is currently locked */
  isLockedView?: boolean;
};

export type AnyWallCard =
  | WallCard<'note'>
  | WallCard<'checklist'>
  | WallCard<'streak'>
  | WallCard<'photo'>
  | WallCard<'voice'>
  | WallCard<'research'>;

/**
 * Shape persisted in IndexedDB via Dexie.
 * When `isEncrypted` is true, `payload` is cleared (`{}`) and `title` is masked
 * on disk; the actual `{ title, payload }` JSON lives inside `encryptedData`.
 */
export interface StoredWallCardRecord extends WallCardBase<CardType> {
  payload: AnyCardPayload | Record<string, never>;
  encryptedData?: EncryptedBlobPayload;
}

export interface StoredMediaRecord {
  id: string;
  cardId: string;
  mimeType: string;
  isEncrypted: boolean;
  /** Present when unencrypted */
  blob?: Blob;
  /** Present when encrypted with AES-GCM */
  encryptedBytes?: ArrayBuffer;
  iv?: string;
  createdAt: number;
  syncStatus?: SyncStatus;
}

export interface VaultSettingsRecord {
  id: 'vault';
  isConfigured: boolean;
  saltBase64?: string;
  verifierCipher?: string;
  verifierIv?: string;
  autoEncryptNewCards: boolean;
  selectedInterests: InterestCategory[];
  /** Controls whether authenticated cloud sync to Supabase runs automatically */
  cloudSyncEnabled: boolean;
  /** True once user dismisses the empty-wall onboarding wizard */
  onboardingDismissed?: boolean;
}

export interface ToastMessage {
  id: string;
  message: string;
  tone?: 'info' | 'success' | 'error';
}
