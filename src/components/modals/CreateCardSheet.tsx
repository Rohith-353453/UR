import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  BookOpen,
  Camera,
  CheckSquare,
  FileAudio,
  Flame,
  ImagePlus,
  Mic,
  Paperclip,
  Pin,
  StickyNote,
  Trash2,
  X,
} from 'lucide-react';
import type { CardColor, ResearchSource } from '../../types/card';
import { compressImageToBlob } from '../../utils/mediaUtils';
import { GlassPillTabs } from '../common/GlassPillTabs';

export type CreatableCardDraftType =
  | 'note'
  | 'checklist'
  | 'streak'
  | 'research'
  | 'media';

export interface AttachedStorageMedia {
  blob: Blob;
  kind: 'image' | 'audio';
  fileName: string;
  mimeType: string;
  durationSec?: number;
}

export interface CreateCardDraft {
  type: CreatableCardDraftType;
  title: string;
  color: CardColor;
  isPinned: boolean;
  noteContent?: string;
  noteTag?: string;
  checklistLines?: string[];
  habitName?: string;
  habitEmoji?: string;
  researchSource?: ResearchSource;
  researchBody?: string;
  researchUrl?: string;
  attachedMedia?: AttachedStorageMedia;
}

interface CreateCardSheetProps {
  onClose: () => void;
  onCreate: (draft: CreateCardDraft) => Promise<void> | void;
  onSwitchToCamera: () => void;
  onSwitchToVoice: () => void;
}

const CARD_TABS: Array<{
  type: CreatableCardDraftType;
  label: string;
  icon: typeof StickyNote;
  defaultColor: CardColor;
}> = [
  { type: 'note', label: 'Note', icon: StickyNote, defaultColor: 'amber' },
  { type: 'checklist', label: 'Tasks', icon: CheckSquare, defaultColor: 'emerald' },
  { type: 'streak', label: 'Streak', icon: Flame, defaultColor: 'violet' },
  { type: 'research', label: 'Research', icon: BookOpen, defaultColor: 'indigo' },
  { type: 'media', label: 'Media', icon: ImagePlus, defaultColor: 'sky' },
];

const COLORS: CardColor[] = [
  'amber',
  'indigo',
  'emerald',
  'rose',
  'sky',
  'slate',
];

const COLOR_DOTS: Record<CardColor, string> = {
  amber: 'bg-[#FFDD3E]',
  indigo: 'bg-[#FDD34D]',
  violet: 'bg-[#FFDD3E]',
  emerald: 'bg-[#4ADE80]',
  rose: 'bg-[#FF7849]',
  sky: 'bg-[#FAF7EB]',
  slate: 'bg-[#20201A]',
};

const EMOJIS = ['🔥', '💪', '📚', '💧', '🧠', '🏃', '🧘', '✨'];
const SOURCES: ResearchSource[] = [
  'Gemini',
  'ChatGPT',
  'Perplexity',
  'Claude',
  'Web',
  'Other',
];

