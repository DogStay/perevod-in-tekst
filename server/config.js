import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const DATA_DIR = process.env.EHO_DATA_DIR || path.join(root, 'data');
export const STORAGE_DIR = process.env.EHO_STORAGE_DIR || path.join(root, 'storage');
const CONFIG_FILE = path.join(DATA_DIR, 'config.json');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(STORAGE_DIR, { recursive: true });

export const defaultConfig = {
  provider: 'mock',
  baseUrl: '',
  apiKey: '',
  model: '',
  format: 'mp3',
  quotaLimit: 0,
  quotaUsed: 0,
  voices: [
    { id: 'demo-anna', name: 'Анна', language: 'ru', accent: 'нейтральный' },
    { id: 'demo-mark', name: 'Марк', language: 'ru', accent: 'низкий' },
    { id: 'demo-lena', name: 'Lena', language: 'en', accent: 'soft' },
  ],
  bodyTemplate: '',
  headers: '',
};

let cache = null;

export function readConfig() {
  if (cache) return cache;
  try {
    cache = { ...defaultConfig, ...JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8')) };
  } catch {
    cache = { ...defaultConfig };
  }
  return cache;
}

export function writeConfig(patch) {
  const next = { ...readConfig(), ...patch };
  cache = next;
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(next, null, 2));
  return next;
}

/** Конфиг без секретов — то, что можно отдать в браузер. */
export function publicConfig() {
  const c = readConfig();
  return { ...c, apiKey: undefined, hasApiKey: Boolean(c.apiKey) };
}
