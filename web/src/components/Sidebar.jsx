import { useMemo, useState } from 'react';
import WaveformPlayer from './WaveformPlayer.jsx';

export default function Sidebar({ items, activeId, onSelect, onRename, onDelete, onExportAll, t }) {
  const [query, setQuery] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.segments.some((segment) => segment.text.toLowerCase().includes(q))
    );
  }, [items, query]);

  const commitRename = (item) => {
    const title = draft.trim();
    if (title && title !== item.title) onRename(item.id, title);
    setEditingId(null);
  };

  return (
    <aside className="flex h-full w-full flex-col gap-4 border-r border-white/5 bg-ink-850/60 p-4 lg:w-80">
      <div className="flex items-center gap-2">
        <div className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-accent-500 to-glow text-ink-900">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
            <path d="M4 12v2M8 7v10M12 4v16M16 8v8M20 11v3" />
          </svg>
        </div>
        <div className="leading-tight">
          <div className="text-base font-semibold tracking-tight text-white">Eho Studio</div>
          <div className="text-[11px] uppercase tracking-widest text-slate-500">{t('tagline')}</div>
        </div>
      </div>

      <div className="relative">
        <svg
          className="pointer-events-none absolute left-3 top-2.5 text-slate-500"
          width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" strokeLinecap="round" />
        </svg>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('search')}
          className="field pl-9"
        />
      </div>

      <div className="flex items-center justify-between px-1 text-xs uppercase tracking-widest text-slate-500">
        <span>{t('history')}</span>
        <span>{filtered.length}</span>
      </div>

      <div className="-mr-2 flex-1 space-y-2 overflow-y-auto pr-2">
        {filtered.length === 0 && <p className="px-1 py-6 text-sm text-slate-500">{t('empty')}</p>}

        {filtered.map((item) => (
          <div
            key={item.id}
            onClick={() => onSelect(item)}
            className={`group cursor-pointer rounded-xl border p-3 transition ${
              item.id === activeId
                ? 'border-accent-500/50 bg-accent-500/10'
                : 'border-white/5 bg-ink-800/60 hover:border-white/15'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              {editingId === item.id ? (
                <input
                  autoFocus
                  value={draft}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) => setDraft(e.target.value)}
                  onBlur={() => commitRename(item)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') commitRename(item);
                    if (e.key === 'Escape') setEditingId(null);
                  }}
                  className="field px-2 py-1 text-xs"
                />
              ) : (
                <p className="line-clamp-2 text-sm font-medium text-slate-100">{item.title}</p>
              )}

              <div className="flex shrink-0 gap-1 opacity-0 transition group-hover:opacity-100">
                <IconButton
                  title={t('rename')}
                  onClick={(e) => {
                    e.stopPropagation();
                    setDraft(item.title);
                    setEditingId(item.id);
                  }}
                >
                  <path d="M4 20h4L19 9l-4-4L4 16v4Z" />
                </IconButton>
                <IconButton
                  title={t('delete')}
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete(item.id);
                  }}
                >
                  <path d="M5 7h14M10 7V5h4v2m-7 0 1 13h8l1-13" />
                </IconButton>
              </div>
            </div>

            <div className="mt-1 flex items-center gap-2 text-[11px] text-slate-500">
              <span>{new Date(item.createdAt).toLocaleString()}</span>
              {item.voiceName && <span className="truncate">· {item.voiceName}</span>}
            </div>

            {item.segments[0] && (
              <div className="mt-2" onClick={(e) => e.stopPropagation()}>
                <WaveformPlayer url={item.segments[0].url} compact />
              </div>
            )}
          </div>
        ))}
      </div>

      <button className="btn-ghost w-full" onClick={onExportAll} disabled={items.length === 0}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M12 4v11m0 0 4-4m-4 4-4-4M5 19h14" />
        </svg>
        {t('exportAll')}
      </button>
    </aside>
  );
}

function IconButton({ children, ...props }) {
  return (
    <button
      {...props}
      className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
    >
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        {children}
      </svg>
    </button>
  );
}
