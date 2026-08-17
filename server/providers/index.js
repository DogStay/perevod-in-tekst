import { synthesize as elevenlabs, listVoices as elevenlabsVoices } from './elevenlabs.js';
import { synthesize as piper } from './piper.js';
import { synthesize as openai } from './openai.js';
import { synthesize as custom } from './custom.js';
import { synthesize as mock } from './mock.js';

/**
 * Единый интерфейс адаптера:
 *   synthesize({ text, voiceId, settings, config }) -> { buffer, ext, contentType }
 *   listVoices(config) -> [{ id, name, language, accent }]
 */
const registry = {
  mock: { label: 'Демо-движок (офлайн)', synthesize: mock, listVoices: null, needsKey: false, needsUrl: false },
  elevenlabs: { label: 'ElevenLabs API', synthesize: elevenlabs, listVoices: elevenlabsVoices, needsKey: true, needsUrl: false },
  piper: { label: 'Piper TTS (локальный сервер)', synthesize: piper, listVoices: null, needsKey: false, needsUrl: true },
  openai: { label: 'OpenAI-совместимый /v1/audio/speech', synthesize: openai, listVoices: null, needsKey: true, needsUrl: false },
  custom: { label: 'Произвольный HTTP-эндпоинт', synthesize: custom, listVoices: null, needsKey: false, needsUrl: true },
};

export function getProvider(name) {
  const p = registry[name];
  if (!p) throw Object.assign(new Error(`Неизвестный бэкенд: ${name}`), { status: 400 });
  return p;
}

export function providerCatalog() {
  return Object.entries(registry).map(([id, p]) => ({
    id,
    label: p.label,
    needsKey: p.needsKey,
    needsUrl: p.needsUrl,
    canListVoices: Boolean(p.listVoices),
  }));
}
