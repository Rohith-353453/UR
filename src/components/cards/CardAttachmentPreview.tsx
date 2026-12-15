import { useEffect, useState } from 'react';
import { FileAudio, Paperclip } from 'lucide-react';

interface CardAttachmentPreviewProps {
  mediaId?: string;
  mimeType?: string;
  name?: string;
  loadMedia: (mediaId: string) => Promise<Blob | null>;
  onClick?: () => void;
  onImageLoaded?: (naturalWidth: number, naturalHeight: number) => void;
}

export function CardAttachmentPreview({
  mediaId,
  mimeType,
  name,
  loadMedia,
  onClick,
  onImageLoaded,
}: CardAttachmentPreviewProps) {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!mediaId) {
      setUrl(null);
      return;
    }
    let active = true;
    let objectUrl: string | null = null;

    loadMedia(mediaId)
      .then((blob) => {
        if (!active || !blob) return;
        objectUrl = URL.createObjectURL(blob);
        setUrl(objectUrl);
      })
      .catch(() => {
        if (active) setUrl(null);
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [mediaId, loadMedia]);

  if (!mediaId) return null;

  const isAudio = mimeType?.startsWith('audio/');

  if (isAudio) {
    return (
      <div
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
        className="rounded-xl border border-ui-border-strong bg-ui-inset p-2"
      >
        <div className="mb-1 flex items-center gap-1.5 text-[10px] font-bold text-ui-text">
          <FileAudio className="h-3 w-3 shrink-0 text-[#D9B418]" />
          <span className="truncate">{name || 'Attached Audio'}</span>
        </div>
        {url && <audio controls src={url} className="h-7 w-full" />}
      </div>
    );
  }

  return (
    <div
      onClick={onClick}
      title={name || 'Attached image'}
      className="w-full overflow-hidden rounded-xl border border-ui-border bg-ui-inset"
    >
      {url ? (
        <img
          src={url}
          alt={name || 'Attached media'}
          onLoad={(e) =>
            onImageLoaded?.(
              e.currentTarget.naturalWidth,
              e.currentTarget.naturalHeight
            )
          }
          className="mx-auto block h-auto max-h-[280px] w-full object-contain"
          draggable={false}
        />
      ) : (
        <div className="flex h-24 items-center justify-center gap-1.5 text-[11px] text-zinc-500">
          <Paperclip className="h-3.5 w-3.5" />
          <span>Loading attachment...</span>
        </div>
      )}
    </div>
  );
}
