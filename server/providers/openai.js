const DEFAULT_BASE = 'https://api.openai.com';

/** Любой сервис с эндпоинтом /v1/audio/speech (OpenAI, LocalAI, Kokoro-FastAPI и т.п.). */
export async function synthesize({ text, voiceId, settings, config }) {
  const url = (config.baseUrl || DEFAULT_BASE).replace(/\/+$/, '') + '/v1/audio/speech';
  const format = config.format === 'ogg' ? 'opus' : 'mp3';

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(config.apiKey ? { authorization: `Bearer ${config.apiKey}` } : {}),
    },
    body: JSON.stringify({
      model: config.model || 'tts-1',
      voice: voiceId || 'alloy',
      input: text,
      speed: settings.speed,
      response_format: format,
    }),
  });

  if (!res.ok) throw Object.assign(new Error(`Ошибка TTS-сервиса (${res.status}): ${await res.text()}`), { status: 502 });
  return {
    buffer: Buffer.from(await res.arrayBuffer()),
    ext: format === 'opus' ? 'ogg' : 'mp3',
    contentType: format === 'opus' ? 'audio/ogg' : 'audio/mpeg',
  };
}
