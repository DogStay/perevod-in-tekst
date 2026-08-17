import { useState } from 'react';
import { api } from '../api.js';

export default function SettingsModal({ config, providers, onClose, onSaved, t }) {
  const [form, setForm] = useState({
    provider: config.provider,
    baseUrl: config.baseUrl || '',
    model: config.model || '',
    format: config.format || 'mp3',
    quotaLimit: config.quotaLimit || 0,
    bodyTemplate: config.bodyTemplate || '',
    headers: config.headers || '',
    apiKey: '',
  });
  const [voices, setVoices] = useState(config.voices || []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const current = providers.find((p) => p.id === form.provider) || {};
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const save = async (extra = {}) => {
    setBusy(true);
    setError('');
    try {
      const next = await api.saveConfig({
        ...form,
        quotaLimit: Number(form.quotaLimit) || 0,
        apiKey: form.apiKey || undefined,
        voices,
        ...extra,
      });
      onSaved(next);
      setNotice(t('saved'));
      setTimeout(() => setNotice(''), 1500);
      return next;
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const refreshVoices = async () => {
    setBusy(true);
    setError('');
    try {
      await save();
      const data = await api.voices();
      setVoices(data.voices);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4 backdrop-blur-sm" onClick={onClose}>
      <div className="panel max-h-[90vh] w-full max-w-2xl overflow-y-auto p-6" onClick={(e) => e.stopPropagation()}>
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-xl font-semibold tracking-tight text-white">{t('settings')}</h2>
          <button onClick={onClose} className="btn-ghost px-2 py-1">✕</button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('provider')} full>
            <select value={form.provider} onChange={set('provider')} className="field">
              {providers.map((p) => (
                <option key={p.id} value={p.id}>{p.label}</option>
              ))}
            </select>
          </Field>

          {(current.needsUrl || form.provider !== 'mock') && (
            <Field label={t('baseUrl')} full>
              <input
                value={form.baseUrl}
                onChange={set('baseUrl')}
                placeholder={placeholderFor(form.provider)}
                className="field"
              />
            </Field>
          )}

          {form.provider !== 'mock' && (
            <Field label={`${t('apiKey')}${config.hasApiKey ? ` · ${t('keySaved')}` : ''}`}>
              <input
                type="password"
                value={form.apiKey}
                onChange={set('apiKey')}
                placeholder={config.hasApiKey ? '••••••••••' : 'sk-…'}
                className="field"
                autoComplete="off"
              />
            </Field>
          )}

          {form.provider !== 'mock' && (
            <Field label={t('model')}>
              <input value={form.model} onChange={set('model')} className="field" />
            </Field>
          )}

          <Field label={t('format')}>
            <select value={form.format} onChange={set('format')} className="field">
              <option value="mp3">MP3</option>
              <option value="ogg">OGG</option>
            </select>
          </Field>

          <Field label={t('quotaLimit')}>
            <div className="flex gap-2">
              <input
                type="number"
                min="0"
                value={form.quotaLimit}
                onChange={set('quotaLimit')}
                className="field"
              />
              <button className="btn-ghost shrink-0" onClick={() => save({ resetQuota: true })}>
                {t('resetQuota')}
              </button>
            </div>
          </Field>

          {form.provider === 'custom' && (
            <>
              <Field label={t('bodyTemplate')} full>
                <textarea
                  rows={3}
                  value={form.bodyTemplate}
                  onChange={set('bodyTemplate')}
                  placeholder='{"text": "{{text}}", "voice": "{{voice}}", "speed": {{speed}}}'
                  className="field font-mono text-xs"
                />
              </Field>
              <Field label={t('headers')} full>
                <textarea
                  rows={2}
                  value={form.headers}
                  onChange={set('headers')}
                  placeholder='{"x-api-key": "{{apiKey}}"}'
                  className="field font-mono text-xs"
                />
              </Field>
            </>
          )}
        </div>

        <div className="mt-6">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-sm font-semibold uppercase tracking-widest text-slate-400">{t('voicesList')}</h3>
            <div className="flex gap-2">
              {current.canListVoices && (
                <button className="btn-ghost" onClick={refreshVoices} disabled={busy}>{t('refreshVoices')}</button>
              )}
              <button
                className="btn-ghost"
                onClick={() => setVoices([...voices, { id: '', name: 'Новый голос', language: 'ru' }])}
              >
                {t('addVoice')}
              </button>
            </div>
          </div>

          <div className="space-y-2">
            {voices.map((voice, index) => (
              <div key={index} className="grid grid-cols-[1fr_1fr_5rem_2rem] gap-2">
                <input
                  value={voice.name}
                  onChange={(e) => updateVoice(setVoices, voices, index, { name: e.target.value })}
                  placeholder="Имя"
                  className="field"
                />
                <input
                  value={voice.id}
                  onChange={(e) => updateVoice(setVoices, voices, index, { id: e.target.value })}
                  placeholder="voice id"
                  className="field font-mono text-xs"
                />
                <input
                  value={voice.language || ''}
                  onChange={(e) => updateVoice(setVoices, voices, index, { language: e.target.value })}
                  placeholder="ru"
                  className="field"
                />
                <button
                  className="btn-ghost px-0"
                  onClick={() => setVoices(voices.filter((_, i) => i !== index))}
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        </div>

        {error && <p className="mt-4 rounded-xl bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{error}</p>}

        <div className="mt-6 flex items-center justify-end gap-3">
          {notice && <span className="text-sm text-emerald-400">{notice}</span>}
          <button className="btn-ghost" onClick={onClose}>{t('close')}</button>
          <button className="btn-accent" onClick={() => save()} disabled={busy}>{t('save')}</button>
        </div>
      </div>
    </div>
  );
}

function updateVoice(setVoices, voices, index, patch) {
  setVoices(voices.map((voice, i) => (i === index ? { ...voice, ...patch } : voice)));
}

function Field({ label, children, full }) {
  return (
    <label className={`block ${full ? 'sm:col-span-2' : ''}`}>
      <span className="mb-1.5 block text-xs uppercase tracking-widest text-slate-500">{label}</span>
      {children}
    </label>
  );
}

function placeholderFor(provider) {
  if (provider === 'piper') return 'http://localhost:5000/api/tts';
  if (provider === 'openai') return 'https://api.openai.com';
  if (provider === 'elevenlabs') return 'https://api.elevenlabs.io';
  return 'https://…';
}
