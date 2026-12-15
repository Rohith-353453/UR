import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  BookOpen,
  CheckSquare,
  ClipboardPaste,
  Pin,
  StickyNote,
  X,
} from 'lucide-react';
import type { ResearchSource } from '../../types/card';
import { parsePastedContent } from '../../utils/cardDefaults';

interface PasteImportModalProps {
  initialText?: string;
  onClose: () => void;
  onImport: (opts: {
    type: 'research' | 'checklist' | 'note';
    title: string;
    body: string;
    source: ResearchSource;
    highlights: string[];
    checklistLines: string[];
    sourceUrl?: string;
    isPinned: boolean;
  }) => void;
}

const SOURCES: ResearchSource[] = [
  'Gemini',
  'ChatGPT',
  'Perplexity',
  'Claude',
  'Web',
  'Other',
];

export function PasteImportModal({
  initialText = '',
  onClose,
  onImport,
}: PasteImportModalProps) {
  const [rawText, setRawText] = useState(initialText);
  const [targetType, setTargetType] = useState<'research' | 'checklist' | 'note'>('research');
  const [title, setTitle] = useState('');
  const [source, setSource] = useState<ResearchSource>('Gemini');
  const [isPinned, setIsPinned] = useState(true);

  useEffect(() => {
    if (!rawText.trim()) return;
    const parsed = parsePastedContent(rawText);
    setTargetType(parsed.suggestedType);
    setTitle((prev) => prev || parsed.title);
    setSource(parsed.source);
  }, [rawText]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rawText.trim()) return;
    const parsed = parsePastedContent(rawText);
    onImport({
      type: targetType,
      title: title.trim() || parsed.title,
      body: rawText.trim(),
      source,
      highlights: parsed.highlights,
      checklistLines:
        parsed.checklistLines.length > 0
          ? parsed.checklistLines
          : rawText
              .split(/\r?\n/)
              .map((s) => s.trim())
              .filter(Boolean),
      sourceUrl: parsed.sourceUrl,
      isPinned,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', stiffness: 360, damping: 32 }}
        onClick={(e) => e.stopPropagation()}
        className="pb-safe w-full max-w-lg rounded-t-3xl border-2 border-[#FFDD3E] bg-[#12120F] p-5 shadow-[6px_6px_0px_#000] sm:rounded-3xl"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ClipboardPaste className="h-[18px] w-[18px] text-[#FFDD3E]" />
            <h2 className="text-base font-black uppercase tracking-tight text-[#FFDD3E]">
              Import Clipboard / Share
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-8 w-8 items-center justify-center rounded-xl border-2 border-[#2D2D25] bg-[#1B1B16] text-zinc-300 hover:border-[#FFDD3E] hover:text-[#FFDD3E]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <textarea
            rows={6}
            autoFocus={!initialText}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder="Paste text or links copied from ChatGPT, Gemini, Chrome, or Notes..."
            className="w-full rounded-xl border-2 border-[#2D2D25] bg-[#0B0B09] p-3.5 text-xs leading-relaxed text-[#FAF7EB] placeholder-zinc-500 outline-none focus:border-[#FFDD3E]"
          />

          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Card title (auto-detected from first line)"
            className="h-10 w-full rounded-xl border-2 border-[#2D2D25] bg-[#0B0B09] px-3.5 text-xs text-[#FAF7EB] placeholder-zinc-500 outline-none focus:border-[#FFDD3E]"
          />

          {/* Card Type Switcher */}
          <div className="grid grid-cols-3 gap-1.5 rounded-xl border-2 border-[#2D2D25] bg-[#0B0B09] p-1">
            <button
              type="button"
              onClick={() => setTargetType('research')}
              className={`flex h-9 items-center justify-center gap-1.5 rounded-lg text-xs font-black ${
                targetType === 'research'
                  ? 'border border-black bg-[#FFDD3E] text-black shadow-[2px_2px_0px_#000]'
                  : 'text-zinc-400'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              Research
            </button>
            <button
              type="button"
              onClick={() => setTargetType('checklist')}
              className={`flex h-9 items-center justify-center gap-1.5 rounded-lg text-xs font-black ${
                targetType === 'checklist'
                  ? 'border border-black bg-[#FFDD3E] text-black shadow-[2px_2px_0px_#000]'
                  : 'text-zinc-400'
              }`}
            >
              <CheckSquare className="h-3.5 w-3.5" />
              Checklist
            </button>
            <button
              type="button"
              onClick={() => setTargetType('note')}
              className={`flex h-9 items-center justify-center gap-1.5 rounded-lg text-xs font-black ${
                targetType === 'note'
                  ? 'border border-black bg-[#FFDD3E] text-black shadow-[2px_2px_0px_#000]'
                  : 'text-zinc-400'
              }`}
            >
              <StickyNote className="h-3.5 w-3.5" />
              Note
            </button>
          </div>

          {targetType === 'research' && (
            <div className="flex flex-wrap gap-1.5">
              {SOURCES.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSource(s)}
                  className={`rounded-lg border-2 px-2.5 py-1 text-[11px] font-bold ${
                    source === s
                      ? 'border-black bg-[#FFDD3E] text-black shadow-[2px_2px_0px_#000]'
                      : 'border-[#2D2D25] bg-[#0B0B09] text-zinc-400'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          )}

          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() => setIsPinned((p) => !p)}
              className={`flex h-10 items-center gap-1.5 rounded-xl border-2 px-3 text-xs font-bold ${
                isPinned
                  ? 'border-black bg-[#FFDD3E] text-black shadow-[2px_2px_0px_#000]'
                  : 'border-[#2D2D25] bg-[#0B0B09] text-zinc-400'
              }`}
            >
              <Pin className={`h-3.5 w-3.5 ${isPinned ? 'fill-current' : ''}`} />
              Pin Widget
            </button>

            <button
              type="submit"
              disabled={!rawText.trim()}
              className="btn-block-yellow h-11 flex-1 rounded-xl text-xs uppercase tracking-wide disabled:opacity-40"
            >
              Pin to Wall
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
