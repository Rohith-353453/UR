import { useCallback, useEffect, useRef, useState } from 'react';
import { pickSupportedAudioMimeType } from '../utils/mediaUtils';

export type RecordingStatus = 'idle' | 'requesting' | 'recording' | 'paused' | 'error';

export interface VoiceRecordingResult {
  blob: Blob;
  durationSec: number;
  mimeType: string;
}

export interface UseMicrophoneReturn {
  status: RecordingStatus;
  durationSec: number;
  levels: number[];
  error: string | null;
  canPause: boolean;
  startRecording: () => Promise<void>;
  pauseRecording: () => void;
  resumeRecording: () => void;
  stopRecording: () => Promise<VoiceRecordingResult | null>;
  cancelRecording: () => void;
}

const BAR_COUNT = 18;
const IDLE_LEVELS = new Array<number>(BAR_COUNT).fill(0.12);

function mapMicError(err: unknown): string {
  if (!(err instanceof Error)) {
    return 'Could not access microphone.';
  }
  switch (err.name) {
    case 'NotAllowedError':
    case 'PermissionDeniedError':
      return 'Microphone access was denied. Allow Microphone permission in your browser site settings to record voice memos.';
    case 'NotFoundError':
    case 'DevicesNotFoundError':
      return 'No microphone was found on this device.';
    case 'NotReadableError':
    case 'TrackStartError':
      return 'Microphone is currently busy in another app.';
    default:
      return err.message || 'Microphone initialization failed.';
  }
}

export function useMicrophone(): UseMicrophoneReturn {
  const [status, setStatus] = useState<RecordingStatus>('idle');
  const [durationSec, setDurationSec] = useState(0);
  const [levels, setLevels] = useState<number[]>(IDLE_LEVELS);
  const [error, setError] = useState<string | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const mimeTypeRef = useRef<string>('audio/webm');
  const durationRef = useRef<number>(0);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);

  const cleanupHardware = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => undefined);
      audioCtxRef.current = null;
    }
    analyserRef.current = null;
    setLevels(IDLE_LEVELS);
  }, []);

  const startVisualizer = useCallback(() => {
    const analyser = analyserRef.current;
    if (!analyser) return;
    const data = new Uint8Array(analyser.frequencyBinCount);

    const tick = () => {
      if (!analyserRef.current) return;
      analyser.getByteFrequencyData(data);

      const nextLevels: number[] = [];
      const step = Math.max(1, Math.floor(data.length / BAR_COUNT));
      for (let i = 0; i < BAR_COUNT; i++) {
        let sum = 0;
        for (let j = 0; j < step; j++) {
          sum += data[i * step + j] ?? 0;
        }
        const normalized = Math.min(1, Math.max(0.12, (sum / step) / 200));
        nextLevels.push(normalized);
      }
      setLevels(nextLevels);
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  }, []);

  const startRecording = useCallback(async () => {
    cleanupHardware();
    setError(null);
    setDurationSec(0);
    durationRef.current = 0;
    chunksRef.current = [];
    setStatus('requesting');

    if (typeof window !== 'undefined' && !window.isSecureContext) {
      setStatus('error');
      setError('Microphone requires HTTPS or localhost.');
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setStatus('error');
      setError('Audio recording is not supported in this browser.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      streamRef.current = stream;

      const selectedMime = pickSupportedAudioMimeType();
      const recorder = selectedMime
        ? new MediaRecorder(stream, { mimeType: selectedMime })
        : new MediaRecorder(stream);

      mimeTypeRef.current = recorder.mimeType || selectedMime || 'audio/webm';
      recorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      // Setup live Web Audio visualizer
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;

      if (AudioCtx) {
        const ctx = new AudioCtx();
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 64;
        analyser.smoothingTimeConstant = 0.78;
        source.connect(analyser);
        audioCtxRef.current = ctx;
        analyserRef.current = analyser;
        startVisualizer();
      }

      recorder.start(250);
      setStatus('recording');

      timerRef.current = window.setInterval(() => {
        durationRef.current += 1;
        setDurationSec(durationRef.current);
      }, 1000);
    } catch (err) {
      cleanupHardware();
      setStatus('error');
      setError(mapMicError(err));
    }
  }, [cleanupHardware, startVisualizer]);

  const pauseRecording = useCallback(() => {
    const rec = recorderRef.current;
    if (!rec || rec.state !== 'recording') return;
    if (typeof rec.pause === 'function') {
      rec.pause();
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      setLevels(IDLE_LEVELS);
      setStatus('paused');
    }
  }, []);

  const resumeRecording = useCallback(() => {
    const rec = recorderRef.current;
    if (!rec || rec.state !== 'paused') return;
    if (typeof rec.resume === 'function') {
      rec.resume();
      timerRef.current = window.setInterval(() => {
        durationRef.current += 1;
        setDurationSec(durationRef.current);
      }, 1000);
      startVisualizer();
      setStatus('recording');
    }
  }, [startVisualizer]);

  const stopRecording = useCallback(async (): Promise<VoiceRecordingResult | null> => {
    const rec = recorderRef.current;
    if (!rec || rec.state === 'inactive') {
      cleanupHardware();
      setStatus('idle');
      return null;
    }

    const finalDuration = Math.max(1, durationRef.current);
    const mimeType = mimeTypeRef.current;

    return await new Promise<VoiceRecordingResult | null>((resolve) => {
      rec.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mimeType });
        chunksRef.current = [];
        recorderRef.current = null;
        cleanupHardware();
        setStatus('idle');
        if (blob.size === 0) {
          resolve(null);
          return;
        }
        resolve({
          blob,
          durationSec: finalDuration,
          mimeType,
        });
      };

      try {
        rec.stop();
      } catch {
        cleanupHardware();
        setStatus('idle');
        resolve(null);
      }
    });
  }, [cleanupHardware]);

  const cancelRecording = useCallback(() => {
    const rec = recorderRef.current;
    if (rec && rec.state !== 'inactive') {
      rec.onstop = null;
      try {
        rec.stop();
      } catch {
        // Ignore stop errors during abort
      }
    }
    chunksRef.current = [];
    recorderRef.current = null;
    cleanupHardware();
    setDurationSec(0);
    durationRef.current = 0;
    setError(null);
    setStatus('idle');
  }, [cleanupHardware]);

  useEffect(() => {
    return () => {
      cancelRecording();
    };
  }, [cancelRecording]);

  return {
    status,
    durationSec,
    levels,
    error,
    canPause:
      typeof MediaRecorder !== 'undefined' &&
      typeof MediaRecorder.prototype.pause === 'function',
    startRecording,
    pauseRecording,
    resumeRecording,
    stopRecording,
    cancelRecording,
  };
}
