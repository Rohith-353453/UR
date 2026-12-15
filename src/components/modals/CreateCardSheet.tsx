import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  BookOpen,
  Camera,
  CheckSquare,
  Flame,
  Mic,
  Pin,
  StickyNote,
  X,
} from 'lucide-react';
import type {
  CardColor,
  CardType,
  ResearchSource,
} from '../../types/card';
import { createId } from '../../utils/cardDefaults';

export type CreatableTextCardType = 'note' | 'checklist' | 'streak' | 'research';

export interface CreateCardDraft {
  type: CreatableTextCardType;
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
}

interface CreateCardSheetProps {
  onClose: () => void;
  onCreate: (draft: CreateCardDraft) => void;
  onSwitchToCamera: () => void;
  onSwitchToVoice: () => void;
}

const CARD_TABS: Array<{
  type: CreatableTextCardType;
  label: string;
  icon: typeof StickyNote;
  defaultColor: CardColor;
}> = [
  { type: 'note', label: 'Note', icon: StickyNote, defaultColor: 'amber' },
  { type: 'checklist', label: 'Checklist', icon: CheckSquare, defaultColor: 'emerald' },
  { type: 'streak', label: 'Streak', icon: Flame, defaultColor: 'violet' },
  { type: 'research', label: 'Research', icon: BookOpen, defaultColor: 'indigo' },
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
  const [type, setType] = useState<CreatableTextCardType>('note');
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

  const handleSelectType = (next: CreatableTextCardType, defColor: CardColor) => {
    setType(next);
    setColor(defColor);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (type === 'note') {
      onCreate({
        type: 'note',
        title: title.trim() || 'Quick Note',
        color,
        isPinned,
        noteTag: noteTag.trim() || undefined,
        noteContent: noteContent.trim(),
      });
    } else if (type === 'checklist') {
      const lines = checklistText
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean);
      onCreate({
        type: 'checklist',
        title: title.trim() || 'Checklist',
        color,
        isPinned,
        checklistLines: lines.length > 0 ? lines : ['First item'],
      });
    } else if (type === 'streak') {
      const name = habitName.trim() || title.trim() || 'Daily Habit';
      onCreate({
        type: 'streak',
        title: title.trim() || name,
        color,
        isPinned,
        habitName: name,
        habitEmoji,
      });
    } else {
      onCreate({
        type: 'research',
        title: title.trim() || `${researchSource} Research`,
        color,
        isPinned,
        researchSource,
        researchBody: researchBody.trim(),
        researchUrl: researchUrl.trim() || undefined,
      });
    }
  };

  const _typeGuard: CardType = type;
  void _typeGuard;
  void createId;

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
        className="pb-safe w-full max-w-lg rounded-t-3xl border-2 border-[#FFDD3E] bg-[#12120F] p-5 shadow-[6px_6px_0px_#000000] sm:rounded-3xl"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-black uppercase tracking-tight text-[#FFDD3E]">
            Pin New Card
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-8 w-8 items-center justify-center rounded-xl border-2 border-[#2D2D25] bg-[#1B1B16] text-zinc-300 hover:border-[#FFDD3E] hover:text-[#FFDD3E]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Quick Hardware Capture Pills */}
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onSwitchToCamera}
            className="flex h-10 items-center justify-center gap-2 rounded-xl border-2 border-black bg-[#FAF7EB] text-xs font-black text-black shadow-[3px_3px_0px_#000] transition hover:bg-white active:translate-x-[1px] active:translate-y-[1px] active:shadow-none"
          >
            <Camera className="h-4 w-4" />
            Snap Photo
          </button>
          <button
            type="button"
            onClick={onSwitchToVoice}
            className="flex h-10 items-center justify-center gap-2 rounded-xl border-2 border-black bg-[#FF7849] text-xs font-black text-black shadow-[3px_3px_0px_#000] transition hover:bg-[#FF8C63] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none"
          >
            <Mic className="h-4 w-4" />
            Voice Memo
          </button>
        </div>

        {/* Text Card Type Selector */}
        <div className="mt-4 grid grid-cols-4 gap-1.5 rounded-xl border-2 border-[#2D2D25] bg-[#0B0B09] p-1">
          {CARD_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = type === tab.type;
            return (
              <button
                key={tab.type}
                type="button"
                onClick={() => handleSelectType(tab.type, tab.defaultColor)}
                className={`flex h-9 items-center justify-center gap-1.5 rounded-lg text-xs font-black transition ${
                  active
                    ? 'border border-black bg-[#FFDD3E] text-black shadow-[2px_2px_0px_#000]'
                    : 'text-zinc-400 hover:text-[#FFDD3E]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div>
            <label className="mb-1 block text-[11px] font-black uppercase tracking-wider text-zinc-400">
              Card Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                type === 'streak'
                  ? 'e.g., Morning Workout'
                  : type === 'research'
                  ? 'e.g., Gemini Notes on Quantum Computing'
                  : 'Give this card a title...'
              }
              className="h-11 w-full rounded-xl border-2 border-[#2D2D25] bg-[#0B0B09] px-3.5 text-sm text-[#FAF7EB] placeholder-zinc-500 outline-none focus:border-[#FFDD3E]"
            />
          </div>

          {type === 'note' && (
            <>
              <input
                type="text"
                value={noteTag}
                onChange={(e) => setNoteTag(e.target.value)}
                placeholder="Tag (optional, e.g. Diary, Idea)"
                className="h-10 w-full rounded-xl border-2 border-[#2D2D25] bg-[#0B0B09] px-3.5 text-xs text-[#FAF7EB] placeholder-zinc-500 outline-none focus:border-[#FFDD3E]"
              />
              <textarea
                rows={4}
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                placeholder="Write a reflection, journal entry, or quick thought..."
                className="w-full rounded-xl border-2 border-[#2D2D25] bg-[#0B0B09] p-3.5 text-sm text-[#FAF7EB] placeholder-zinc-500 outline-none focus:border-[#FFDD3E]"
              />
            </>
          )}

          {type === 'checklist' && (
            <div>
              <label className="mb-1 block text-[11px] font-black uppercase tracking-wider text-zinc-400">
                Items (one per line)
              </label>
              <textarea
                rows={4}
                value={checklistText}
                onChange={(e) => setChecklistText(e.target.value)}
                placeholder={'Finish physics lab report\nBuy headphones cable\nBackup notes'}
                className="w-full rounded-xl border-2 border-[#2D2D25] bg-[#0B0B09] p-3.5 text-sm text-[#FAF7EB] placeholder-zinc-500 outline-none focus:border-[#FFDD3E]"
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
                className="h-11 w-full rounded-xl border-2 border-[#2D2D25] bg-[#0B0B09] px-3.5 text-sm text-[#FAF7EB] placeholder-zinc-500 outline-none focus:border-[#FFDD3E]"
              />
              <div className="flex flex-wrap gap-2">
                {EMOJIS.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => setHabitEmoji(em)}
                    className={`flex h-10 w-10 items-center justify-center rounded-xl border-2 text-lg transition ${
                      habitEmoji === em
                        ? 'border-black bg-[#FFDD3E] shadow-[2px_2px_0px_#000]'
                        : 'border-[#2D2D25] bg-[#0B0B09]'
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
                    className={`rounded-lg border-2 px-3 py-1 text-xs font-bold transition ${
                      researchSource === src
                        ? 'border-black bg-[#FFDD3E] text-black shadow-[2px_2px_0px_#000]'
                        : 'border-[#2D2D25] bg-[#0B0B09] text-zinc-400'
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
                className="w-full rounded-xl border-2 border-[#2D2D25] bg-[#0B0B09] p-3.5 text-sm text-[#FAF7EB] placeholder-zinc-500 outline-none focus:border-[#FFDD3E]"
              />
              <input
                type="url"
                value={researchUrl}
                onChange={(e) => setResearchUrl(e.target.value)}
                placeholder="Source URL (optional)"
                className="h-10 w-full rounded-xl border-2 border-[#2D2D25] bg-[#0B0B09] px-3.5 text-xs text-[#FAF7EB] placeholder-zinc-500 outline-none focus:border-[#FFDD3E]"
              />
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
                  className={`h-6 w-6 rounded-md border-2 border-black ${COLOR_DOTS[c]} transition ${
                    color === c
                      ? 'ring-2 ring-[#FFDD3E] ring-offset-2 ring-offset-[#12120F] scale-110'
                      : 'opacity-65 hover:opacity-100'
                  }`}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={() => setIsPinned((v) => !v)}
              className={`flex h-9 items-center gap-1.5 rounded-xl border-2 px-3 text-xs font-bold transition ${
                isPinned
                  ? 'border-black bg-[#FFDD3E] text-black shadow-[2px_2px_0px_#000]'
                  : 'border-[#2D2D25] bg-[#0B0B09] text-zinc-400'
              }`}
            >
              <Pin className={`h-3.5 w-3.5 ${isPinned ? 'fill-current' : ''}`} />
              <span>Pin Widget</span>
            </button>
          </div>

          <button
            type="submit"
            className="btn-block-yellow mt-2 h-12 w-full rounded-xl text-sm uppercase tracking-wide"
          >
            Pin to MySpace Wall
          </button>
        </form>
      </motion.div>
    </div>
  );
}