export function CreateCardSheet({
  onClose,
  onCreate,
  onSwitchToCamera,
  onSwitchToVoice,
}: CreateCardSheetProps) {
  const [type, setType] = useState<CreatableCardDraftType>('note');
  const [title, setTitle] = useState('');
  const [color, setColor] = useState<CardColor>('amber');
  const [isPinned, setIsPinned] = useState(false);

  const [noteTag, setNoteTag] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [checklistText, setChecklistText] = useState('');
  const [habitName, setHabitName] = useState('');
  const [habitEmoji, setHabitEmoji] = useState('🔥');
  const [researchSource, setResearchSource] = useState<ResearchSource>('Gemini');
  const [researchBody, setResearchBody] = useState('');
  const [researchUrl, setResearchUrl] = useState('');

  // Storage media attachment state (used in Media tab AND optionally on Note / Research)
  const [attachedMedia, setAttachedMedia] = useState<AttachedStorageMedia | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [mediaCaption, setMediaCaption] = useState('');
  const [isReadingFile, setIsReadingFile] = useState(false);

  const storageInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!attachedMedia) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(attachedMedia.blob);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [attachedMedia]);

  const handleSelectType = (next: CreatableCardDraftType, defColor: CardColor) => {
    setType(next);
    setColor(defColor);
  };

  const handlePickStorageFile = async (file: File) => {
    setIsReadingFile(true);
    try {
      const cleanName = file.name.replace(/\.[^.]+$/, '') || 'Attached Media';
      if (file.type.startsWith('image/')) {
        const compressed = await compressImageToBlob(file, 1600, 0.85);
        setAttachedMedia({
          blob: compressed,
          kind: 'image',
          fileName: file.name,
          mimeType: compressed.type || 'image/jpeg',
        });
        setTitle((prev) => prev || cleanName);
      } else if (file.type.startsWith('audio/')) {
        const tempUrl = URL.createObjectURL(file);
        const durationSec = await new Promise<number>((resolve) => {
          const audio = new Audio(tempUrl);
          audio.onloadedmetadata = () =>
            resolve(Number.isFinite(audio.duration) ? Math.round(audio.duration) : 0);
          audio.onerror = () => resolve(0);
        });
        URL.revokeObjectURL(tempUrl);

        setAttachedMedia({
          blob: file,
          kind: 'audio',
          fileName: file.name,
          mimeType: file.type || 'audio/mpeg',
          durationSec,
        });
        setTitle((prev) => prev || cleanName);
      }
    } finally {
      setIsReadingFile(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (type === 'media') {
      if (!attachedMedia) {
        storageInputRef.current?.click();
        return;
      }
      await onCreate({
        type: 'media',
        title: title.trim() || attachedMedia.fileName.replace(/\.[^.]+$/, ''),
        color,
        isPinned,
        noteContent: mediaCaption.trim(),
        attachedMedia,
      });
      return;
    }

    if (type === 'note') {
      await onCreate({
        type: 'note',
        title: title.trim() || 'Quick Note',
        color,
        isPinned,
        noteTag: noteTag.trim() || undefined,
        noteContent: noteContent.trim(),
        attachedMedia: attachedMedia ?? undefined,
      });
    } else if (type === 'checklist') {
      const lines = checklistText
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean);
      await onCreate({
        type: 'checklist',
        title: title.trim() || 'Checklist',
        color,
        isPinned,
        checklistLines: lines.length > 0 ? lines : ['First item'],
      });
    } else if (type === 'streak') {
      const name = habitName.trim() || title.trim() || 'Daily Habit';
      await onCreate({
        type: 'streak',
        title: title.trim() || name,
        color,
        isPinned,
        habitName: name,
        habitEmoji,
      });
    } else {
      await onCreate({
        type: 'research',
        title: title.trim() || `${researchSource} Research`,
        color,
        isPinned,
        researchSource,
        researchBody: researchBody.trim(),
        researchUrl: researchUrl.trim() || undefined,
        attachedMedia: attachedMedia ?? undefined,
      });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ y: '100%', opacity: 0.5 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: '100%', opacity: 0 }}
        transition={{ type: 'spring', stiffness: 360, damping: 32 }}
        onClick={(e) => e.stopPropagation()}
        className="pb-safe flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-ui-border-strong bg-ui-card p-5 shadow-[6px_6px_0px_#000000] sm:rounded-3xl"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-black tracking-tight text-ui-text">
            Pin New Card
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-ui-border bg-ui-inset text-ui-muted hover:text-ui-text"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Quick Hardware + Storage Pill Capsules */}
        <div className="mt-3 grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={onSwitchToCamera}
            className="flex h-10 items-center justify-center gap-1.5 rounded-full border border-ui-border-strong bg-ui-inset text-xs font-bold text-ui-text transition hover:border-black"
          >
            <Camera className="h-3.5 w-3.5 text-[#D9B418]" />
            <span>Camera</span>
          </button>
          <button
            type="button"
            onClick={onSwitchToVoice}
            className="flex h-10 items-center justify-center gap-1.5 rounded-full border border-ui-border-strong bg-ui-inset text-xs font-bold text-ui-text transition hover:border-black"
          >
            <Mic className="h-3.5 w-3.5 text-[#FF7849]" />
            <span>Voice</span>
          </button>
          <button
            type="button"
            onClick={() => {
              handleSelectType('media', 'sky');
              storageInputRef.current?.click();
            }}
            className="flex h-10 items-center justify-center gap-1.5 rounded-full border-2 border-black bg-[#FFDD3E] text-xs font-black text-black shadow-[2px_2px_0px_#000] transition hover:bg-[#FDD34D]"
          >
            <ImagePlus className="h-3.5 w-3.5" />
            <span>Storage</span>
          </button>
        </div>

        {/* Hidden Device Storage File Picker */}
        <input
          ref={storageInputRef}
          type="file"
          accept="image/*,audio/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void handlePickStorageFile(file);
            e.target.value = '';
          }}
        />

        {/* Liquid-Glass Lens Pill Tabs */}
        <div className="mt-4 overflow-x-auto thin-scrollbar">
          <GlassPillTabs
            ariaLabel="Card type"
            fullWidth
            size="sm"
            value={type}
            onChange={(next) => {
              const found = CARD_TABS.find((t) => t.type === next);
              handleSelectType(next, found?.defaultColor ?? 'amber');
            }}
            options={CARD_TABS.map((tab) => {
              const Icon = tab.icon;
              return {
                value: tab.type,
                label: tab.label,
                icon: <Icon className="h-3.5 w-3.5" />,
              };
            })}
          />
        </div>

        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="thin-scrollbar mt-4 flex-1 space-y-3 overflow-y-auto pr-0.5"
        >
          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-ui-muted">
              Card Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                type === 'streak'
                  ? 'e.g., Morning Workout'
                  : type === 'media'
                  ? 'e.g., Lecture Whiteboard / Saved Diagram'
                  : type === 'research'
                  ? 'e.g., Gemini Notes on Quantum Computing'
                  : 'Give this card a title...'
              }
              className="h-11 w-full rounded-xl border border-ui-border-strong bg-ui-inset px-3.5 text-sm text-ui-text placeholder:text-ui-subtle outline-none focus:border-[#FFDD3E]"
            />
          </div>

          {type === 'media' && (
            <div className="space-y-3">
              {attachedMedia && previewUrl ? (
                <div className="rounded-2xl border border-ui-border-strong bg-ui-inset p-3">
                  {attachedMedia.kind === 'image' ? (
                    <img
                      src={previewUrl}
                      alt={attachedMedia.fileName}
                      className="max-h-48 w-full rounded-xl object-contain bg-ui-card"
                    />
                  ) : (
                    <div className="space-y-2 py-2">
                      <div className="flex items-center gap-2 text-xs font-bold text-ui-text">
                        <FileAudio className="h-4 w-4 text-[#D9B418]" />
                        <span className="truncate">{attachedMedia.fileName}</span>
                      </div>
                      <audio controls src={previewUrl} className="w-full" />
                    </div>
                  )}
                  <div className="mt-2.5 flex items-center justify-between text-[11px] text-ui-muted">
                    <span className="truncate">{attachedMedia.fileName}</span>
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => storageInputRef.current?.click()}
                        className="font-bold text-ui-text underline"
                      >
                        Change
                      </button>
                      <button
                        type="button"
                        onClick={() => setAttachedMedia(null)}
                        className="font-bold text-[#FF7849] hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => storageInputRef.current?.click()}
                  className="flex w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-ui-border-strong bg-ui-inset px-4 py-8 text-center transition hover:border-black"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-black bg-[#FFDD3E] text-black">
                    <ImagePlus className="h-5 w-5" />
                  </div>
                  <p className="text-xs font-bold text-ui-text">
                    {isReadingFile
                      ? 'Preparing media...'
                      : 'Choose Photo or Audio from Storage'}
                  </p>
                  <p className="text-[11px] text-ui-muted">
                    Attach screenshots, gallery photos, or saved audio files
                    without using the camera
                  </p>
                </button>
              )}

              <input
                type="text"
                value={mediaCaption}
                onChange={(e) => setMediaCaption(e.target.value)}
                placeholder="Caption or note (optional)"
                className="h-10 w-full rounded-xl border border-ui-border-strong bg-ui-inset px-3.5 text-xs text-ui-text placeholder:text-ui-subtle outline-none focus:border-[#FFDD3E]"
              />
            </div>
          )}

          {type === 'note' && (
            <>
              <input
                type="text"
                value={noteTag}
                onChange={(e) => setNoteTag(e.target.value)}
                placeholder="Tag (optional, e.g. Diary, Idea)"
                className="h-10 w-full rounded-xl border border-ui-border-strong bg-ui-inset px-3.5 text-xs text-ui-text placeholder:text-ui-subtle outline-none focus:border-[#FFDD3E]"
              />
              <textarea
                rows={4}
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                placeholder="Write a reflection, journal entry, or quick thought..."
                className="w-full rounded-xl border border-ui-border-strong bg-ui-inset p-3.5 text-sm text-ui-text placeholder:text-ui-subtle outline-none focus:border-[#FFDD3E]"
              />
            </>
          )}

          {type === 'checklist' && (
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-ui-muted">
                Items (one per line)
              </label>
              <textarea
                rows={4}
                value={checklistText}
                onChange={(e) => setChecklistText(e.target.value)}
                placeholder={'Finish physics lab report\nBuy headphones cable\nBackup notes'}
                className="w-full rounded-xl border border-ui-border-strong bg-ui-inset p-3.5 text-sm text-ui-text placeholder:text-ui-subtle outline-none focus:border-[#FFDD3E]"
              />
            </div>
          )}

          {type === 'streak' && (
            <div className="space-y-3">
              <input
                type="text"
                value={habitName}
                onChange={(e) => setHabitName(e.target.value)}
                placeholder="Habit name (e.g., Read 20 pages daily)"
                className="h-11 w-full rounded-xl border border-ui-border-strong bg-ui-inset px-3.5 text-sm text-ui-text placeholder:text-ui-subtle outline-none focus:border-[#FFDD3E]"
              />
              <div className="flex flex-wrap gap-2">
                {EMOJIS.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => setHabitEmoji(em)}
                    className={`flex h-10 w-10 items-center justify-center rounded-xl border text-lg transition ${
                      habitEmoji === em
                        ? 'border-black bg-[#FFDD3E] shadow-[2px_2px_0px_#000]'
                        : 'border-ui-border-strong bg-ui-inset'
                    }`}
                  >
                    {em}
                  </button>
                ))}
              </div>
            </div>
          )}

          {type === 'research' && (
            <div className="space-y-2.5">
              <div className="flex flex-wrap gap-1.5">
                {SOURCES.map((src) => (
                  <button
                    key={src}
                    type="button"
                    onClick={() => setResearchSource(src)}
                    className={`rounded-full border px-3 py-1 text-xs font-bold transition ${
                      researchSource === src
                        ? 'border-black bg-[#FFDD3E] text-black'
                        : 'border-ui-border-strong bg-ui-inset text-ui-muted'
                    }`}
                  >
                    {src}
                  </button>
                ))}
              </div>
              <textarea
                rows={4}
                value={researchBody}
                onChange={(e) => setResearchBody(e.target.value)}
                placeholder="Paste long explanation, prompts, or key insights from ChatGPT or Gemini..."
                className="w-full rounded-xl border border-ui-border-strong bg-ui-inset p-3.5 text-sm text-ui-text placeholder:text-ui-subtle outline-none focus:border-[#FFDD3E]"
              />
              <input
                type="url"
                value={researchUrl}
                onChange={(e) => setResearchUrl(e.target.value)}
                placeholder="Source URL (optional)"
                className="h-10 w-full rounded-xl border border-ui-border-strong bg-ui-inset px-3.5 text-xs text-ui-text placeholder:text-ui-subtle outline-none focus:border-[#FFDD3E]"
              />
            </div>
          )}

          {/* Optional Media Attachment on Note or Research Cards */}
          {(type === 'note' || type === 'research') && (
            <div className="rounded-xl border border-ui-border bg-ui-inset p-2.5">
              {attachedMedia && previewUrl ? (
                <div className="flex items-center gap-3">
                  {attachedMedia.kind === 'image' ? (
                    <img
                      src={previewUrl}
                      alt={attachedMedia.fileName}
                      className="h-12 w-12 shrink-0 rounded-lg border border-ui-border object-cover"
                    />
                  ) : (
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-ui-card text-[#D9B418]">
                      <FileAudio className="h-5 w-5" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-ui-text">
                      {attachedMedia.fileName}
                    </p>
                    <p className="text-[10px] text-ui-subtle">
                      Attached from storage
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAttachedMedia(null)}
                    aria-label="Remove attachment"
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-ui-muted hover:text-[#FF7849]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => storageInputRef.current?.click()}
                  className="flex w-full items-center justify-center gap-2 py-1 text-xs font-semibold text-ui-muted hover:text-ui-text"
                >
                  <Paperclip className="h-3.5 w-3.5" />
                  <span>Attach photo or audio from storage (optional)</span>
                </button>
              )}
            </div>
          )}

          {/* Header color + Pin to Home Widgets */}
          <div className="flex items-center justify-between gap-2 pt-1">
            <div className="flex items-center gap-2">
              {COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  aria-label={`Color ${c}`}
                  className={`h-6 w-6 rounded-md border border-black ${COLOR_DOTS[c]} transition ${
                    color === c
                      ? 'ring-2 ring-[#FFDD3E] ring-offset-2 ring-offset-ui-card scale-110'
                      : 'opacity-65 hover:opacity-100'
                  }`}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={() => setIsPinned((v) => !v)}
              className={`flex h-9 items-center gap-1.5 rounded-full border px-4 text-xs font-bold transition ${
                isPinned
                  ? 'border-black bg-[#FFDD3E] text-black'
                  : 'border-ui-border-strong bg-ui-inset text-ui-muted'
              }`}
            >
              <Pin className={`h-3.5 w-3.5 ${isPinned ? 'fill-current' : ''}`} />
              <span>Pin Widget</span>
            </button>
          </div>

          <button
            type="submit"
            disabled={isReadingFile}
            className="btn-block-yellow mt-2 h-12 w-full rounded-full text-sm disabled:opacity-50"
          >
            {type === 'media' && !attachedMedia
              ? 'Select Media from Storage'
              : 'Pin to MySpace Wall'}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
