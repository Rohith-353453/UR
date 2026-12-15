import { useRef } from 'react';
import { Camera, ClipboardPaste, ImagePlus, Mic, Plus } from 'lucide-react';
import type { WallThemeMode } from './WallCardFrame';
import { GlassLayer, GlassStyles } from './liquid-glass';

interface BottomCaptureDockProps {
  wallTheme: WallThemeMode;
  onOpenCreate: () => void;
  onOpenCamera: () => void;
  onOpenMicrophone: () => void;
  onQuickPaste: () => void;
  onImportFiles: (files: FileList) => void;
}

export function BottomCaptureDock({
  wallTheme,
  onOpenCreate,
  onOpenCamera,
  onOpenMicrophone,
  onQuickPaste,
  onImportFiles,
}: BottomCaptureDockProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const isSolar = wallTheme === 'solar';
  const isLight = wallTheme === 'light';

  return (
    <div className="pb-safe pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-3">
      <GlassStyles />
      <nav
        aria-label="Quick capture dock"
        data-glass-host=""
        className={`pointer-events-auto flex max-w-full items-center gap-1 rounded-full border-2 p-1 sm:gap-1.5 sm:p-1.5 ${
          isSolar
            ? 'border-black bg-[#141411] shadow-[5px_5px_0px_#000000]'
            : isLight
            ? 'border-black bg-white shadow-[4px_4px_0px_#000000]'
            : 'border-[#2E2E24] bg-[#141411] shadow-[5px_5px_0px_#000000]'
        }`}
      >
        <GlassLayer material="tinted" swell={false} />

        <button
          type="button"
          onClick={onOpenCreate}
          className="btn-block-yellow flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-[11px] sm:h-11 sm:px-5 sm:text-xs"
        >
          <Plus className="h-3.5 w-3.5 shrink-0 stroke-[2.75] sm:h-4 sm:w-4" />
          <span>New Card</span>
        </button>

        {[
          { label: 'Snap', icon: Camera, onClick: onOpenCamera, aria: 'Open camera to pin photo' },
          { label: 'Voice', icon: Mic, onClick: onOpenMicrophone, aria: 'Record voice memo' },
          { label: 'Paste', icon: ClipboardPaste, onClick: onQuickPaste, aria: 'Paste from clipboard' },
          {
            label: 'Attach',
            icon: ImagePlus,
            onClick: () => fileInputRef.current?.click(),
            aria: 'Attach photo, audio, or text from storage',
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              type="button"
              onClick={item.onClick}
              aria-label={item.aria}
              className={`flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-full transition active:scale-95 sm:h-11 sm:w-12 ${
                isLight
                  ? 'text-[#181814] hover:bg-[#F3F0E6] hover:text-black'
                  : 'text-zinc-300 hover:bg-[#22221B] hover:text-[#FFDD3E]'
              }`}
            >
              <Icon className="h-4 w-4 sm:h-[18px] sm:w-[18px]" />
              <span className="mt-0.5 text-[9px] font-bold">{item.label}</span>
            </button>
          );
        })}

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,audio/*,.txt,.md"
          multiple
          className="hidden"
          onChange={(e) => {
            if (e.target.files && e.target.files.length > 0) {
              onImportFiles(e.target.files);
              e.target.value = '';
            }
          }}
        />
      </nav>
    </div>
  );
}
