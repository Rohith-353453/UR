import { useState } from 'react';
import { BookOpen, Check, Copy, ExternalLink, Sparkles } from 'lucide-react';
import type { ResearchPayload } from '../../types/card';

interface ResearchCardContentProps {
  payload: ResearchPayload;
  onOpenDetail: () => void;
}

export function ResearchCardContent({
  payload,
  onOpenDetail,
}: ResearchCardContentProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(payload.body);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Fallback: ignore if clipboard write blocked
    }
  };

  return (
    <div className="flex h-full flex-col justify-between gap-2 overflow-hidden">
      {/* Source & quick actions */}
      <div
        className="flex items-center justify-between gap-2"
        onPointerDown={(e) => e.stopPropagation()}
      >
        <span className="inline-flex items-center gap-1 rounded-lg border border-black bg-[#FFDD3E] px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-black shadow-[2px_2px_0px_#000]">
          <Sparkles className="h-3 w-3" />
          {payload.source}
        </span>

        <div className="flex items-center gap-1">
          {payload.sourceUrl && (
            <a
              href={payload.sourceUrl}
              target="_blank"
              rel="noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#2D2D25] bg-[#0B0B09] text-zinc-300 hover:border-[#FFDD3E] hover:text-[#FFDD3E]"
              title="Open source link"
            >
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
          <button
            type="button"
            onClick={handleCopy}
            className="flex h-7 items-center gap-1 rounded-lg border border-[#2D2D25] bg-[#0B0B09] px-2 text-[11px] font-bold text-zinc-300 hover:border-[#FFDD3E] hover:text-[#FFDD3E]"
          >
            {copied ? (
              <>
                <Check className="h-3 w-3 text-[#FFDD3E]" />
                <span className="text-[#FFDD3E]">Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Highlights if present */}
      {payload.highlights.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {payload.highlights.slice(0, 2).map((hl, i) => (
            <span
              key={i}
              className="max-w-full truncate rounded-md border border-[#FFDD3E]/30 bg-[#FFDD3E]/10 px-2 py-0.5 text-[11px] font-medium text-[#FDD34D]"
            >
              • {hl}
            </span>
          ))}
        </div>
      )}

      {/* Scrollable long-text excerpt */}
      <div
        onClick={onOpenDetail}
        className="thin-scrollbar flex-1 cursor-pointer overflow-y-auto rounded-xl border border-[#2D2D25] bg-[#0B0B09] p-2.5"
      >
        <p className="whitespace-pre-wrap text-[12.5px] leading-relaxed text-[#FAF7EB]/90">
          {payload.body}
        </p>
      </div>

      <button
        type="button"
        onClick={onOpenDetail}
        onPointerDown={(e) => e.stopPropagation()}
        className="flex h-8 w-full items-center justify-center gap-1.5 rounded-xl border-2 border-black bg-[#FFDD3E] text-[11px] font-black uppercase tracking-wide text-black shadow-[2px_2px_0px_#000] transition hover:bg-[#FDD34D] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none"
      >
        <BookOpen className="h-3.5 w-3.5" />
        Read Full Snippet
      </button>
    </div>
  );
}
