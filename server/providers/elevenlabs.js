const DEFAULT_BASE = 'https://api.elevenlabs.io';

function base(config) {
  return (config.baseUrl || DEFAULT_BASE).replace(/\/+$/, '');
}

export async function synthesize({ text, voiceId, settings, config }) {
  if (!config.apiKey) throw Object.assign(new Error('Не задан API-ключ'), { status: 400 });
  const format = config.format === 'ogg' ? 'ogg' : 'mp3';
  const outputFormat = format === 'ogg' ? 'ogg_vorbis_44100' : 'mp3_44100_128';

  const res = await fetch(`${base(config)}/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=${outputFormat}`, {
    method: 'POST',
    headers: { 'xi-api-key': config.apiKey, 'content-type': 'application/json', accept: 'audio/*' },
    body: JSON.stringify({
      text,
      model_id: config.model || 'eleven_multilingual_v2',
      voice_settings: {
        stability: settings.stability,
        similarity_boost: settings.similarity,
        speed: settings.speed,
      },
    }),
  });

  if (!res.ok) {
    throw Object.assign(new Error(`Ошибка TTS-сервиса (${res.status}): ${await res.text()}`), { status: 502 });
  }
  return {
    buffer: Buffer.from(await res.arrayBuffer()),
    ext: format,
    contentType: format === 'ogg' ? 'audio/ogg' : 'audio/mpeg',
  };
}

export async function listVoices(config) {
  if (!config.apiKey) throw Object.assign(new Error('Не задан API-ключ'), { status: 400 });
  const res = await fetch(`${base(config)}/v1/voices`, { headers: { 'xi-api-key': config.apiKey } });
  if (!res.ok) throw Object.assign(new Error(`Не удалось получить список голосов (${res.status})`), { status: 502 });
  const data = await res.json();
  return (data.voices || []).map((v) => ({
    id: v.voice_id,
    name: v.name,
    language: v.labels?.language || v.fine_tuning?.language || '—',
    accent: v.labels?.accent || v.labels?.description || '',
  }));
}
