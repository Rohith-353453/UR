import Dexie, { type Table } from 'dexie';
import type {
  AnyCardPayload,
  AnyWallCard,
  StoredMediaRecord,
  StoredWallCardRecord,
  VaultSettingsRecord,
} from '../types/card';
import {
  decryptArrayBuffer,
  decryptJson,
  encryptArrayBuffer,
  encryptJson,
} from '../crypto/vaultCrypto';

class MySpaceDatabase extends Dexie {
  cards!: Table<StoredWallCardRecord, string>;
  media!: Table<StoredMediaRecord, string>;
  settings!: Table<VaultSettingsRecord, string>;

  constructor() {
    super('myspace_local_wall_v1');
    this.version(1).stores({
      cards: 'id, type, isPinned, isEncrypted, updatedAt, zIndex',
      media: 'id, cardId, createdAt',
      settings: 'id',
    });

    // v2 adds offline-first sync metadata (syncStatus, deletedAt)
    this.version(2)
      .stores({
        cards: 'id, type, isPinned, isEncrypted, updatedAt, zIndex, syncStatus, deletedAt',
        media: 'id, cardId, createdAt, syncStatus',
        settings: 'id',
      })
      .upgrade(async (tx) => {
        await tx
          .table('cards')
          .toCollection()
          .modify((card: StoredWallCardRecord) => {
            if (!card.syncStatus) card.syncStatus = 'pending';
            if (card.deletedAt === undefined) card.deletedAt = null;
          });
        await tx
          .table('media')
          .toCollection()
          .modify((m: StoredMediaRecord) => {
            if (!m.syncStatus) m.syncStatus = 'pending';
          });
      });
  }
}

export const db = new MySpaceDatabase();

export const DEFAULT_VAULT_SETTINGS: VaultSettingsRecord = {
  id: 'vault',
  isConfigured: false,
  autoEncryptNewCards: false,
  selectedInterests: [],
  cloudSyncEnabled: true,
  onboardingDismissed: false,
};

export async function ensureVaultSettings(): Promise<VaultSettingsRecord> {
  const existing = await db.settings.get('vault');
  if (existing) {
    // Migrate legacy field gracefully if present
    if (existing.cloudSyncEnabled === undefined) {
      const upgraded: VaultSettingsRecord = {
        ...DEFAULT_VAULT_SETTINGS,
        ...existing,
        cloudSyncEnabled: true,
      };
      await db.settings.put(upgraded);
      return upgraded;
    }
    return existing;
  }
  await db.settings.put(DEFAULT_VAULT_SETTINGS);
  return DEFAULT_VAULT_SETTINGS;
}

export async function serializeCardForStorage(
  card: AnyWallCard,
  vaultKey: CryptoKey | null
): Promise<StoredWallCardRecord> {
  const { isLockedView: _ignored, ...base } = card;

  if (card.isEncrypted) {
    if (!vaultKey) {
      throw new Error('Cannot save encrypted card while vault is locked.');
    }
    const encryptedData = await encryptJson(
      {
        title: card.title,
        payload: card.payload,
      },
      vaultKey
    );

    return {
      ...base,
      title: 'Private Card',
      payload: {},
      encryptedData,
      syncStatus: base.syncStatus ?? 'pending',
    };
  }

  return {
    ...base,
    encryptedData: undefined,
    syncStatus: base.syncStatus ?? 'pending',
  };
}

export async function hydrateCardFromStorage(
  record: StoredWallCardRecord,
  vaultKey: CryptoKey | null
): Promise<AnyWallCard> {
  if (record.isEncrypted && record.encryptedData) {
    if (!vaultKey) {
      return {
        ...record,
        title: 'Private Card',
        payload: getLockedStubPayload(record.type),
        isLockedView: true,
      } as AnyWallCard;
    }

    try {
      const decrypted = await decryptJson<{
        title: string;
        payload: AnyCardPayload;
      }>(record.encryptedData.cipher, record.encryptedData.iv, vaultKey);

      return {
        ...record,
        title: decrypted.title,
        payload: decrypted.payload,
        isLockedView: false,
      } as AnyWallCard;
    } catch {
      return {
        ...record,
        title: 'Private Card',
        payload: getLockedStubPayload(record.type),
        isLockedView: true,
      } as AnyWallCard;
    }
  }

  return {
    ...record,
    isLockedView: false,
  } as AnyWallCard;
}

function getLockedStubPayload(type: AnyWallCard['type']): AnyCardPayload {
  switch (type) {
    case 'note':
      return { content: '' };
    case 'checklist':
      return { items: [] };
    case 'streak':
      return { habitName: 'Private Habit', emoji: '🔒', history: {} };
    case 'photo':
      return { mediaId: '', caption: '', source: 'camera' };
    case 'voice':
      return { mediaId: '', durationSec: 0, transcript: '', mimeType: 'audio/webm' };
    case 'research':
      return { source: 'Other', body: '', highlights: [] };
  }
}

export async function saveMediaBlob(
  mediaId: string,
  cardId: string,
  blob: Blob,
  vaultKey: CryptoKey | null,
  encrypt: boolean
): Promise<void> {
  const mimeType = blob.type || 'application/octet-stream';
  if (encrypt) {
    if (!vaultKey) {
      throw new Error('Vault must be unlocked to save encrypted media.');
    }
    const rawBuffer = await blob.arrayBuffer();
    const { encryptedBytes, iv } = await encryptArrayBuffer(rawBuffer, vaultKey);
    await db.media.put({
      id: mediaId,
      cardId,
      mimeType,
      isEncrypted: true,
      encryptedBytes,
      iv,
      createdAt: Date.now(),
      syncStatus: 'pending',
    });
    return;
  }

  await db.media.put({
    id: mediaId,
    cardId,
    mimeType,
    isEncrypted: false,
    blob,
    createdAt: Date.now(),
    syncStatus: 'pending',
  });
}

export async function loadMediaBlob(
  mediaId: string,
  vaultKey: CryptoKey | null
): Promise<Blob | null> {
  if (!mediaId) return null;
  const record = await db.media.get(mediaId);
  if (!record) return null;

  if (record.isEncrypted) {
    if (!vaultKey || !record.encryptedBytes || !record.iv) {
      return null;
    }
    const decrypted = await decryptArrayBuffer(
      record.encryptedBytes,
      record.iv,
      vaultKey
    );
    return new Blob([decrypted], { type: record.mimeType });
  }

  return record.blob ?? null;
}

export async function toggleMediaEncryption(
  cardId: string,
  encrypt: boolean,
  vaultKey: CryptoKey
): Promise<void> {
  const mediaList = await db.media.where('cardId').equals(cardId).toArray();
  for (const record of mediaList) {
    if (encrypt && !record.isEncrypted && record.blob) {
      const buffer = await record.blob.arrayBuffer();
      const { encryptedBytes, iv } = await encryptArrayBuffer(buffer, vaultKey);
      await db.media.put({
        id: record.id,
        cardId: record.cardId,
        mimeType: record.mimeType,
        isEncrypted: true,
        encryptedBytes,
        iv,
        createdAt: record.createdAt,
        syncStatus: 'pending',
      });
    } else if (!encrypt && record.isEncrypted && record.encryptedBytes && record.iv) {
      const buffer = await decryptArrayBuffer(
        record.encryptedBytes,
        record.iv,
        vaultKey
      );
      await db.media.put({
        id: record.id,
        cardId: record.cardId,
        mimeType: record.mimeType,
        isEncrypted: false,
        blob: new Blob([buffer], { type: record.mimeType }),
        createdAt: record.createdAt,
        syncStatus: 'pending',
      });
    }
  }
}
