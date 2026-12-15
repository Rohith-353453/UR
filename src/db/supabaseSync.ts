import { supabase } from '../lib/supabase';
import type {
  AnyCardPayload,
  CardColor,
  CardType,
  EncryptedBlobPayload,
  PhotoPayload,
  StoredWallCardRecord,
  VoicePayload,
} from '../types/card';
import { db } from './myspaceDb';

const MEDIA_BUCKET = 'myspace-media';

interface RemoteCardRow {
  id: string;
  user_id: string;
  type: CardType;
  title: string;
  x: number;
  y: number;
  width: number;
  height: number;
  z_index: number;
  is_pinned: boolean;
  is_position_locked: boolean;
  is_encrypted: boolean;
  color: CardColor;
  payload: AnyCardPayload | Record<string, never>;
  encrypted_data: EncryptedBlobPayload | null;
  created_at: number;
  updated_at: number;
  deleted_at: number | null;
}

function toRemoteRow(
  record: StoredWallCardRecord,
  userId: string
): RemoteCardRow {
  return {
    id: record.id,
    user_id: userId,
    type: record.type,
    title: record.title,
    x: record.x,
    y: record.y,
    width: record.width,
    height: record.height,
    z_index: record.zIndex,
    is_pinned: record.isPinned,
    is_position_locked: record.isPositionLocked,
    is_encrypted: record.isEncrypted,
    color: record.color,
    payload: record.payload,
    encrypted_data: record.encryptedData ?? null,
    created_at: record.createdAt,
    updated_at: record.updatedAt,
    deleted_at: record.deletedAt ?? null,
  };
}

function fromRemoteRow(row: RemoteCardRow): StoredWallCardRecord {
  return {
    id: row.id,
    userId: row.user_id,
    type: row.type,
    title: row.title,
    x: row.x,
    y: row.y,
    width: row.width,
    height: row.height,
    zIndex: row.z_index,
    isPinned: row.is_pinned,
    isPositionLocked: row.is_position_locked,
    isEncrypted: row.is_encrypted,
    color: row.color,
    payload: row.payload,
    encryptedData: row.encrypted_data ?? undefined,
    createdAt: Number(row.created_at),
    updatedAt: Number(row.updated_at),
    deletedAt: row.deleted_at ? Number(row.deleted_at) : null,
    syncStatus: 'synced',
  };
}

async function uploadMediaIfNeeded(cardId: string, userId: string): Promise<void> {
  if (!supabase) return;
  const mediaItems = await db.media.where('cardId').equals(cardId).toArray();

  for (const item of mediaItems) {
    if (item.syncStatus === 'synced') continue;

    // Upload raw blob or encrypted binary envelope (note: plaintext/encrypted bytes stay isolated per-user via Storage RLS)
    const uploadBody = item.isEncrypted && item.encryptedBytes
      ? new Blob([item.encryptedBytes], { type: 'application/octet-stream' })
      : item.blob;

    if (!uploadBody) continue;

    const path = `${userId}/${item.id}`;
    const { error } = await supabase.storage
      .from(MEDIA_BUCKET)
      .upload(path, uploadBody, {
        upsert: true,
        contentType: item.isEncrypted ? 'application/octet-stream' : item.mimeType,
      });

    if (!error) {
      await db.media.update(item.id, { syncStatus: 'synced' });
    }
  }
}

export async function downloadRemoteMediaIfMissing(
  mediaId: string,
  cardId: string,
  userId: string,
  mimeType = 'application/octet-stream'
): Promise<void> {
  if (!supabase || !mediaId) return;
  const existing = await db.media.get(mediaId);
  if (existing?.blob || existing?.encryptedBytes) return;

  const path = `${userId}/${mediaId}`;
  const { data, error } = await supabase.storage
    .from(MEDIA_BUCKET)
    .download(path);

  if (error || !data) return;

  await db.media.put({
    id: mediaId,
    cardId,
    mimeType: data.type || mimeType,
    isEncrypted: false,
    blob: data,
    createdAt: Date.now(),
    syncStatus: 'synced',
  });
}

/**
 * Bidirectional offline-first sync:
 * 1. Pushes pending local mutations & soft-delete tombstones to Supabase.
 * 2. Pulls remote cards from Supabase and reconciles via Last-Write-Wins (`updatedAt`).
 */
export async function syncWithSupabase(userId: string): Promise<{
  pushed: number;
  pulled: number;
}> {
  if (!supabase) {
    throw new Error('Supabase client is not configured.');
  }

  let pushed = 0;
  let pulled = 0;

  // 1. Push pending local changes (including guest cards created before login)
  const localCards = await db.cards.toArray();
  const pendingCards = localCards.filter(
    (c) => c.syncStatus !== 'synced' || c.deletedAt != null || !c.userId
  );

  for (const local of pendingCards) {
    if (local.deletedAt) {
      // Remove any attached/primary media stored for this card
      const payloadWithMedia = local.payload as Partial<
        PhotoPayload & VoicePayload & { attachmentMediaId?: string }
      >;
      const mediaIds = [
        payloadWithMedia?.mediaId,
        payloadWithMedia?.attachmentMediaId,
      ].filter((id): id is string => Boolean(id));
      if (mediaIds.length > 0) {
        await supabase.storage
          .from(MEDIA_BUCKET)
          .remove(mediaIds.map((id) => `${userId}/${id}`));
      }
      const { error } = await supabase
        .from('cards')
        .delete()
        .eq('id', local.id)
        .eq('user_id', userId);

      if (!error) {
        await db.transaction('rw', db.cards, db.media, async () => {
          await db.media.where('cardId').equals(local.id).delete();
          await db.cards.delete(local.id);
        });
        pushed += 1;
      }
      continue;
    }

    const payloadMedia = local.payload as Partial<
      PhotoPayload & VoicePayload & { attachmentMediaId?: string }
    >;
    if (
      local.type === 'photo' ||
      local.type === 'voice' ||
      Boolean(payloadMedia?.attachmentMediaId)
    ) {
      await uploadMediaIfNeeded(local.id, userId);
    }

    const row = toRemoteRow(local, userId);
    const { error } = await supabase.from('cards').upsert(row, {
      onConflict: 'id',
    });

    if (error) {
      await db.cards.update(local.id, { syncStatus: 'error' });
      throw new Error(error.message);
    }

    await db.cards.update(local.id, {
      userId,
      syncStatus: 'synced',
    });
    pushed += 1;
  }

  // 2. Pull remote cards for this user
  const { data: remoteRows, error: pullErr } = await supabase
    .from('cards')
    .select('*')
    .eq('user_id', userId)
    .is('deleted_at', null);

  if (pullErr) {
    throw new Error(pullErr.message);
  }

  const latestLocalMap = new Map(
    (await db.cards.toArray()).map((c) => [c.id, c])
  );

  for (const row of (remoteRows ?? []) as RemoteCardRow[]) {
    const incoming = fromRemoteRow(row);
    const existing = latestLocalMap.get(incoming.id);

    if (!existing) {
      await db.cards.put(incoming);
      pulled += 1;
    } else if (
      incoming.updatedAt > existing.updatedAt &&
      existing.syncStatus !== 'pending'
    ) {
      await db.cards.put(incoming);
      pulled += 1;
    }
  }

  return { pushed, pulled };
}
