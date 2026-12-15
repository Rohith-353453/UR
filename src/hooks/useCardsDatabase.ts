import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  DEFAULT_VAULT_SETTINGS,
  db,
  ensureVaultSettings,
  hydrateCardFromStorage,
  loadMediaBlob,
  saveMediaBlob,
  serializeCardForStorage,
  toggleMediaEncryption,
} from '../db/myspaceDb';
import {
  downloadRemoteMediaIfMissing,
  syncWithSupabase,
} from '../db/supabaseSync';
import {
  createVaultVerifier,
  deriveVaultKey,
  generateSaltBase64,
  verifyVaultKey,
} from '../crypto/vaultCrypto';
import { isSupabaseConfigured } from '../lib/supabase';
import type {
  AnyWallCard,
  InterestCategory,
  StoredWallCardRecord,
  SyncState,
  VaultSettingsRecord,
} from '../types/card';
import { computeAutoArrangePositions } from '../utils/cardDefaults';

interface UseCardsDatabaseOptions {
  userId: string | null;
  isOnline: boolean;
}

export interface UseCardsDatabaseReturn {
  cards: AnyWallCard[];
  isLoading: boolean;
  vaultSettings: VaultSettingsRecord;
  isVaultConfigured: boolean;
  isVaultUnlocked: boolean;
  vaultKey: CryptoKey | null;
  maxZIndex: number;
  syncState: SyncState;
  syncNow: () => Promise<void>;
  addCard: (card: AnyWallCard, mediaBlob?: Blob) => Promise<void>;
  attachMediaToCard: (
    cardId: string,
    mediaId: string,
    blob: Blob
  ) => Promise<void>;
  removeMediaBlob: (mediaId: string) => Promise<void>;
  addManyCards: (cards: AnyWallCard[]) => Promise<void>;
  updateCard: (
    id: string,
    updater:
      | Partial<AnyWallCard>
      | ((prev: AnyWallCard) => AnyWallCard)
  ) => Promise<void>;
  moveCard: (id: string, x: number, y: number) => Promise<void>;
  resizeCard: (id: string, width: number, height: number) => Promise<void>;
  bringToFront: (id: string) => Promise<void>;
  deleteCard: (id: string) => Promise<void>;
  toggleCardEncryption: (id: string) => Promise<boolean>;
  configureVault: (passphrase: string) => Promise<void>;
  unlockVault: (passphrase: string) => Promise<boolean>;
  lockVault: () => void;
  encryptAllCards: () => Promise<number>;
  disableVaultAndDecryptAll: () => Promise<void>;
  loadCardMedia: (mediaId: string) => Promise<Blob | null>;
  arrangeWall: (viewportWidth: number) => Promise<void>;
  applyCardPositions: (
    positions: Array<{ id: string; x: number; y: number; width?: number }>
  ) => Promise<void>;
  updateInterests: (interests: InterestCategory[]) => Promise<void>;
  dismissOnboarding: () => Promise<void>;
  setAutoEncryptNewCards: (enabled: boolean) => Promise<void>;
  setCloudSyncEnabled: (enabled: boolean) => Promise<void>;
  exportLocalBackup: () => Promise<string>;
  clearAllLocalData: () => Promise<void>;
}

