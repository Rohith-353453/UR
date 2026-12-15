import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, Mic, Pause, Play, RefreshCw, Square, X } from 'lucide-react';
import { useMicrophone, type VoiceRecordingResult } from '../../hooks/useMicrophone';
import { formatDuration } from '../../utils/dateUtils';

interface VoiceRecorderSheetProps {
  onClose: () => void;
  onSaveRecording: (
    result: VoiceRecordingResult,
    title: string,
    transcript: string
  ) => Promise<void>;
}

export function VoiceRecorderSheet({
  onClose,
  onSaveRecording,
}: VoiceRecorderSheetProps) {
  const {
    status,
    durationSec,
    levels,
    error,
    canPause,
    startRecording,
    pauseRecording,
    resumeRecording,
    stopRecording,
    cancelRecording,
  } = useMicrophone();

  const [title, setTitle] = useState('');
  const [transcript, setTranscript] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    void startRecording();
    return () => {
      cancelRecording();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleStopAndPin = async () => {
    if (isSaving) return;
    setIsSaving(true);
    const result = await stopRecording();
    if (result) {
      await onSaveRecording(
        result,
        title.trim() || `Voice Memo · ${formatDuration(result.durationSec)}`,
        transcript.trim()
      );
      onClose();
    } else {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    cancelRecording();
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={handleCancel}
    >
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', stiffness: 360, damping: 32 }}
        onClick={(e) => e.stopPropagation()}
        className="pb-safe w-full max-w-md rounded-t-3xl border-2 border-[#FFDD3E] bg-[#12120F] p-5 shadow-[6px_6px_0px_#000] sm:rounded-3xl"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span
              className={`h-3 w-3 rounded-full border border-black ${
                status === 'recording'
                  ? 'animate-ping bg-[#FF7849]'
                  : 'bg-[#FFDD3E]'
              }`}
            />
            <h2 className="text-base font-black uppercase tracking-tight text-[#FFDD3E]">
              Voice Memo
            </h2>
          </div>
          <button
            type="button"
            onClick={handleCancel}
            aria-label="Cancel recording"
            className="flex h-8 w-8 items-center justify-center rounded-xl border-2 border-[#2D2D25] bg-[#1B1B16] text-zinc-300 hover:border-[#FFDD3E] hover:text-[#FFDD3E]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {error ? (
          <div className="mt-5 rounded-2xl border-2 border-black bg-[#FF7849]/15 p-4 text-center">
            <AlertTriangle className="mx-auto h-7 w-7 text-[#FF7849]" />
            <p className="mt-2 text-xs leading-relaxed text-[#FAF7EB]">
              {error}
            </p>
            <button
              type="button"
              onClick={() => void startRecording()}
              className="btn-block-yellow mt-4 inline-flex h-10 items-center gap-1.5 rounded-xl px-4 text-xs"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Try Again
            </button>
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            {/* Live Audio Waveform Visualizer */}
            <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-black bg-[#0B0B09] px-4 py-6">
              <div className="font-mono text-3xl font-black tracking-wider text-[#FFDD3E]">
                {formatDuration(durationSec)}
              </div>
              <p className="mt-1 text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                {status === 'requesting'
                  ? 'Requesting microphone...'
                  : status === 'paused'
                  ? 'Paused'
                  : 'Recording On-Device'}
              </p>

              <div className="mt-5 flex h-14 w-full items-center justify-center gap-1.5 px-2">
                {levels.map((lvl, idx) => (
                  <span
                    key={idx}
                    className="w-2 rounded-sm bg-[#FFDD3E] transition-all duration-75"
                    style={{ height: `${Math.round(lvl * 100)}%` }}
                  />
                ))}
              </div>
            </div>

            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Memo title (optional)"
              className="h-10 w-full rounded-xl border-2 border-[#2D2D25] bg-[#0B0B09] px-3.5 text-xs text-[#FAF7EB] placeholder-zinc-500 outline-none focus:border-[#FFDD3E]"
            />
            <input
              type="text"
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              placeholder="Quick context note (e.g., Lecture summary)"
              className="h-10 w-full rounded-xl border-2 border-[#2D2D25] bg-[#0B0B09] px-3.5 text-xs text-[#FAF7EB] placeholder-zinc-500 outline-none focus:border-[#FFDD3E]"
            />

            {/* Controls */}
            <div className="flex items-center gap-2.5 pt-1">
              {canPause && (status === 'recording' || status === 'paused') && (
                <button
                  type="button"
                  onClick={
                    status === 'recording' ? pauseRecording : resumeRecording
                  }
                  className="flex h-12 items-center justify-center gap-1.5 rounded-xl border-2 border-[#2D2D25] bg-[#0B0B09] px-4 text-xs font-bold text-[#FAF7EB] hover:border-[#FFDD3E]"
                >
                  {status === 'recording' ? (
                    <>
                      <Pause className="h-4 w-4" />
                      Pause
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4" />
                      Resume
                    </>
                  )}
                </button>
              )}

              <button
                type="button"
                disabled={
                  isSaving || (status !== 'recording' && status !== 'paused')
                }
                onClick={() => void handleStopAndPin()}
                className="btn-block-yellow flex h-12 flex-1 items-center justify-center gap-2 rounded-xl text-sm uppercase tracking-wide disabled:opacity-40"
              >
                {isSaving ? (
                  <span>Saving...</span>
                ) : (
                  <>
                    <Square className="h-4 w-4 fill-current" />
                    <span>Stop & Pin Card</span>
                  </>
                )}
              </button>
            </div>

            <div className="flex items-center justify-center gap-1.5 text-[11px] font-medium text-zinc-400">
              <Mic className="h-3 w-3 text-[#FFDD3E]" />
              <span>Audio stored strictly inside local IndexedDB</span>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}
