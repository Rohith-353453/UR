import { useEffect, useState } from 'react';
import { Camera, Image as ImageIcon, Maximize2 } from 'lucide-react';
import type { PhotoPayload } from '../../types/card';

interface PhotoCardContentProps {
  payload: PhotoPayload;
  loadMedia: (mediaId: string) => Promise<Blob | null>;
  onOpenDetail: () => void;
}

export function PhotoCardContent({
  payload,
  loadMedia,
  onOpenDetail,
}: PhotoCardContentProps) {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;
    setLoading(true);

    loadMedia(payload.mediaId)
      .then((blob) => {
        if (!active) return;
        if (blob) {
          objectUrl = URL.createObjectURL(blob);
          setImageUrl(objectUrl);
        } else {
          setImageUrl(null);
        }
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [payload.mediaId, loadMedia]);

  return (
    <div
      className="flex h-full cursor-pointer flex-col gap-2 overflow-hidden"
      onClick={onOpenDetail}
    >
      <div className="relative flex-1 overflow-hidden rounded-xl border-2 border-black bg-[#0B0B09]">
        {loading ? (
          <div className="flex h-full items-center justify-center text-xs text-zinc-500">
            Loading photo...
          </div>
        ) : imageUrl ? (
          <img
            src={imageUrl}
            alt={payload.caption || 'Pinned photo'}
            className="h-full w-full object-cover"
            draggable={false}
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-1.5 text-zinc-500">
            <ImageIcon className="h-6 w-6" />
            <span className="text-xs">Photo unavailable</span>
          </div>
        )}

        <div className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-lg border border-black bg-[#FFDD3E] px-2 py-0.5 text-[10px] font-black uppercase text-black shadow-[2px_2px_0px_#000]">
          <Camera className="h-3 w-3" />
          <span>{payload.source}</span>
        </div>

        <button
          type="button"
          aria-label="Inspect photo"
          className="absolute bottom-2 right-2 flex h-7 w-7 items-center justify-center rounded-lg border border-black bg-[#0B0B09]/90 text-[#FFDD3E] shadow-[2px_2px_0px_#000]"
        >
          <Maximize2 className="h-3.5 w-3.5" />
        </button>
      </div>

      {payload.caption && (
        <p className="truncate text-xs font-medium text-[#FAF7EB]">
          {payload.caption}
        </p>
      )}
    </div>
  );
}
