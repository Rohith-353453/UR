import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FileAudio,
  ImagePlus,
  Paperclip,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import type { AnyWallCard, ResearchSource } from '../../types/card';
import { createId } from '../../utils/cardDefaults';
import { compressImageToBlob } from '../../utils/mediaUtils';

interface CardDetailModalProps {
  card: AnyWallCard;
  loadMedia: (mediaId: string) => Promise<Blob | null>;
  onAttachMediaBlob: (
    cardId: string,
    mediaId: string,
    blob: Blob
  ) => Promise<void>;
  onRemoveMediaBlob: (mediaId: string) => Promise<void>;
  onSaveCard: (
    id: string,
    title: string,
    payload: AnyWallCard['payload']
  ) => Promise<void>;
  onClose: () => void;
}

const SOURCES: ResearchSource[] = [
  'Gemini',
  'ChatGPT',
  'Perplexity',
  'Claude',
  'Web',
  'Other',
];

export function CardDetailModal({
  card,
  loadMedia,
  onAttachMediaBlob,
  onRemoveMediaBlob,
  onSaveCard,
  onClose,
}: CardDetailModalProps) {
  const [title, setTitle] = useState(card.title);
  const [mediaUrl, setMediaUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const [noteContent, setNoteContent] = useState(
    card.type === 'note' ? card.payload.content : ''
  );
  const [noteTag, setNoteTag] = useState(
    card.type === 'note' ? card.payload.tag ?? '' : ''
  );
  const [photoCaption, setPhotoCaption] = useState(
    card.type === 'photo' ? card.payload.caption : ''
  );
  const [voiceTranscript, setVoiceTranscript] = useState(
    card.type === 'voice' ? card.payload.transcript : ''
  );
  const [researchBody, setResearchBody] = useState(
    card.type === 'research' ? card.payload.body : ''
  );
  const [researchSource, setResearchSource] = useState<ResearchSource>(
    card.type === 'research' ? card.payload.source : 'Gemini'
  );
  const [researchUrl, setResearchUrl] = useState(
    card.type === 'research' ? card.payload.sourceUrl ?? '' : ''
  );

  // Attachment state for Note / Research / replaced Photo
  const initialAttachmentId =
    card.type === 'note' || card.type === 'research'
      ? card.payload.attachmentMediaId
      : card.type === 'photo'
      ? card.payload.mediaId
      : undefined;

  const [activeMediaId, setActiveMediaId] = useState<string | undefined>(
    initialAttachmentId
  );
  const [attachmentMime, setAttachmentMime] = useState<string | undefined>(
    card.type === 'note' || card.type === 'research'
      ? card.payload.attachmentMimeType
      : undefined
  );
  const [attachmentName, setAttachmentName] = useState<string | undefined>(
    card.type === 'note' || card.type === 'research'
      ? card.payload.attachmentName
      : undefined
  );
  const [pendingBlob, setPendingBlob] = useState<Blob | null>(null);
  const [removedOldMediaId, setRemovedOldMediaId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (pendingBlob) {
      const url = URL.createObjectURL(pendingBlob);
      setMediaUrl(url);
      return () => URL.revokeObjectURL(url);
    }

    const targetId =
      card.type === 'voice' ? card.payload.mediaId : activeMediaId;
    if (!targetId) {
      setMediaUrl(null);
      return;
    }

    let active = true;
    let url: string | null = null;
    loadMedia(targetId).then((blob) => {
      if (!active || !blob) return;
      url = URL.createObjectURL(blob);
      setMediaUrl(url);
    });

    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [card, activeMediaId, pendingBlob, loadMedia]);

  const handleStoragePick = async (file: File) => {
    if (card.type === 'photo' && !file.type.startsWith('image/')) return;
    const processed = file.type.startsWith('image/')
      ? await compressImageToBlob(file, 1600, 0.85)
      : file;

    if (activeMediaId && activeMediaId === initialAttachmentId) {
      setRemovedOldMediaId(activeMediaId);
    }
    const nextMediaId = createId('att');
    setActiveMediaId(nextMediaId);
    setAttachmentMime(processed.type || file.type);
    setAttachmentName(file.name);
    setPendingBlob(processed);
  };

  const handleRemoveAttachment = () => {
    if (activeMediaId && activeMediaId === initialAttachmentId) {
      setRemovedOldMediaId(activeMediaId);
    }
    setActiveMediaId(undefined);
    setAttachmentMime(undefined);
    setAttachmentName(undefined);
    setPendingBlob(null);
  };

  const handleSave = async () => {
    if (pendingBlob && activeMediaId) {
      await onAttachMediaBlob(card.id, activeMediaId, pendingBlob);
    }
    if (removedOldMediaId) {
      await onRemoveMediaBlob(removedOldMediaId);
    }

    if (card.type === 'note') {
      await onSaveCard(card.id, title.trim() || 'Note', {
        content: noteContent,
        tag: noteTag.trim() || undefined,
        attachmentMediaId: activeMediaId,
        attachmentMimeType: attachmentMime,
        attachmentName,
      });
    } else if (card.type === 'photo') {
      await onSaveCard(card.id, title.trim() || 'Photo', {
        ...card.payload,
        mediaId: activeMediaId ?? card.payload.mediaId,
        source: pendingBlob ? 'gallery' : card.payload.source,
        caption: photoCaption.trim(),
      });
    } else if (card.type === 'voice') {
      await onSaveCard(card.id, title.trim() || 'Voice Memo', {
        ...card.payload,
        transcript: voiceTranscript.trim(),
      });
    } else if (card.type === 'research') {
      await onSaveCard(card.id, title.trim() || 'Research', {
        ...card.payload,
        source: researchSource,
        body: researchBody,
        sourceUrl: researchUrl.trim() || undefined,
        attachmentMediaId: activeMediaId,
        attachmentMimeType: attachmentMime,
        attachmentName,
      });
    }
    onClose();
  };

  const handleCopyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Ignore clipboard deny
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ y: 36, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 36, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="pb-safe flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-ui-border-strong bg-ui-card shadow-[6px_6px_0px_#000] sm:rounded-3xl"
      >
        <div className="flex items-center justify-between gap-3 border-b-2 border-black bg-[#FFDD3E] px-5 py-3.5">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="min-w-0 flex-1 bg-transparent text-base font-black text-black outline-none placeholder-black/50"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-2 border-black bg-black text-[#FFDD3E] hover:bg-[#1C1C17]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept={card.type === 'photo' ? 'image/*' : 'image/*,audio/*'}
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void handleStoragePick(file);
            e.target.value = '';
          }}
        />

        <div className="thin-scrollbar flex-1 space-y-4 overflow-y-auto p-5">
          {card.type === 'photo' && (
            <>
              <div className="overflow-hidden rounded-2xl border border-ui-border-strong bg-ui-inset">
                {mediaUrl ? (
                  <img
                    src={mediaUrl}
                    alt={photoCaption || title}
                    className="max-h-[55vh] w-full object-contain"
                  />
                ) : (
                  <div className="flex h-48 items-center justify-center text-xs text-ui-subtle">
                    Loading full resolution image...
                  </div>
                )}
              </div>
              <input
                type="text"
                value={photoCaption}
                onChange={(e) => setPhotoCaption(e.target.value)}
                placeholder="Add or edit photo caption..."
                className="h-11 w-full rounded-xl border border-ui-border-strong bg-ui-inset px-3.5 text-sm text-ui-text placeholder:text-ui-subtle outline-none focus:border-[#FFDD3E]"
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-ui-border-strong bg-ui-inset px-3.5 text-xs font-bold text-ui-text hover:border-black"
                >
                  <ImagePlus className="h-3.5 w-3.5 text-[#D9B418]" />
                  Replace from Storage
                </button>
                {mediaUrl && (
                  <a
                    href={mediaUrl}
                    download={`${title.replace(/[^a-z0-9]/gi, '_') || 'myspace-photo'}.jpg`}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-ui-border-strong bg-ui-inset px-3.5 text-xs font-bold text-ui-text hover:border-black"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Save Photo Copy
                  </a>
                )}
              </div>
            </>
          )}

          {card.type === 'voice' && (
            <>
              {mediaUrl && (
                <audio controls src={mediaUrl} className="w-full" />
              )}
              <div>
                <label className="mb-1.5 block text-xs font-black uppercase tracking-wider text-ui-muted">
                  Transcript / Memo Notes
                </label>
                <textarea
                  rows={5}
                  value={voiceTranscript}
                  onChange={(e) => setVoiceTranscript(e.target.value)}
                  placeholder="Write down key takeaways or transcript from this voice memo..."
                  className="w-full rounded-xl border border-ui-border-strong bg-ui-inset p-3.5 text-sm text-ui-text placeholder:text-ui-subtle outline-none focus:border-[#FFDD3E]"
                />
              </div>
            </>
          )}

          {card.type === 'note' && (
            <>
              <input
                type="text"
                value={noteTag}
                onChange={(e) => setNoteTag(e.target.value)}
                placeholder="Tag (optional)"
                className="h-10 w-full rounded-xl border border-ui-border-strong bg-ui-inset px-3.5 text-xs text-ui-text placeholder:text-ui-subtle outline-none focus:border-[#FFDD3E]"
              />
              <textarea
                rows={8}
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                className="w-full rounded-xl border border-ui-border-strong bg-ui-inset p-3.5 text-sm leading-relaxed text-ui-text outline-none focus:border-[#FFDD3E]"
              />
            </>
          )}

          {card.type === 'research' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {SOURCES.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setResearchSource(s)}
                      className={`rounded-full border px-3 py-1 text-[11px] font-bold transition ${
                        researchSource === s
                          ? 'border-black bg-[#FFDD3E] text-black'
                          : 'border-ui-border-strong bg-ui-inset text-ui-muted'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => void handleCopyText(researchBody)}
                  className="flex h-8 items-center gap-1.5 rounded-full border border-ui-border-strong bg-ui-inset px-3.5 text-xs font-bold text-ui-text hover:border-black"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-500" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy Text
                    </>
                  )}
                </button>
              </div>

              <textarea
                rows={9}
                value={researchBody}
                onChange={(e) => setResearchBody(e.target.value)}
                className="w-full rounded-xl border border-ui-border-strong bg-ui-inset p-4 text-sm leading-relaxed text-ui-text outline-none focus:border-[#FFDD3E]"
              />

              <div className="flex items-center gap-2">
                <input
                  type="url"
                  value={researchUrl}
                  onChange={(e) => setResearchUrl(e.target.value)}
                  placeholder="Source URL (optional)"
                  className="h-10 flex-1 rounded-xl border border-ui-border-strong bg-ui-inset px-3.5 text-xs text-ui-text placeholder:text-ui-subtle outline-none focus:border-[#FFDD3E]"
                />
                {researchUrl && (
                  <a
                    href={researchUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex h-10 items-center gap-1 rounded-full border border-ui-border-strong bg-ui-inset px-3.5 text-xs font-bold text-ui-text hover:border-black"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Open
                  </a>
                )}
              </div>
            </>
          )}

          {/* Storage Attachment Section for Note & Research Cards */}
          {(card.type === 'note' || card.type === 'research') && (
            <div className="rounded-2xl border border-ui-border bg-ui-inset p-3.5">
              {activeMediaId && mediaUrl ? (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-ui-text">
                      {attachmentName || 'Attached Media'}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="text-xs font-semibold text-ui-muted hover:text-ui-text"
                      >
                        Replace
                      </button>
                      <button
                        type="button"
                        onClick={handleRemoveAttachment}
                        className="flex items-center gap-1 text-xs font-semibold text-[#FF7849]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </button>
                    </div>
                  </div>
                  {attachmentMime?.startsWith('audio/') ? (
                    <div className="flex items-center gap-2">
                      <FileAudio className="h-4 w-4 shrink-0 text-[#D9B418]" />
                      <audio controls src={mediaUrl} className="w-full" />
                    </div>
                  ) : (
                    <img
                      src={mediaUrl}
                      alt={attachmentName || 'Attachment'}
                      className="max-h-56 w-full rounded-xl border border-ui-border bg-ui-card object-contain"
                    />
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex w-full items-center justify-center gap-2 py-1 text-xs font-bold text-ui-muted hover:text-ui-text"
                >
                  <Paperclip className="h-4 w-4 text-[#D9B418]" />
                  <span>Attach photo or audio from device storage</span>
                </button>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-ui-border px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-full border border-ui-border-strong bg-ui-inset px-5 text-xs font-bold text-ui-muted hover:text-ui-text"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void handleSave()}
            className="btn-block-yellow flex h-10 items-center gap-1.5 rounded-full px-5 text-xs"
          >
            <Save className="h-3.5 w-3.5" />
            Save Changes
          </button>
        </div>
      </motion.div>
    </div>
  );
}
