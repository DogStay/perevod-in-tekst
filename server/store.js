import fs from 'node:fs';
import path from 'node:path';
import { DATA_DIR, STORAGE_DIR } from './config.js';

const HISTORY_FILE = path.join(DATA_DIR, 'history.json');

function load() {
  try {
    return JSON.parse(fs.readFileSync(HISTORY_FILE, 'utf8'));
  } catch {
    return [];
  }
}

let items = load();

function persist() {
  fs.writeFileSync(HISTORY_FILE, JSON.stringify(items, null, 2));
}

export function listItems() {
  return items;
}

export function getItem(id) {
  return items.find((i) => i.id === id);
}

export function upsertItem(item) {
  const index = items.findIndex((i) => i.id === item.id);
  if (index === -1) items.unshift(item);
  else items[index] = item;
  persist();
  return item;
}

export function renameItem(id, title) {
  const item = getItem(id);
  if (!item) return null;
  item.title = title;
  persist();
  return item;
}

export function deleteItem(id) {
  const item = getItem(id);
  if (!item) return false;
  for (const segment of item.segments) removeFile(segment.file);
  items = items.filter((i) => i.id !== id);
  persist();
  return true;
}

export function removeFile(file) {
  if (!file) return;
  const full = path.join(STORAGE_DIR, path.basename(file));
  fs.rm(full, { force: true }, () => {});
}

export function saveAudio(file, buffer) {
  fs.writeFileSync(path.join(STORAGE_DIR, file), buffer);
}

export function readAudio(file) {
  return fs.readFileSync(path.join(STORAGE_DIR, path.basename(file)));
}
