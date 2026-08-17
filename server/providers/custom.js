/**
 * Универсальный адаптер: пользователь сам описывает тело запроса шаблоном,
 * например {"text": "{{text}}", "speaker": "{{voice}}", "rate": {{speed}}}.
 * Поддерживаемые подстановки: {{text}} {{voice}} {{speed}} {{stability}} {{similarity}} {{apiKey}}
 */
function fill(template, vars) {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key) => {
    const value = vars[key];
    if (value === undefined) return '';
    // Строки подставляются в JSON-экранированном виде (без внешних кавычек).
    return typeof value === 'string' ? JSON.stringify(value).slice(1, -1) : String(value);
  });
}

export async function synthesize({ text, voiceId, settings, config }) {
  if (!config.baseUrl) throw Object.assign(new Error('Не задан URL эндпоинта'), { status: 400 });
  const vars = {
    text,
    voice: voiceId || '',
    speed: settings.speed,
    stability: settings.stability,
    similarity: settings.similarity,
    apiKey: config.apiKey || '',
  };

  const bodyTemplate = config.bodyTemplate || '{"text": "{{text}}", "voice": "{{voice}}"}';
  let headers = { 'content-type': 'application/json' };
  if (config.headers) {
    try {
      headers = { ...headers, ...JSON.parse(fill(config.headers, vars)) };
    } catch {
      throw Object.assign(new Error('Заголовки должны быть корректным JSON-объектом'), { status: 400 });
    }
  }
  if (config.apiKey && !Object.keys(headers).some((h) => h.toLowerCase() === 'authorization')) {
    headers.authorization = `Bearer ${config.apiKey}`;
  }

  const res = await fetch(config.baseUrl, { method: 'POST', headers, body: fill(bodyTemplate, vars) });
  if (!res.ok) throw Object.assign(new Error(`Эндпоинт вернул ошибку (${res.status}): ${await res.text()}`), { status: 502 });

  const contentType = res.headers.get('content-type') || 'audio/mpeg';
  const ext = contentType.includes('wav') ? 'wav' : contentType.includes('ogg') ? 'ogg' : 'mp3';
  return { buffer: Buffer.from(await res.arrayBuffer()), ext, contentType };
}
