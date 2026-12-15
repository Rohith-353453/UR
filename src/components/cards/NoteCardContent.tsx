import type { NotePayload } from '../../types/card';

interface NoteCardContentProps {
  payload: NotePayload;
  onOpenDetail: () => void;
}

export function NoteCardContent({ payload, onOpenDetail }: NoteCardContentProps) {
  return (
    <div
      className="flex h-full cursor-pointer flex-col justify-between gap-2 overflow-hidden"
      onClick={onOpenDetail}
    >
      <div className="thin-scrollbar flex-1 overflow-y-auto pr-1">
        {payload.tag && (
          <span className="mb-2 inline-block rounded-lg border border-black bg-[#FDD34D] px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-black shadow-[2px_2px_0px_#000]">
            {payload.tag}
          </span>
        )}
        <p className="whitespace-pre-wrap text-[13.5px] leading-relaxed text-[#FAF7EB]">
          {payload.content || 'Tap to write a note or daily reflection...'}
        </p>
      </div>
      <div className="flex items-center justify-between border-t border-[#2D2D25] pt-1.5 font-mono text-[10px] text-zinc-400">
        <span>{payload.content.length} chars</span>
        <span className="font-bold text-[#FFDD3E]">TAP TO EDIT →</span>
      </div>
    </div>
  );
}
