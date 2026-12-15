import type { NotePayload } from '../../types/card';
import { CardAttachmentPreview } from './CardAttachmentPreview';

interface NoteCardContentProps {
  payload: NotePayload;
  loadMedia: (mediaId: string) => Promise<Blob | null>;
  onOpenDetail: () => void;
  onImageLoaded?: (naturalWidth: number, naturalHeight: number) => void;
}

export function NoteCardContent({
  payload,
  loadMedia,
  onOpenDetail,
  onImageLoaded,
}: NoteCardContentProps) {
  return (
    <div
      className="flex h-full cursor-pointer flex-col justify-between gap-2 overflow-hidden"
      onClick={onOpenDetail}
    >
      <div className="thin-scrollbar flex-1 space-y-2 overflow-y-auto pr-1">
        {payload.tag && (
          <span className="inline-block rounded-full border border-black bg-[#FDD34D] px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-black shadow-[1.5px_1.5px_0px_#000]">
            {payload.tag}
          </span>
        )}
        {payload.attachmentMediaId && (
          <CardAttachmentPreview
            mediaId={payload.attachmentMediaId}
            mimeType={payload.attachmentMimeType}
            name={payload.attachmentName}
            loadMedia={loadMedia}
            onImageLoaded={onImageLoaded}
          />
        )}
        <p className="whitespace-pre-wrap text-[13.5px] leading-relaxed text-ui-text">
          {payload.content ||
            (payload.attachmentMediaId
              ? ''
              : 'Tap to write a note or daily reflection...')}
        </p>
      </div>
      <div className="flex items-center justify-between border-t border-ui-border pt-1.5 font-mono text-[10px] text-ui-subtle">
        <span>{payload.content.length} chars</span>
        <span className="font-bold text-ui-text">TAP TO EDIT →</span>
      </div>
    </div>
  );
}
