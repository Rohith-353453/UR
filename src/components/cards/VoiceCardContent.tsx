import { useEffect, useRef, useState } from 'react';
import { Mic, Pause, Play } from 'lucide-react';
import type { VoicePayload } from '../../types/card';
import { formatDuration } from '../../utils/dateUtils';

interface VoiceCardContentProps {
  payload: VoicePayload;
  loadMedia: (mediaId: string) => Promise<Blob | null>;
  onOpenDetail: () => void;
}

const WAVE_BARS = [0.35, 0.7, 0.5, 0.9, 0.65, 0.4, 0.85, 0.55, 0.75, 0.45, 0.8, 0.5];

export function VoiceCardContent({
  payload,
  loadMedia,
  onOpenDetail,
}: VoiceCardContentProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(payload.durationSec || 0);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;
    setIsLoading(true);

    loadMedia(payload.mediaId)
      .then((blob) => {
        if (!active) return;
        if (blob) {
          objectUrl = URL.createObjectURL(blob);
          setAudioUrl(objectUrl);
        }
        setIsLoading(false);
      })
      .catch(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [payload.mediaId, loadMedia]);

  const togglePlay = async () => {
    const audio = audioRef.current;
    if (!audio || !audioUrl) return;
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      try {
        await audio.play();
        setIsPlaying(true);
      } catch {
        setIsPlaying(false);
      }
    }
  };

  const progressPct =
    duration > 0 ? Math.min(100, Math.round((currentTime / duration) * 100)) : 0;

  return (
    <div
      className="flex h-full flex-col justify-between gap-2.5"
      onPointerDown={(e) => e.stopPropagation()}
    >
      {audioUrl && (
        <audio
          ref={audioRef}
          src={audioUrl}
          preload="metadata"
          onLoadedMetadata={(e) => {
            const d = e.currentTarget.duration;
            if (Number.isFinite(d) && d > 0) setDuration(d);
          }}
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
          onEnded={() => {
            setIsPlaying(false);
            setCurrentTime(0);
          }}
        />
      )}

      {/* Playback controls + waveform */}
      <div className="flex items-center gap-3 rounded-xl border border-ui-border-strong bg-ui-inset p-2.5">
        <button
          type="button"
          disabled={isLoading || !audioUrl}
          onClick={togglePlay}
          aria-label={isPlaying ? 'Pause voice memo' : 'Play voice memo'}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-black bg-[#FFDD3E] text-black shadow-[2px_2px_0px_#000] transition-all hover:bg-[#FDD34D] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none disabled:opacity-40"
        >
          {isPlaying ? (
            <Pause className="h-5 w-5 fill-current" />
          ) : (
            <Play className="ml-0.5 h-5 w-5 fill-current" />
          )}
        </button>

        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          {/* Waveform bars */}
          <div className="flex h-7 items-center gap-1">
            {WAVE_BARS.map((height, idx) => {
              const barPct = ((idx + 1) / WAVE_BARS.length) * 100;
              const filled = barPct <= progressPct;
              return (
                <span
                  key={idx}
                  className={`flex-1 rounded-sm transition-all duration-150 ${
                    filled
                      ? 'bg-[#D9B418]'
                      : isPlaying
                      ? 'animate-pulse bg-[#FFDD3E]/65'
                      : 'bg-ui-border-strong'
                  }`}
                  style={{ height: `${Math.round(height * 100)}%` }}
                />
              );
            })}
          </div>

          <div className="flex items-center justify-between font-mono text-[11px] font-bold text-ui-muted">
            <span className="text-ui-text">{formatDuration(currentTime)}</span>
            <span>{formatDuration(duration)}</span>
          </div>
        </div>
      </div>

      {/* Caption / Note link */}
      <button
        type="button"
        onClick={onOpenDetail}
        className="flex items-center justify-between gap-2 rounded-lg px-1 text-left text-xs text-ui-muted hover:text-ui-text"
      >
        <span className="flex min-w-0 items-center gap-1.5 truncate">
          <Mic className="h-3.5 w-3.5 shrink-0 text-[#D9B418]" />
          <span className="truncate">
            {payload.transcript || 'Tap to add transcript or note...'}
          </span>
        </span>
      </button>
    </div>
  );
}
