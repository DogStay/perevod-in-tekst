import { useEffect, useRef, useState } from 'react';

const PALETTE = ['from-sky-400 to-blue-600', 'from-violet-400 to-fuchsia-600', 'from-emerald-400 to-teal-600', 'from-amber-400 to-orange-600', 'from-rose-400 to-pink-600'];

function initials(name) {
  return (name || '?')
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() || '')
    .join('');
}

function Avatar({ name, index, size = 'h-9 w-9' }) {
  return (
    <span
      className={`grid ${size} shrink-0 place-items-center rounded-full bg-gradient-to-br ${
        PALETTE[index % PALETTE.length]
      } text-xs font-bold text-white/90`}
    >
      {initials(name)}
    </span>
  );
}

export default function VoiceSelect({ voices, value, onChange, label, emptyLabel }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const onClickOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const index = Math.max(0, voices.findIndex((v) => v.id === value));
  const selected = voices[index];

  return (
    <div className="relative" ref={ref}>
      <span className="mb-1.5 block text-xs uppercase tracking-widest text-slate-500">{label}</span>
      <button
        onClick={() => setOpen(!open)}
        className="flex w-full items-center gap-3 rounded-xl border border-white/10 bg-ink-850 px-3 py-2.5 text-left transition hover:border-white/20"
      >
        {selected ? (
          <>
            <Avatar name={selected.name} index={index} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium text-slate-100">{selected.name}</span>
              <span className="block truncate text-xs text-slate-500">
                {[selected.language, selected.accent].filter(Boolean).join(' · ') || '—'}
              </span>
            </span>
          </>
        ) : (
          <span className="flex-1 text-sm text-slate-500">{emptyLabel}</span>
        )}
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-slate-500">
          <path d="m6 9 6 6 6-6" strokeLinecap="round" />
        </svg>
      </button>

      {open && voices.length > 0 && (
        <ul className="panel absolute z-30 mt-2 max-h-72 w-full overflow-y-auto p-1.5">
          {voices.map((voice, i) => (
            <li key={voice.id || i}>
              <button
                onClick={() => {
                  onChange(voice);
                  setOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition hover:bg-white/5 ${
                  voice.id === value ? 'bg-accent-500/10' : ''
                }`}
              >
                <Avatar name={voice.name} index={i} size="h-8 w-8" />
                <span className="min-w-0">
                  <span className="block truncate text-sm text-slate-100">{voice.name}</span>
                  <span className="block truncate text-xs text-slate-500">
                    {[voice.language, voice.accent].filter(Boolean).join(' · ')}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
