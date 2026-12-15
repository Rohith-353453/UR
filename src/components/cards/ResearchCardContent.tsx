import { useState } from 'react';
import { BookOpen, Check, Copy, ExternalLink, Sparkles } from 'lucide-react';
import type { ResearchPayload } from '../../types/card';
import { CardAttachmentPreview } from './CardAttachmentPreview';

interface ResearchCardContentProps {
  payload: ResearchPayload;
  loadMedia: (mediaId: string) => Promise<Blob | null>;
  onOpenDetail: () => void;
  onImageLoaded?: (naturalWidth: number, naturalHeight: number) => void;
}

export function ResearchCardContent({
  payload,
  loadMedia,
  onOpenDetail,
  onImageLoaded,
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
        <span className="inline-flex items-center gap-1 rounded-full border border-black bg-[#FFDD3E] px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-black shadow-[1.5px_1.5px_0px_#000]">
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
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-ui-border-strong bg-ui-inset text-ui-muted hover:border-black hover:text-ui-text"
              title="Open source link"
            >
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
          <button
            type="button"
            onClick={handleCopy}
            className="flex h-7 items-center gap-1 rounded-full border border-ui-border-strong bg-ui-inset px-2.5 text-[11px] font-bold text-ui-muted hover:border-black hover:text-ui-text"
          >
            {copied ? (
              <>
                <Check className="h-3 w-3 text-emerald-500" />
                <span className="text-emerald-600 dark:text-[#FFDD3E]">Copied</span>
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
              className="max-w-full truncate rounded-md border border-ui-border-strong bg-ui-inset px-2 py-0.5 text-[11px] font-medium text-ui-text"
            >
              • {hl}
            </span>
          ))}
        </div>
      )}

      {/* Optional attached diagram/screenshot or audio */}
      {payload.attachmentMediaId && (
        <CardAttachmentPreview
          mediaId={payload.attachmentMediaId}
          mimeType={payload.attachmentMimeType}
          name={payload.attachmentName}
          loadMedia={loadMedia}
          onClick={onOpenDetail}
          onImageLoaded={onImageLoaded}
        />
      )}

      {/* Scrollable long-text excerpt */}
      <div
        onClick={onOpenDetail}
        className="thin-scrollbar flex-1 cursor-pointer overflow-y-auto rounded-xl border border-ui-border bg-ui-inset p-2.5"
      >
        <p className="whitespace-pre-wrap text-[12.5px] leading-relaxed text-ui-text">
          {payload.body}
        </p>
      </div>

      <button
        type="button"
        onClick={onOpenDetail}
        onPointerDown={(e) => e.stopPropagation()}
        className="flex h-8 w-full items-center justify-center gap-1.5 rounded-full border-2 border-black bg-[#FFDD3E] text-[11px] font-black uppercase tracking-wide text-black shadow-[2px_2px_0px_#000] transition hover:bg-[#FDD34D] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none"
      >
        <BookOpen className="h-3.5 w-3.5" />
        Read Full Snippet
      </button>
    </div>
  );
}
