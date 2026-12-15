import { useCallback, useEffect, useRef, useState } from 'react';
import { compressImageToBlob } from '../utils/mediaUtils';

export type CameraFacingMode = 'environment' | 'user';

export interface UseCameraReturn {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  facingMode: CameraFacingMode;
  isStarting: boolean;
  isReady: boolean;
  error: string | null;
  hasMultipleCameras: boolean;
  startCamera: (overrideFacing?: CameraFacingMode) => Promise<void>;
  stopCamera: () => void;
  flipCamera: () => Promise<void>;
  capturePhoto: () => Promise<Blob>;
}

function mapCameraError(err: unknown): string {
  if (!(err instanceof Error)) {
    return 'Unable to start camera. You can still upload a photo from your gallery.';
  }
  switch (err.name) {
    case 'NotAllowedError':
    case 'PermissionDeniedError':
      return 'Camera permission was denied. Enable Camera access in your browser site settings, or choose a photo from your gallery.';
    case 'NotFoundError':
    case 'DevicesNotFoundError':
      return 'No camera hardware was detected on this device. Use the gallery picker instead.';
    case 'NotReadableError':
    case 'TrackStartError':
      return 'Camera is currently in use by another app. Close other camera apps and try again.';
    case 'OverconstrainedError':
      return 'Requested camera lens is unavailable on this device.';
    default:
      return err.message || 'Camera initialization failed.';
  }
}

export function useCamera(): UseCameraReturn {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [facingMode, setFacingMode] = useState<CameraFacingMode>('environment');
  const [isStarting, setIsStarting] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasMultipleCameras, setHasMultipleCameras] = useState(false);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsReady(false);
  }, []);

  const startCamera = useCallback(
    async (overrideFacing?: CameraFacingMode) => {
      const targetFacing = overrideFacing ?? facingMode;
      stopCamera();
      setError(null);
      setIsStarting(true);

      if (typeof window !== 'undefined' && !window.isSecureContext) {
        setIsStarting(false);
        setError(
          'Camera requires HTTPS or localhost. Open MySpace via HTTPS (or use Gallery import).'
        );
        return;
      }

      if (!navigator.mediaDevices?.getUserMedia) {
        setIsStarting(false);
        setError('This browser does not support live camera capture. Use Gallery import.');
        return;
      }

      try {
        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: { ideal: targetFacing },
              width: { ideal: 1920 },
              height: { ideal: 1080 },
            },
            audio: false,
          });
        } catch (constraintErr) {
          // Fallback to generic video stream if ideal resolution/facing throws OverconstrainedError
          if (
            constraintErr instanceof Error &&
            constraintErr.name === 'OverconstrainedError'
          ) {
            stream = await navigator.mediaDevices.getUserMedia({
              video: true,
              audio: false,
            });
          } else {
            throw constraintErr;
          }
        }

        streamRef.current = stream;

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {
            // Mobile browsers may resolve play asynchronously via onloadedmetadata
          });
        }

        // Check if device exposes multiple cameras for the flip button
        if (navigator.mediaDevices.enumerateDevices) {
          const devices = await navigator.mediaDevices.enumerateDevices();
          const videoInputs = devices.filter((d) => d.kind === 'videoinput');
          setHasMultipleCameras(videoInputs.length > 1);
        }

        setIsReady(true);
      } catch (err) {
        setError(mapCameraError(err));
      } finally {
        setIsStarting(false);
      }
    },
    [facingMode, stopCamera]
  );

  const flipCamera = useCallback(async () => {
    const next: CameraFacingMode =
      facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(next);
    await startCamera(next);
  }, [facingMode, startCamera]);

  const capturePhoto = useCallback(async (): Promise<Blob> => {
    if (!videoRef.current || !isReady) {
      throw new Error('Camera preview is not ready yet.');
    }
    return compressImageToBlob(videoRef.current, 1600, 0.86);
  }, [isReady]);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  return {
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
  };
}
