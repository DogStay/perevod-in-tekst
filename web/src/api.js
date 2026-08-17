async function request(url, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: options.body ? { 'content-type': 'application/json', ...options.headers } : options.headers,
  });
  if (res.status === 204) return null;
  const isJson = (res.headers.get('content-type') || '').includes('application/json');
  const payload = isJson ? await res.json() : await res.blob();
  if (!res.ok) throw new Error((isJson && payload.error) || `Ошибка запроса (${res.status})`);
  return payload;
}

export const api = {
  providers: () => request('/api/providers'),
  config: () => request('/api/config'),
  saveConfig: (patch) => request('/api/config', { method: 'PUT', body: JSON.stringify(patch) }),
  voices: () => request('/api/voices'),
  history: () => request('/api/history'),
  rename: (id, title) => request(`/api/history/${id}`, { method: 'PATCH', body: JSON.stringify({ title }) }),
  remove: (id) => request(`/api/history/${id}`, { method: 'DELETE' }),
  generate: (payload) => request('/api/tts', { method: 'POST', body: JSON.stringify(payload) }),
  regenerate: (itemId, segmentId, payload) =>
    request(`/api/tts/${itemId}/segments/${segmentId}`, { method: 'POST', body: JSON.stringify(payload) }),
  exportZip: async (ids) => {
    const blob = await request('/api/export', { method: 'POST', body: JSON.stringify({ ids }) });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'eho-studio-export.zip';
    a.click();
    URL.revokeObjectURL(url);
  },
};

/** Разбивка длинного текста на предложения (с учётом сокращений вида «т.д.»). */
export function splitSentences(text) {
  const parts = String(text)
    .replace(/\s+/g, ' ')
    .trim()
    .split(/(?<=[.!?…])\s+(?=[«"(\p{Lu}\p{Nd}])/gu)
    .map((s) => s.trim())
    .filter(Boolean);
  return parts.length ? parts : [];
}
