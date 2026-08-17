import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api, splitSentences } from './api.js';
import { useI18n } from './i18n.js';
import Sidebar from './components/Sidebar.jsx';
import TopBar from './components/TopBar.jsx';
import SettingsModal from './components/SettingsModal.jsx';
import VoiceSelect from './components/VoiceSelect.jsx';
import Slider from './components/Slider.jsx';
import WaveformPlayer from './components/WaveformPlayer.jsx';

const DEFAULT_SETTINGS = { speed: 1, stability: 0.5, similarity: 0.75, volume: 1 };

const loadLocal = (key, fallback) => {
  try {
    return { ...fallback, ...JSON.parse(localStorage.getItem(key) || '{}') };
  } catch {
    return fallback;
  }
};

export default function App() {
  const { locale, setLocale, t } = useI18n();
  const [config, setConfig] = useState(null);
  const [providers, setProviders] = useState([]);
  const [items, setItems] = useState([]);
  const [active, setActive] = useState(null);
  const [text, setText] = useState(() => localStorage.getItem('eho.draft') || '');
  const [settings, setSettings] = useState(() => loadLocal('eho.settings', DEFAULT_SETTINGS));
  const [voiceId, setVoiceId] = useState(() => localStorage.getItem('eho.voice') || '');
  const [splitMode, setSplitMode] = useState(() => localStorage.getItem('eho.split') === '1');
  const [busy, setBusy] = useState(false);
  const [busySegment, setBusySegment] = useState(null);
  const [error, setError] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const [dragging, setDragging] = useState(false);
  const dragDepth = useRef(0);

  useEffect(() => {
    Promise.all([api.config(), api.providers(), api.history()])
      .then(([cfg, provs, history]) => {
        setConfig(cfg);
        setProviders(provs);
        setItems(history);
        setActive(history[0] || null);
        if (!localStorage.getItem('eho.voice') && cfg.voices?.[0]) setVoiceId(cfg.voices[0].id);
      })
      .catch((e) => setError(e.message));
  }, []);

  useEffect(() => localStorage.setItem('eho.draft', text), [text]);
  useEffect(() => localStorage.setItem('eho.settings', JSON.stringify(settings)), [settings]);
  useEffect(() => localStorage.setItem('eho.voice', voiceId), [voiceId]);
  useEffect(() => localStorage.setItem('eho.split', splitMode ? '1' : '0'), [splitMode]);

  const voices = config?.voices || [];
  const selectedVoice = voices.find((v) => v.id === voiceId);
  const sentences = useMemo(() => splitSentences(text), [text]);

  const generate = async () => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setBusy(true);
    setError('');
    try {
      const payload = {
        segments: splitMode && sentences.length > 1 ? sentences : [trimmed],
        voiceId,
        voiceName: selectedVoice?.name || '',
        settings,
        title: trimmed.slice(0, 60),
      };
      const { item, config: cfg } = await api.generate(payload);
      setConfig(cfg);
      setItems((prev) => [item, ...prev.filter((i) => i.id !== item.id)]);
      setActive(item);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const regenerateSegment = async (segment) => {
    if (!active) return;
    setBusySegment(segment.id);
    setError('');
    try {
      const { item, config: cfg } = await api.regenerate(active.id, segment.id, {
        settings,
        voiceId: voiceId || active.voiceId,
        text: segment.text,
      });
      setConfig(cfg);
      setActive(item);
      setItems((prev) => prev.map((i) => (i.id === item.id ? item : i)));
    } catch (e) {
      setError(e.message);
    } finally {
      setBusySegment(null);
    }
  };

  const rename = async (id, title) => {
    const item = await api.rename(id, title);
    setItems((prev) => prev.map((i) => (i.id === id ? item : i)));
    if (active?.id === id) setActive(item);
  };

  const remove = async (id) => {
    await api.remove(id);
    setItems((prev) => {
      const next = prev.filter((i) => i.id !== id);
      if (active?.id === id) setActive(next[0] || null);
      return next;
    });
  };

  const readFile = useCallback(async (file) => {
    if (!file) return;
    if (!/\.(txt|md|srt|text)$/i.test(file.name) && !file.type.startsWith('text/')) {
      setError('Поддерживаются только текстовые файлы (.txt, .md)');
      return;
    }
    setText(await file.text());
    setError('');
  }, []);

  const onDrop = (e) => {
    e.preventDefault();
    dragDepth.current = 0;
    setDragging(false);
    readFile(e.dataTransfer.files?.[0]);
  };

  if (!config) {
    return <div className="grid h-full place-items-center text-slate-500">…</div>;
  }

  const quotaLeft = config.quotaLimit ? config.quotaLimit - config.quotaUsed : Infinity;
  const overQuota = text.trim().length > quotaLeft;

  return (
    <div
      className="flex h-full flex-col lg:flex-row"
      onDragEnter={(e) => {
        e.preventDefault();
        dragDepth.current += 1;
        setDragging(true);
      }}
      onDragOver={(e) => e.preventDefault()}
      onDragLeave={() => {
        dragDepth.current -= 1;
        if (dragDepth.current <= 0) setDragging(false);
      }}
      onDrop={onDrop}
    >
      <Sidebar
        items={items}
        activeId={active?.id}
        onSelect={setActive}
        onRename={rename}
        onDelete={remove}
        onExportAll={() => api.exportZip(items.map((i) => i.id)).catch((e) => setError(e.message))}
        t={t}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          locale={locale}
          setLocale={setLocale}
          config={config}
          onOpenSettings={() => setShowSettings(true)}
          t={t}
        />

        <main className="flex-1 overflow-y-auto px-6 py-6">
          <div className="mx-auto grid max-w-5xl gap-6">
            <section className="panel p-5">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-xs uppercase tracking-widest text-slate-500">{t('text')}</h2>
                <span className={`font-mono text-xs ${overQuota ? 'text-rose-400' : 'text-slate-500'}`}>
                  {text.length.toLocaleString()} {t('chars')}
                  {sentences.length > 1 && ` · ${sentences.length}`}
                </span>
              </div>

              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={t('placeholder')}
                rows={9}
                className="field resize-y text-base leading-relaxed"
              />

              <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
                <VoiceSelect
                  voices={voices}
                  value={voiceId}
                  onChange={(voice) => setVoiceId(voice.id)}
                  label={t('voice')}
                  emptyLabel={t('noVoices')}
                />

                <div className="grid gap-4 sm:grid-cols-3">
                  <Slider
                    label={t('speed')}
                    min={0.5} max={2} step={0.05}
                    value={settings.speed}
                    onChange={(speed) => setSettings({ ...settings, speed })}
                    format={(v) => `${v.toFixed(2)}×`}
                  />
                  <Slider
                    label={t('stability')}
                    min={0} max={1} step={0.05}
                    value={settings.stability}
                    onChange={(stability) => setSettings({ ...settings, stability })}
                    format={(v) => `${Math.round(v * 100)}%`}
                  />
                  <Slider
                    label={t('volume')}
                    min={0} max={1} step={0.05}
                    value={settings.volume}
                    onChange={(volume) => setSettings({ ...settings, volume })}
                    format={(v) => `${Math.round(v * 100)}%`}
                  />
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
                <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-400">
                  <input
                    type="checkbox"
                    checked={splitMode}
                    onChange={(e) => setSplitMode(e.target.checked)}
                    className="h-4 w-4 rounded border-white/20 bg-ink-850 accent-sky-500"
                  />
                  {t('splitMode')}
                </label>

                <button
                  onClick={generate}
                  disabled={busy || !text.trim() || overQuota}
                  className="btn-accent px-8 py-3 text-base"
                >
                  {busy ? t('generating') : t('generate')}
                </button>
              </div>

              {error && (
                <p className="mt-4 rounded-xl bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{error}</p>
              )}
            </section>

            {active && (
              <section className="panel p-5">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-xs uppercase tracking-widest text-slate-500">{t('result')}</h2>
                    <p className="mt-1 text-lg font-semibold tracking-tight text-white">{active.title}</p>
                  </div>
                  <button className="btn-ghost" onClick={() => api.exportZip([active.id]).catch((e) => setError(e.message))}>
                    {t('download')} .zip
                  </button>
                </div>

                <div className="space-y-3">
                  {active.segments.map((segment, index) => (
                    <div key={segment.id} className="rounded-xl border border-white/5 bg-ink-850/60 p-4">
                      {active.segments.length > 1 && (
                        <div className="mb-2 flex items-start gap-3">
                          <span className="mt-0.5 rounded-md bg-white/5 px-2 py-0.5 font-mono text-[11px] text-slate-400">
                            {String(index + 1).padStart(2, '0')}
                          </span>
                          <p className="flex-1 text-sm text-slate-300">{segment.text}</p>
                        </div>
                      )}

                      <WaveformPlayer url={segment.url} volume={settings.volume} />

                      <div className="mt-2 flex flex-wrap justify-end gap-2">
                        <a href={segment.url} download={`eho-${index + 1}.${segment.ext}`} className="btn-ghost">
                          {t('download')} .{segment.ext}
                        </a>
                        <button
                          className="btn-ghost"
                          onClick={() => regenerateSegment(segment)}
                          disabled={busySegment === segment.id}
                        >
                          {busySegment === segment.id ? t('generating') : t('regenerate')}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        </main>
      </div>

      {dragging && (
        <div className="pointer-events-none fixed inset-0 z-40 grid place-items-center bg-ink-900/80 backdrop-blur-sm">
          <div className="rounded-2xl border-2 border-dashed border-accent-500/60 px-10 py-8 text-lg text-accent-400">
            {t('dropHere')}
          </div>
        </div>
      )}

      {showSettings && (
        <SettingsModal
          config={config}
          providers={providers}
          onClose={() => setShowSettings(false)}
          onSaved={(cfg) => {
            setConfig(cfg);
            if (!cfg.voices?.some((v) => v.id === voiceId)) setVoiceId(cfg.voices?.[0]?.id || '');
          }}
          t={t}
        />
      )}
    </div>
  );
}
