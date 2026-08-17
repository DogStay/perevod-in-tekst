import { locales } from '../i18n.js';

export default function TopBar({ locale, setLocale, config, onOpenSettings, t }) {
  const limit = config?.quotaLimit || 0;
  const used = config?.quotaUsed || 0;
  const ratio = limit ? Math.min(1, used / limit) : 0;

  return (
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/5 px-6 py-3">
      <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-ink-800/60 p-1">
        {locales.map((item) => (
          <button
            key={item.id}
            onClick={() => setLocale(item.id)}
            className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
              locale === item.id ? 'bg-accent-500/20 text-accent-400' : 'text-slate-400 hover:text-white'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-4">
        <div className="min-w-[190px]">
          <div className="flex items-center justify-between text-[11px] uppercase tracking-widest text-slate-500">
            <span>{t('quota')}</span>
            <span className="font-mono text-slate-300">
              {limit ? `${(limit - used).toLocaleString()} / ${limit.toLocaleString()}` : `${used.toLocaleString()} · ${t('unlimited')}`}
            </span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-ink-600">
            <div
              className="h-full rounded-full bg-gradient-to-r from-accent-500 to-glow transition-all"
              style={{ width: `${limit ? (1 - ratio) * 100 : 100}%` }}
            />
          </div>
        </div>

        <button onClick={onOpenSettings} className="btn-ghost">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <circle cx="12" cy="12" r="3.2" />
            <path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06A1.7 1.7 0 0 0 15 19.4a1.7 1.7 0 0 0-1 1.55V21a2 2 0 1 1-4 0v-.09A1.7 1.7 0 0 0 9 19.4a1.7 1.7 0 0 0-1.87.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-1.55-1H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.33-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.6h.09A1.7 1.7 0 0 0 10 3.05V3a2 2 0 1 1 4 0v.09A1.7 1.7 0 0 0 15 4.6a1.7 1.7 0 0 0 1.87-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.4 9v.09a1.7 1.7 0 0 0 1.55 1H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.51 1Z" />
          </svg>
          {t('settings')}
        </button>
      </div>
    </header>
  );
}
