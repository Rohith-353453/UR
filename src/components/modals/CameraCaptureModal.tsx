import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  ImagePlus,
  RefreshCw,
  SwitchCamera,
  X,
} from 'lucide-react';
import { useCamera } from '../../hooks/useCamera';
import { compressImageToBlob } from '../../utils/mediaUtils';

interface CameraCaptureModalProps {
  onClose: () => void;
  onCaptureBlob: (
    blob: Blob,
    caption: string,
    source: 'camera' | 'gallery'
  ) => Promise<void>;
}

export function CameraCaptureModal({
  onClose,
  onCaptureBlob,
}: CameraCaptureModalProps) {
  const {
    videoRef,
    facingMode,
    isStarting,
    isReady,
    error,
    hasMultipleCameras,
    startCamera,
    stopCamera,
    flipCamera,
    capturePhoto,
  } = useCamera();

  const [caption, setCaption] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [flash, setFlash] = useState(false);
  const fallbackInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    void startCamera();
    return () => {
      stopCamera();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSnap = async () => {
    if (!isReady || isSaving) return;
    setIsSaving(true);
    setFlash(true);
    window.setTimeout(() => setFlash(false), 180);
    try {
      const blob = await capturePhoto();
      stopCamera();
      await onCaptureBlob(blob, caption.trim(), 'camera');
      onClose();
    } catch {
      setIsSaving(false);
    }
  };

  const handleFallbackFile = async (file: File) => {
    setIsSaving(true);
    try {
      const compressed = await compressImageToBlob(file, 1600, 0.85);
      stopCamera();
      await onCaptureBlob(compressed, caption.trim(), 'gallery');
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black">
      {/* Top Camera HUD */}
      <div className="pt-safe z-20 flex items-center justify-between bg-gradient-to-b from-black/85 to-transparent px-4 pb-3">
        <button
          type="button"
          onClick={() => {
            stopCamera();
            onClose();
          }}
          aria-label="Close camera"
          className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#FFDD3E] bg-black text-[#FFDD3E]"
        >
          <X className="h-5 w-5" />
        </button>

        <span className="rounded-lg border-2 border-black bg-[#FFDD3E] px-3 py-1 text-xs font-black uppercase tracking-wider text-black shadow-[2px_2px_0px_#000]">
          {facingMode === 'environment' ? 'Rear Lens' : 'Front Lens'}
        </span>

        <button
          type="button"
          onClick={() => void flipCamera()}
          disabled={isStarting || (!hasMultipleCameras && !isReady)}
          aria-label="Switch camera lens"
          className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#FFDD3E] bg-black text-[#FFDD3E] disabled:opacity-40"
        >
          <SwitchCamera className="h-5 w-5" />
        </button>
      </div>

      {/* Live Video Preview */}
      <div className="relative flex flex-1 items-center justify-center overflow-hidden bg-[#0B0B09]">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className={`h-full w-full object-cover ${
            facingMode === 'user' ? '-scale-x-100' : ''
          }`}
        />

        {flash && (
          <div className="pointer-events-none absolute inset-0 bg-[#FFDD3E]/70" />
        )}

        {isStarting && !error && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/75 text-[#FFDD3E]">
            <div className="h-9 w-9 animate-spin rounded-full border-2 border-[#FFDD3E]/30 border-t-[#FFDD3E]" />
            <p className="font-mono text-xs font-bold uppercase">
              Starting camera...
            </p>
          </div>
        )}

        {error && (
          <div className="absolute inset-4 flex flex-col items-center justify-center rounded-2xl border-2 border-[#FFDD3E] bg-[#151512] p-6 text-center shadow-[6px_6px_0px_#000]">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl border-2 border-black bg-[#FFDD3E] text-black">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <h3 className="mt-3 text-sm font-black uppercase text-[#FFDD3E]">
              Camera Unavailable
            </h3>
            <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-zinc-300">
              {error}
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => void startCamera()}
                className="flex h-10 items-center gap-1.5 rounded-xl border-2 border-[#2D2D25] bg-[#0B0B09] px-4 text-xs font-bold text-[#FAF7EB] hover:border-[#FFDD3E]"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Retry
              </button>
              <button
                type="button"
                onClick={() => fallbackInputRef.current?.click()}
                className="btn-block-yellow flex h-10 items-center gap-1.5 rounded-xl px-4 text-xs"
              >
                <ImagePlus className="h-4 w-4" />
                Choose Photo
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Shutter Controls */}
      <div className="pb-safe z-20 flex flex-col gap-3 bg-gradient-to-t from-black via-black/90 to-transparent px-4 pt-3">
        <input
          type="text"
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          placeholder="Optional caption before snapping..."
          className="mx-auto h-10 w-full max-w-md rounded-xl border-2 border-[#2D2D25] bg-[#151512] px-4 text-xs text-[#FAF7EB] placeholder-zinc-400 outline-none focus:border-[#FFDD3E]"
        />

        <div className="mx-auto flex w-full max-w-md items-center justify-around py-1">
          <button
            type="button"
            onClick={() => fallbackInputRef.current?.click()}
            className="flex h-12 flex-col items-center justify-center rounded-xl border-2 border-[#2D2D25] bg-[#151512] px-3 text-[#FFDD3E] hover:border-[#FFDD3E]"
            title="Attach photo from storage"
          >
            <ImagePlus className="h-4 w-4" />
            <span className="mt-0.5 text-[9px] font-bold">Storage</span>
          </button>

          {/* One-Tap Shutter */}
          <button
            type="button"
            disabled={!isReady || isSaving}
            onClick={() => void handleSnap()}
            aria-label="Snap and pin photo"
            className="flex h-[72px] w-[72px] items-center justify-center rounded-full border-4 border-[#FFDD3E] p-1.5 transition active:scale-90 disabled:opacity-40"
          >
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#FFDD3E] text-black shadow-lg">
              <Camera className="h-6 w-6" />
            </span>
          </button>

          <div className="w-12 text-center font-mono text-[10px] font-black uppercase text-[#FFDD3E]">
            1-Tap
          </div>
        </div>

        <input
          ref={fallbackInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) {
              void handleFallbackFile(file);
            }
          }}
        />
      </div>
    </div>
  );
}