export function useCardsDatabase({
  userId,
  isOnline,
}: UseCardsDatabaseOptions): UseCardsDatabaseReturn {
  const allRawCards = useLiveQuery(() => db.cards.toArray(), [], undefined);
  const rawSettings = useLiveQuery(
    () => db.settings.get('vault'),
    [],
    undefined
  );

  const [vaultKey, setVaultKey] = useState<CryptoKey | null>(null);
  const vaultKeyRef = useRef<CryptoKey | null>(null);
  const [cards, setCards] = useState<AnyWallCard[]>([]);
  const [isHydrating, setIsHydrating] = useState<boolean>(true);
  const [syncState, setSyncState] = useState<SyncState>({
    status: 'idle',
    pendingCount: 0,
    lastSyncedAt: null,
  });

  const syncInFlightRef = useRef(false);
  const syncTimerRef = useRef<number | null>(null);

  useEffect(() => {
    vaultKeyRef.current = vaultKey;
  }, [vaultKey]);

  useEffect(() => {
    void ensureVaultSettings();
  }, []);

  const vaultSettings = rawSettings ?? DEFAULT_VAULT_SETTINGS;
  const isVaultConfigured = vaultSettings.isConfigured;
  const isVaultUnlocked = isVaultConfigured ? vaultKey !== null : false;

  const activeRawCards = useMemo(
    () =>
      allRawCards === undefined
        ? undefined
        : allRawCards.filter((rec) => !rec.deletedAt),
    [allRawCards]
  );

  const pendingCount = useMemo(() => {
    if (!allRawCards) return 0;
    return allRawCards.filter(
      (c) => c.syncStatus !== 'synced' || c.deletedAt != null
    ).length;
  }, [allRawCards]);

  // Hydrate / decrypt active cards
  useEffect(() => {
    if (activeRawCards === undefined) return;
    let cancelled = false;
    setIsHydrating(true);

    (async () => {
      const hydrated = await Promise.all(
        activeRawCards.map((rec) => hydrateCardFromStorage(rec, vaultKey))
      );
      if (!cancelled) {
        hydrated.sort((a, b) => a.zIndex - b.zIndex);
        setCards(hydrated);
        setIsHydrating(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [activeRawCards, vaultKey]);

  const syncNow = useCallback(async () => {
    if (!userId || !isSupabaseConfigured || !vaultSettings.cloudSyncEnabled) {
      return;
    }
    if (!isOnline) {
      setSyncState((prev) => ({
        ...prev,
        status: 'offline',
        pendingCount,
      }));
      return;
    }
    if (syncInFlightRef.current) return;

    syncInFlightRef.current = true;
    setSyncState((prev) => ({
      ...prev,
      status: 'syncing',
      errorMessage: undefined,
    }));

    try {
      await syncWithSupabase(userId);
      setSyncState({
        status: 'synced',
        pendingCount: 0,
        lastSyncedAt: Date.now(),
      });
    } catch (err) {
      setSyncState((prev) => ({
        ...prev,
        status: 'error',
        pendingCount,
        errorMessage: err instanceof Error ? err.message : 'Sync failed',
      }));
    } finally {
      syncInFlightRef.current = false;
    }
  }, [userId, isOnline, vaultSettings.cloudSyncEnabled, pendingCount]);

  // Keep pendingCount & offline state accurate
  useEffect(() => {
    setSyncState((prev) => ({
      ...prev,
      pendingCount,
      status: !isOnline ? 'offline' : prev.status === 'offline' ? 'idle' : prev.status,
    }));
  }, [pendingCount, isOnline]);

  // Auto-sync on login, online reconnect, or pending local mutations
  useEffect(() => {
    if (!userId || !isOnline || !isSupabaseConfigured || !vaultSettings.cloudSyncEnabled) {
      return;
    }
    if (syncTimerRef.current) {
      window.clearTimeout(syncTimerRef.current);
    }
    syncTimerRef.current = window.setTimeout(() => {
      void syncNow();
    }, 900);

    return () => {
      if (syncTimerRef.current) {
        window.clearTimeout(syncTimerRef.current);
      }
    };
  }, [userId, isOnline, pendingCount, vaultSettings.cloudSyncEnabled, syncNow]);

  const maxZIndex = useMemo(
    () => cards.reduce((max, c) => Math.max(max, c.zIndex), 1),
    [cards]
  );

  const addCard = useCallback(
    async (card: AnyWallCard, mediaBlob?: Blob) => {
      const key = vaultKeyRef.current;
      const shouldEncrypt =
        card.isEncrypted ||
        (vaultSettings.isConfigured &&
          vaultSettings.autoEncryptNewCards &&
          key !== null);

      const finalCard: AnyWallCard = {
        ...card,
        userId: userId ?? null,
        syncStatus: 'pending',
        deletedAt: null,
        isEncrypted: shouldEncrypt && key !== null,
      };

      await db.transaction('rw', db.cards, db.media, async () => {
        if (mediaBlob) {
          const payloadAny = finalCard.payload as {
            mediaId?: string;
            attachmentMediaId?: string;
          };
          const targetMediaId =
            payloadAny.mediaId ?? payloadAny.attachmentMediaId;
          if (targetMediaId) {
            await saveMediaBlob(
              targetMediaId,
              finalCard.id,
              mediaBlob,
              key,
              finalCard.isEncrypted
            );
          }
        }
        const record = await serializeCardForStorage(finalCard, key);
        await db.cards.put(record);
      });
    },
    [vaultSettings.autoEncryptNewCards, vaultSettings.isConfigured, userId]
  );

  const attachMediaToCard = useCallback(
    async (cardId: string, mediaId: string, blob: Blob) => {
      const key = vaultKeyRef.current;
      const existing = await db.cards.get(cardId);
      const isEncrypted = Boolean(existing?.isEncrypted && key !== null);
      await saveMediaBlob(mediaId, cardId, blob, key, isEncrypted);
    },
    []
  );

  const removeMediaBlob = useCallback(async (mediaId: string) => {
    if (!mediaId) return;
    await db.media.delete(mediaId);
  }, []);

  const addManyCards = useCallback(
    async (newCards: AnyWallCard[]) => {
      const key = vaultKeyRef.current;
      await db.transaction('rw', db.cards, async () => {
        const serialized = await Promise.all(
          newCards.map((c) =>
            serializeCardForStorage(
              {
                ...c,
                userId: userId ?? null,
                syncStatus: 'pending',
                deletedAt: null,
              },
              key
            )
          )
        );
        await db.cards.bulkPut(serialized);
      });
    },
    [userId]
  );

  const updateCard = useCallback(
    async (
      id: string,
      updater:
        | Partial<AnyWallCard>
        | ((prev: AnyWallCard) => AnyWallCard)
    ) => {
      const existingRecord = await db.cards.get(id);
      if (!existingRecord) return;
      const key = vaultKeyRef.current;
      const hydrated = await hydrateCardFromStorage(existingRecord, key);
      if (hydrated.isLockedView) {
        throw new Error('Unlock your Privacy Vault to edit this encrypted card.');
      }

      const nextCard: AnyWallCard =
        typeof updater === 'function'
          ? updater(hydrated)
          : ({
              ...hydrated,
              ...updater,
            } as AnyWallCard);

      nextCard.updatedAt = Date.now();
      nextCard.syncStatus = 'pending';
      nextCard.userId = userId ?? nextCard.userId ?? null;
      const serialized = await serializeCardForStorage(nextCard, key);
      await db.cards.put(serialized);
    },
    [userId]
  );

  const moveCard = useCallback(async (id: string, x: number, y: number) => {
    await db.cards.update(id, {
      x: Math.max(12, Math.round(x)),
      y: Math.max(12, Math.round(y)),
      updatedAt: Date.now(),
      syncStatus: 'pending',
    });
  }, []);

  const resizeCard = useCallback(
    async (id: string, width: number, height: number) => {
      await db.cards.update(id, {
        width: Math.max(220, Math.min(600, Math.round(width))),
        height: Math.max(140, Math.min(760, Math.round(height))),
        updatedAt: Date.now(),
        syncStatus: 'pending',
      });
    },
    []
  );

  const bringToFront = useCallback(async (id: string) => {
    const current = await db.cards.get(id);
    if (!current) return;
    const highest = await db.cards.orderBy('zIndex').last();
    const nextZ = (highest?.zIndex ?? 1) + 1;
    if (current.zIndex < nextZ - 1 || current.zIndex !== highest?.zIndex) {
      await db.cards.update(id, { zIndex: nextZ });
    }
  }, []);

  const deleteCard = useCallback(
    async (id: string) => {
      const existing = await db.cards.get(id);
      if (!existing) return;

      if (userId && isSupabaseConfigured && existing.syncStatus === 'synced') {
        // Tombstone so offline deletes propagate cleanly when back online
        await db.cards.update(id, {
          deletedAt: Date.now(),
          updatedAt: Date.now(),
          syncStatus: 'pending',
        });
        return;
      }

      await db.transaction('rw', db.cards, db.media, async () => {
        await db.media.where('cardId').equals(id).delete();
        await db.cards.delete(id);
      });
    },
    [userId]
  );

  const toggleCardEncryption = useCallback(
    async (id: string): Promise<boolean> => {
      const key = vaultKeyRef.current;
      if (!key) return false;
      const existing = await db.cards.get(id);
      if (!existing) return false;

      const hydrated = await hydrateCardFromStorage(existing, key);
      if (hydrated.isLockedView) return false;

      const targetEncrypted = !hydrated.isEncrypted;
      const updated: AnyWallCard = {
        ...hydrated,
        isEncrypted: targetEncrypted,
        updatedAt: Date.now(),
        syncStatus: 'pending',
      };

      await db.transaction('rw', db.cards, db.media, async () => {
        await toggleMediaEncryption(id, targetEncrypted, key);
        const serialized = await serializeCardForStorage(updated, key);
        await db.cards.put(serialized);
      });
      return true;
    },
    []
  );

  const configureVault = useCallback(async (passphrase: string) => {
    const saltBase64 = generateSaltBase64();
    const key = await deriveVaultKey(passphrase, saltBase64);
    const { verifierCipher, verifierIv } = await createVaultVerifier(key);
    const current = await ensureVaultSettings();

    await db.settings.put({
      ...current,
      id: 'vault',
      isConfigured: true,
      saltBase64,
      verifierCipher,
      verifierIv,
    });
    setVaultKey(key);
  }, []);

  const unlockVault = useCallback(async (passphrase: string): Promise<boolean> => {
    const settings = await ensureVaultSettings();
    if (
      !settings.isConfigured ||
      !settings.saltBase64 ||
      !settings.verifierCipher ||
      !settings.verifierIv
    ) {
      return false;
    }

    const candidateKey = await deriveVaultKey(passphrase, settings.saltBase64);
    const ok = await verifyVaultKey(
      candidateKey,
      settings.verifierCipher,
      settings.verifierIv
    );
    if (!ok) return false;

    setVaultKey(candidateKey);
    return true;
  }, []);

  const lockVault = useCallback(() => {
    setVaultKey(null);
  }, []);

  const encryptAllCards = useCallback(async (): Promise<number> => {
    const key = vaultKeyRef.current;
    if (!key) throw new Error('Unlock your vault first.');

    const all = await db.cards.toArray();
    let count = 0;
    await db.transaction('rw', db.cards, db.media, async () => {
      for (const rec of all) {
        if (!rec.deletedAt && !rec.isEncrypted) {
          const hydrated = await hydrateCardFromStorage(rec, key);
          const next: AnyWallCard = {
            ...hydrated,
            isEncrypted: true,
            updatedAt: Date.now(),
            syncStatus: 'pending',
          };
          await toggleMediaEncryption(rec.id, true, key);
          const serialized = await serializeCardForStorage(next, key);
          await db.cards.put(serialized);
          count += 1;
        }
      }
    });
    return count;
  }, []);

  const disableVaultAndDecryptAll = useCallback(async () => {
    const key = vaultKeyRef.current;
    if (!key) throw new Error('Unlock your vault before removing protection.');

    const all = await db.cards.toArray();
    await db.transaction('rw', db.cards, db.media, db.settings, async () => {
      for (const rec of all) {
        if (!rec.deletedAt && rec.isEncrypted) {
          const hydrated = await hydrateCardFromStorage(rec, key);
          const next: AnyWallCard = {
            ...hydrated,
            isEncrypted: false,
            updatedAt: Date.now(),
            syncStatus: 'pending',
          };
          await toggleMediaEncryption(rec.id, false, key);
          const serialized = await serializeCardForStorage(next, null);
          await db.cards.put(serialized);
        }
      }
      const current = await ensureVaultSettings();
      await db.settings.put({
        ...current,
        isConfigured: false,
        saltBase64: undefined,
        verifierCipher: undefined,
        verifierIv: undefined,
        autoEncryptNewCards: false,
      });
    });
    setVaultKey(null);
  }, []);

  const loadCardMedia = useCallback(
    async (mediaId: string) => {
      const local = await loadMediaBlob(mediaId, vaultKeyRef.current);
      if (local) return local;

      // Lazy-fetch media from Supabase Storage if synced from another device
      if (userId && isOnline && isSupabaseConfigured) {
        const ownerCard = cards.find((c) => {
          if (c.type === 'photo' || c.type === 'voice') {
            return c.payload.mediaId === mediaId;
          }
          if (c.type === 'note' || c.type === 'research') {
            return c.payload.attachmentMediaId === mediaId;
          }
          return false;
        });
        if (ownerCard) {
          await downloadRemoteMediaIfMissing(mediaId, ownerCard.id, userId);
          return loadMediaBlob(mediaId, vaultKeyRef.current);
        }
      }
      return null;
    },
    [userId, isOnline, cards]
  );

  const applyCardPositions = useCallback(
    async (
      positions: Array<{ id: string; x: number; y: number; width?: number }>
    ) => {
      const now = Date.now();
      await db.transaction('rw', db.cards, async () => {
        for (const p of positions) {
          const patch: Partial<StoredWallCardRecord> = {
            x: p.x,
            y: p.y,
            updatedAt: now,
            syncStatus: 'pending',
          };
          if (p.width !== undefined) {
            patch.width = p.width;
          }
          await db.cards.update(p.id, patch);
        }
      });
    },
    []
  );

  const arrangeWall = useCallback(
    async (viewportWidth: number) => {
      const positions = computeAutoArrangePositions(cards, viewportWidth);
      await applyCardPositions(positions);
    },
    [applyCardPositions, cards]
  );

  const updateInterests = useCallback(async (interests: InterestCategory[]) => {
    const current = await ensureVaultSettings();
    await db.settings.put({
      ...current,
      selectedInterests: interests,
    });
  }, []);

  const dismissOnboarding = useCallback(async () => {
    const current = await ensureVaultSettings();
    await db.settings.put({
      ...current,
      onboardingDismissed: true,
    });
  }, []);

  const setAutoEncryptNewCards = useCallback(async (enabled: boolean) => {
    const current = await ensureVaultSettings();
    await db.settings.put({
      ...current,
      autoEncryptNewCards: enabled,
    });
  }, []);

  const setCloudSyncEnabled = useCallback(async (enabled: boolean) => {
    const current = await ensureVaultSettings();
    await db.settings.put({
      ...current,
      cloudSyncEnabled: enabled,
    });
  }, []);

  const exportLocalBackup = useCallback(async (): Promise<string> => {
    const storedCards: StoredWallCardRecord[] = (await db.cards.toArray()).filter(
      (c) => !c.deletedAt
    );
    const settings = await ensureVaultSettings();
    const exportPayload = {
      app: 'Your Space (MySpace)',
      exportedAt: new Date().toISOString(),
      version: 2,
      cardsCount: storedCards.length,
      vaultConfigured: settings.isConfigured,
      cards: storedCards,
    };
    return JSON.stringify(exportPayload, null, 2);
  }, []);

  const clearAllLocalData = useCallback(async () => {
    await db.transaction('rw', db.cards, db.media, db.settings, async () => {
      await db.cards.clear();
      await db.media.clear();
      await db.settings.put(DEFAULT_VAULT_SETTINGS);
    });
    setVaultKey(null);
  }, []);

  return {
    cards,
    isLoading: activeRawCards === undefined || isHydrating,
    vaultSettings,
    isVaultConfigured,
    isVaultUnlocked,
    vaultKey,
    maxZIndex,
    syncState,
    syncNow,
    addCard,
    attachMediaToCard,
    removeMediaBlob,
    addManyCards,
    updateCard,
    moveCard,
    resizeCard,
    bringToFront,
    deleteCard,
    toggleCardEncryption,
    configureVault,
    unlockVault,
    lockVault,
    encryptAllCards,
    disableVaultAndDecryptAll,
    loadCardMedia,
    arrangeWall,
    applyCardPositions,
    updateInterests,
    dismissOnboarding,
    setAutoEncryptNewCards,
    setCloudSyncEnabled,
    exportLocalBackup,
    clearAllLocalData,
  };
}
