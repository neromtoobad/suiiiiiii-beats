'use client';

import { useRef, useState } from 'react';
import { walrusBlobUrl } from '@/lib/walrus';
import { Waveform } from './Waveform';
import { Play, Pause } from './icons';

interface AudioPlayerProps {
  blobId: string;
  title?: string;
}

function fmt(sec: number) {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function AudioPlayer({ blobId, title }: AudioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [error, setError] = useState(false);

  function toggle() {
    const a = audioRef.current;
    if (!a) return;
    if (playing) a.pause();
    else a.play().catch(() => {});
  }

  function seek(ratio: number) {
    const a = audioRef.current;
    if (!a || !duration) return;
    a.currentTime = ratio * duration;
    setTime(a.currentTime);
  }

  const progress = duration ? time / duration : 0;

  return (
    <div className="flex flex-col gap-1.5">
      {title && (
        <div className="text-[11px] font-medium uppercase tracking-wider text-fg-muted">
          {title}
        </div>
      )}

      {error ? (
        <div className="surface-2 rounded-lg px-3 py-2.5 text-sm text-fg-muted">
          Audio unavailable
        </div>
      ) : (
        <div className="surface-2 flex items-center gap-3 rounded-xl p-2.5">
          <button
            type="button"
            onClick={toggle}
            aria-label={playing ? 'Pause' : 'Play'}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-fg text-bg transition-transform active:scale-95"
          >
            {playing ? (
              <Pause className="h-4 w-4" />
            ) : (
              <Play className="h-4 w-4 translate-x-[1px]" />
            )}
          </button>
          <div className="h-9 flex-1">
            <Waveform seed={blobId} progress={progress} onSeek={seek} />
          </div>
          <div className="shrink-0 font-mono text-xs tabular text-fg-muted">
            {fmt(time)} / {fmt(duration)}
          </div>
        </div>
      )}

      <audio
        ref={audioRef}
        src={walrusBlobUrl(blobId)}
        preload="metadata"
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onError={() => setError(true)}
        className="hidden"
      />
    </div>
  );
}
