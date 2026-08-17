import { useEffect, useMemo, useRef, useState } from 'react';

const PEAKS = 160;

/** Считает пиковую огибающую один раз на файл и кеширует её в модуле. */
const peakCache = new Map();

async function loadPeaks(url) {
  if (peakCache.has(url)) return peakCache.get(url);
  const promise = (async () => {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    try {
      const buffer = await ctx.decodeAudioData(await (await fetch(url)).arrayBuffer());
      const data = buffer.getChannelData(0);
      const step = Math.max(1, Math.floor(data.length / PEAKS));
      const peaks = [];
      for (let i = 0; i < PEAKS; i++) {
        let max = 0;
        for (let j = 0; j < step; j += 8) max = Math.max(max, Math.abs(data[i * step + j] || 0));
        peaks.push(max);
      }
      const norm = Math.max(...peaks, 0.01);
      return peaks.map((p) => p / norm);
    } finally {
      ctx.close();
    }
  })().catch(() => Array.from({ length: PEAKS }, (_, i) => 0.3 + 0.25 * Math.sin(i / 4)));

  peakCache.set(url, promise);
  return promise;
}

export default function WaveformPlayer({ url, volume = 1, compact = false, autoPlay = false }) {
  const audioRef = useRef(null);
  const [peaks, setPeaks] = useState(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    let alive = true;
    setPeaks(null);
    loadPeaks(url).then((p) => alive && setPeaks(p));
    return () => {
      alive = false;
    };
  }, [url]);

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = Math.min(1, Math.max(0, volume));
  }, [volume, url]);

  const bars = useMemo(() => peaks || Array.from({ length: PEAKS }, () => 0.12), [peaks]);

  const toggle = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) audio.play();
    else audio.pause();
  };

  const seek = (event) => {
    const audio = audioRef.current;
    if (!audio || !duration) return;
    const rect = event.currentTarget.getBoundingClientRect();
    audio.currentTime = ((event.clientX - rect.left) / rect.width) * duration;
  };

  return (
    <div className={`flex items-center gap-3 ${compact ? '' : 'rounded-xl bg-ink-850/80 p-3'}`}>
      <button
        onClick={toggle}
        aria-label={playing ? 'Пауза' : 'Воспроизвести'}
        className={`grid shrink-0 place-items-center rounded-full bg-gradient-to-br from-accent-500 to-glow text-ink-900 transition hover:brightness-110 ${
          compact ? 'h-7 w-7' : 'h-11 w-11'
        }`}
      >
        {playing ? (
          <svg width="14" height="14" viewBox="0 0 12 12" fill="currentColor">
            <rect x="1.5" y="1" width="3" height="10" rx="1" />
            <rect x="7.5" y="1" width="3" height="10" rx="1" />
          </svg>
        ) : (
          <svg width="14" height="14" viewBox="0 0 12 12" fill="currentColor">
            <path d="M3 1.5v9l8-4.5-8-4.5z" />
          </svg>
        )}
      </button>

      <div
        onClick={seek}
        className={`flex flex-1 cursor-pointer items-center gap-[2px] ${compact ? 'h-7' : 'h-14'}`}
      >
        {bars.map((peak, index) => {
          const played = index / bars.length <= progress;
          return (
            <span
              key={index}
              style={{ height: `${Math.max(8, peak * 100)}%` }}
              className={`w-full rounded-full transition-colors ${played ? 'bg-accent-500' : 'bg-white/15'}`}
            />
          );
        })}
      </div>

      {!compact && (
        <span className="w-14 shrink-0 text-right font-mono text-xs text-slate-400">
          {formatTime(progress * duration)}
        </span>
      )}

      <audio
        ref={audioRef}
        src={url}
        autoPlay={autoPlay}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false);
          setProgress(0);
        }}
        onLoadedMetadata={(e) => setDuration(Number.isFinite(e.target.duration) ? e.target.duration : 0)}
        onTimeUpdate={(e) => setProgress(e.target.duration ? e.target.currentTime / e.target.duration : 0)}
      />
    </div>
  );
}

function formatTime(seconds) {
  if (!Number.isFinite(seconds)) return '0:00';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}
