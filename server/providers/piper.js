/**
 * Локальный Piper TTS HTTP-сервер (например, `python -m piper.http_server`).
 * Ожидает POST с JSON {text, voice, length_scale} и отдаёт WAV.
 */
export async function synthesize({ text, voiceId, settings, config }) {
  if (!config.baseUrl) throw Object.assign(new Error('Не задан URL Piper-сервера'), { status: 400 });
  const url = config.baseUrl.replace(/\/+$/, '');
  const speed = settings.speed || 1;

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      text,
      voice: voiceId || config.model || undefined,
      // Piper масштабирует длительность, поэтому величина обратна скорости.
      length_scale: Number((1 / speed).toFixed(3)),
      noise_scale: Number((1 - settings.stability).toFixed(3)),
    }),
  });

  if (!res.ok) throw Object.assign(new Error(`Piper вернул ошибку (${res.status}): ${await res.text()}`), { status: 502 });
  return { buffer: Buffer.from(await res.arrayBuffer()), ext: 'wav', contentType: 'audio/wav' };
}
