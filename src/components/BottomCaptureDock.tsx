import { useRef } from 'react';
import { Camera, ClipboardPaste, ImagePlus, Mic, Plus } from 'lucide-react';
import type { WallThemeMode } from './WallCardFrame';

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

  return (
    <div className="pb-safe pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-3">
      <nav
        aria-label="Quick capture dock"
        className={`pointer-events-auto flex items-center gap-1.5 rounded-2xl border-2 p-1.5 backdrop-blur-xl ${
          isSolar
            ? 'border-black bg-[#12120F] shadow-[5px_5px_0px_#000000]'
            : 'border-[#2E2E24] bg-[#141411]/95 shadow-[5px_5px_0px_#000000]'
        }`}
      >
        <button
          type="button"
          onClick={onOpenCreate}
          className="btn-block-yellow flex h-11 items-center gap-1.5 rounded-xl px-4 text-xs"
        >
          <Plus className="h-4 w-4 stroke-[2.75]" />
          <span>New Card</span>
        </button>

        {[
          { label: 'Snap', icon: Camera, onClick: onOpenCamera, aria: 'Open camera to pin photo' },
          { label: 'Voice', icon: Mic, onClick: onOpenMicrophone, aria: 'Record voice memo' },
          { label: 'Paste', icon: ClipboardPaste, onClick: onQuickPaste, aria: 'Paste from clipboard' },
          {
            label: 'Files',
            icon: ImagePlus,
            onClick: () => fileInputRef.current?.click(),
            aria: 'Import from files or gallery',
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              type="button"
              onClick={item.onClick}
              aria-label={item.aria}
              className="flex h-11 w-12 flex-col items-center justify-center rounded-xl text-zinc-300 transition hover:bg-[#22221B] hover:text-[#FFDD3E] active:scale-95"
            >
              <Icon className="h-[18px] w-[18px]" />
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
