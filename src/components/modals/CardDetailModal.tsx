import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Copy, Download, ExternalLink, Save, X } from 'lucide-react';
import type { AnyWallCard, ResearchSource } from '../../types/card';

interface CardDetailModalProps {
  card: AnyWallCard;
  loadMedia: (mediaId: string) => Promise<Blob | null>;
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

  useEffect(() => {
    if (card.type !== 'photo' && card.type !== 'voice') return;
    let active = true;
    let url: string | null = null;
    const mediaId = card.payload.mediaId;

    loadMedia(mediaId).then((blob) => {
      if (!active || !blob) return;
      url = URL.createObjectURL(blob);
      setMediaUrl(url);
    });

    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [card, loadMedia]);

  const handleSave = async () => {
    if (card.type === 'note') {
      await onSaveCard(card.id, title.trim() || 'Note', {
        content: noteContent,
        tag: noteTag.trim() || undefined,
      });
    } else if (card.type === 'photo') {
      await onSaveCard(card.id, title.trim() || 'Photo', {
        ...card.payload,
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
        className="pb-safe flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border-2 border-[#FFDD3E] bg-[#12120F] shadow-[6px_6px_0px_#000] sm:rounded-3xl"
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

        <div className="thin-scrollbar flex-1 space-y-4 overflow-y-auto p-5">
          {card.type === 'photo' && (
            <>
              <div className="overflow-hidden rounded-2xl border-2 border-black bg-black">
                {mediaUrl ? (
                  <img
                    src={mediaUrl}
                    alt={photoCaption || title}
                    className="max-h-[55vh] w-full object-contain"
                  />
                ) : (
                  <div className="flex h-48 items-center justify-center text-xs text-zinc-500">
                    Loading full resolution image...
                  </div>
                )}
              </div>
              <input
                type="text"
                value={photoCaption}
                onChange={(e) => setPhotoCaption(e.target.value)}
                placeholder="Add or edit photo caption..."
                className="h-11 w-full rounded-xl border-2 border-[#2D2D25] bg-[#0B0B09] px-3.5 text-sm text-[#FAF7EB] placeholder-zinc-500 outline-none focus:border-[#FFDD3E]"
              />
              {mediaUrl && (
                <a
                  href={mediaUrl}
                  download={`${title.replace(/[^a-z0-9]/gi, '_') || 'myspace-photo'}.jpg`}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl border-2 border-[#2D2D25] bg-[#0B0B09] px-3.5 text-xs font-bold text-[#FFDD3E] hover:border-[#FFDD3E]"
                >
                  <Download className="h-3.5 w-3.5" />
                  Save Photo Copy
                </a>
              )}
            </>
          )}

          {card.type === 'voice' && (
            <>
              {mediaUrl && (
                <audio controls src={mediaUrl} className="w-full" />
              )}
              <div>
                <label className="mb-1.5 block text-xs font-black uppercase tracking-wider text-zinc-400">
                  Transcript / Memo Notes
                </label>
                <textarea
                  rows={5}
                  value={voiceTranscript}
                  onChange={(e) => setVoiceTranscript(e.target.value)}
                  placeholder="Write down key takeaways or transcript from this voice memo..."
                  className="w-full rounded-xl border-2 border-[#2D2D25] bg-[#0B0B09] p-3.5 text-sm text-[#FAF7EB] placeholder-zinc-500 outline-none focus:border-[#FFDD3E]"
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
                className="h-10 w-full rounded-xl border-2 border-[#2D2D25] bg-[#0B0B09] px-3.5 text-xs text-[#FAF7EB] placeholder-zinc-500 outline-none focus:border-[#FFDD3E]"
              />
              <textarea
                rows={9}
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                className="w-full rounded-xl border-2 border-[#2D2D25] bg-[#0B0B09] p-3.5 text-sm leading-relaxed text-[#FAF7EB] outline-none focus:border-[#FFDD3E]"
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
                      className={`rounded-lg border-2 px-2.5 py-1 text-[11px] font-bold ${
                        researchSource === s
                          ? 'border-black bg-[#FFDD3E] text-black shadow-[2px_2px_0px_#000]'
                          : 'border-[#2D2D25] bg-[#0B0B09] text-zinc-400'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => void handleCopyText(researchBody)}
                  className="flex h-8 items-center gap-1.5 rounded-lg border-2 border-[#2D2D25] bg-[#0B0B09] px-3 text-xs font-bold text-[#FAF7EB] hover:border-[#FFDD3E] hover:text-[#FFDD3E]"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#FFDD3E]" />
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
                rows={11}
                value={researchBody}
                onChange={(e) => setResearchBody(e.target.value)}
                className="w-full rounded-xl border-2 border-[#2D2D25] bg-[#0B0B09] p-4 text-sm leading-relaxed text-[#FAF7EB] outline-none focus:border-[#FFDD3E]"
              />

              <div className="flex items-center gap-2">
                <input
                  type="url"
                  value={researchUrl}
                  onChange={(e) => setResearchUrl(e.target.value)}
                  placeholder="Source URL (optional)"
                  className="h-10 flex-1 rounded-xl border-2 border-[#2D2D25] bg-[#0B0B09] px-3.5 text-xs text-[#FAF7EB] placeholder-zinc-500 outline-none focus:border-[#FFDD3E]"
                />
                {researchUrl && (
                  <a
                    href={researchUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex h-10 items-center gap-1 rounded-xl border-2 border-[#2D2D25] bg-[#0B0B09] px-3 text-xs font-bold text-[#FFDD3E] hover:border-[#FFDD3E]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Open
                  </a>
                )}
              </div>
            </>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 border-t-2 border-[#2D2D25] px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-xl border-2 border-[#2D2D25] bg-[#0B0B09] px-4 text-xs font-bold text-zinc-300 hover:border-[#FFDD3E]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void handleSave()}
            className="btn-block-yellow flex h-10 items-center gap-1.5 rounded-xl px-5 text-xs uppercase tracking-wide"
          >
            <Save className="h-3.5 w-3.5" />
            Save Changes
          </button>
        </div>
      </motion.div>
    </div>
  );
}
