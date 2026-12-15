import { useCallback, useEffect } from 'react';
import { parsePastedContent } from '../utils/cardDefaults';

export interface ClipboardCaptureData {
  kind: 'text' | 'image';
  rawText?: string;
  imageBlob?: Blob;
  parsed?: ReturnType<typeof parsePastedContent>;
}

interface UseClipboardImportOptions {
  enabled: boolean;
  onCapture: (data: ClipboardCaptureData) => void;
}

export function useClipboardImport({
  enabled,
  onCapture,
}: UseClipboardImportOptions) {
  const readFromClipboard = useCallback(async (): Promise<{
    ok: boolean;
    needsManualPaste?: boolean;
  }> => {
    if (!navigator.clipboard) {
      return { ok: false, needsManualPaste: true };
    }

    // Try rich clipboard read first (supports pasted images from screenshots or web)
    if (typeof navigator.clipboard.read === 'function') {
      try {
        const items = await navigator.clipboard.read();
        for (const item of items) {
          const imageType = item.types.find((t) => t.startsWith('image/'));
          if (imageType) {
            const blob = await item.getType(imageType);
            onCapture({ kind: 'image', imageBlob: blob });
            return { ok: true };
          }
        }
      } catch {
        // Fall through to readText
      }
    }

    if (typeof navigator.clipboard.readText === 'function') {
      try {
        const text = await navigator.clipboard.readText();
        if (text && text.trim().length > 0) {
          onCapture({
            kind: 'text',
            rawText: text,
            parsed: parsePastedContent(text),
          });
          return { ok: true };
        }
        return { ok: false, needsManualPaste: true };
      } catch {
        return { ok: false, needsManualPaste: true };
      }
    }

    return { ok: false, needsManualPaste: true };
  }, [onCapture]);

  // Listen for direct Ctrl+V / paste when user isn't typing in a field
  useEffect(() => {
    if (!enabled) return;

    const handleWindowPaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }

      const files = e.clipboardData?.files;
      if (files && files.length > 0) {
        const imageFile = Array.from(files).find((f) =>
          f.type.startsWith('image/')
        );
        if (imageFile) {
          e.preventDefault();
          onCapture({ kind: 'image', imageBlob: imageFile });
          return;
        }
      }

      const text = e.clipboardData?.getData('text/plain');
      if (text && text.trim().length > 0) {
        e.preventDefault();
        onCapture({
          kind: 'text',
          rawText: text,
          parsed: parsePastedContent(text),
        });
      }
    };

    window.addEventListener('paste', handleWindowPaste);
    return () => window.removeEventListener('paste', handleWindowPaste);
  }, [enabled, onCapture]);

  return { readFromClipboard };
}
