import express from 'express';
import path from 'node:path';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { readConfig, writeConfig, publicConfig, STORAGE_DIR } from './config.js';
import { getProvider, providerCatalog } from './providers/index.js';
import { createZip } from './zip.js';
import * as store from './store.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const app = express();
app.use(express.json({ limit: '5mb' }));

const PORT = Number(process.env.PORT || 5175);

const clampSettings = (s = {}) => ({
  speed: clamp(s.speed ?? 1, 0.5, 2),
  stability: clamp(s.stability ?? 0.5, 0, 1),
  similarity: clamp(s.similarity ?? 0.75, 0, 1),
  volume: clamp(s.volume ?? 1, 0, 1.5),
});

function clamp(value, min, max) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : min;
}

const asyncRoute = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

/** Синтез одного фрагмента: дергает адаптер и кладёт файл на диск. */
async function renderSegment(text, voiceId, settings) {
  const config = readConfig();
  const provider = getProvider(config.provider);
  const { buffer, ext, contentType } = await provider.synthesize({ text, voiceId, settings, config });
  const file = `${crypto.randomUUID()}.${ext}`;
  store.saveAudio(file, buffer);
  writeConfig({ quotaUsed: (config.quotaUsed || 0) + text.length });
  return { file, ext, contentType, bytes: buffer.length };
}

app.get('/api/providers', (req, res) => res.json(providerCatalog()));

app.get('/api/config', (req, res) => res.json(publicConfig()));

app.put('/api/config', (req, res) => {
  const body = req.body || {};
  const patch = {};
  for (const key of ['provider', 'baseUrl', 'model', 'format', 'bodyTemplate', 'headers']) {
    if (typeof body[key] === 'string') patch[key] = body[key];
  }
  if (typeof body.quotaLimit === 'number') patch.quotaLimit = Math.max(0, body.quotaLimit);
  if (body.resetQuota) patch.quotaUsed = 0;
  // Пустая строка ключа означает «не менять»; null — стереть.
  if (body.apiKey) patch.apiKey = body.apiKey;
  if (body.apiKey === null) patch.apiKey = '';
  if (Array.isArray(body.voices)) patch.voices = body.voices;
  writeConfig(patch);
  res.json(publicConfig());
});

app.get(
  '/api/voices',
  asyncRoute(async (req, res) => {
    const config = readConfig();
    const provider = getProvider(config.provider);
    if (!provider.listVoices) return res.json({ voices: config.voices || [], remote: false });
    const voices = await provider.listVoices(config);
    writeConfig({ voices });
    res.json({ voices, remote: true });
  })
);

app.post(
  '/api/tts',
  asyncRoute(async (req, res) => {
    const { segments, voiceId, voiceName, title } = req.body || {};
    if (!Array.isArray(segments) || segments.length === 0) {
      return res.status(400).json({ error: 'Нужен хотя бы один фрагмент текста' });
    }
    const settings = clampSettings(req.body.settings);
    const config = readConfig();

    if (config.quotaLimit > 0) {
      const requested = segments.join('').length;
      if (config.quotaUsed + requested > config.quotaLimit) {
        return res.status(429).json({ error: 'Лимит символов исчерпан — увеличьте квоту в настройках' });
      }
    }

    const item = {
      id: crypto.randomUUID(),
      title: title || segments[0].slice(0, 60),
      createdAt: new Date().toISOString(),
      provider: config.provider,
      voiceId: voiceId || '',
      voiceName: voiceName || '',
      settings,
      segments: [],
    };

    for (const text of segments) {
      const trimmed = String(text).trim();
      if (!trimmed) continue;
      const { file, ext } = await renderSegment(trimmed, item.voiceId, settings);
      item.segments.push({ id: crypto.randomUUID(), text: trimmed, file, ext, url: `/audio/${file}` });
    }

    store.upsertItem(item);
    res.json({ item, config: publicConfig() });
  })
);

app.post(
  '/api/tts/:itemId/segments/:segmentId',
  asyncRoute(async (req, res) => {
    const item = store.getItem(req.params.itemId);
    if (!item) return res.status(404).json({ error: 'Запись не найдена' });
    const segment = item.segments.find((s) => s.id === req.params.segmentId);
    if (!segment) return res.status(404).json({ error: 'Фрагмент не найден' });

    const settings = clampSettings(req.body?.settings || item.settings);
    const text = String(req.body?.text || segment.text).trim();
    const { file, ext } = await renderSegment(text, req.body?.voiceId || item.voiceId, settings);

    store.removeFile(segment.file);
    Object.assign(segment, { text, file, ext, url: `/audio/${file}` });
    store.upsertItem(item);
    res.json({ item, config: publicConfig() });
  })
);

app.get('/api/history', (req, res) => res.json(store.listItems()));

app.patch('/api/history/:id', (req, res) => {
  const item = store.renameItem(req.params.id, String(req.body?.title || '').slice(0, 120));
  if (!item) return res.status(404).json({ error: 'Запись не найдена' });
  res.json(item);
});

app.delete('/api/history/:id', (req, res) => {
  if (!store.deleteItem(req.params.id)) return res.status(404).json({ error: 'Запись не найдена' });
  res.status(204).end();
});

app.post('/api/export', (req, res) => {
  const ids = Array.isArray(req.body?.ids) && req.body.ids.length ? req.body.ids : store.listItems().map((i) => i.id);
  const entries = [];
  for (const id of ids) {
    const item = store.getItem(id);
    if (!item) continue;
    const folder = safeName(item.title) || item.id.slice(0, 8);
    item.segments.forEach((segment, index) => {
      try {
        entries.push({
          name: `${folder}/${String(index + 1).padStart(3, '0')}.${segment.ext}`,
          data: store.readAudio(segment.file),
          date: new Date(item.createdAt),
        });
      } catch {
        /* файл мог быть удалён вручную — пропускаем */
      }
    });
    entries.push({ name: `${folder}/text.txt`, data: Buffer.from(item.segments.map((s) => s.text).join('\n\n'), 'utf8') });
  }
  if (!entries.length) return res.status(400).json({ error: 'Нечего экспортировать' });

  const zip = createZip(entries);
  res.setHeader('content-type', 'application/zip');
  res.setHeader('content-disposition', 'attachment; filename="eho-studio-export.zip"');
  res.send(zip);
});

function safeName(name) {
  return String(name || '')
    .replace(/[\\/:*?"<>|]+/g, '_')
    .trim()
    .slice(0, 50);
}

app.use('/audio', express.static(STORAGE_DIR, { maxAge: '1h' }));

// Собранный фронтенд, если он есть.
const dist = path.join(root, 'dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get(/^\/(?!api|audio).*/, (req, res) => res.sendFile(path.join(dist, 'index.html')));
}

app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.message || 'Внутренняя ошибка' });
});

app.listen(PORT, () => console.log(`Eho Studio API: http://localhost:${PORT}`));
