/**
 * Офлайн-движок для проверки интерфейса без внешних сервисов.
 * Синтезирует «бормотание»: тон с огибающей на каждый слог исходного текста.
 */
const SAMPLE_RATE = 22050;

function wavHeader(samples) {
  const header = Buffer.alloc(44);
  const dataSize = samples * 2;
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + dataSize, 4);
  header.write('WAVEfmt ', 8);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(1, 22); // моно
  header.writeUInt32LE(SAMPLE_RATE, 24);
  header.writeUInt32LE(SAMPLE_RATE * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(dataSize, 40);
  return header;
}

export async function synthesize({ text, voiceId, settings }) {
  const speed = settings.speed || 1;
  const base = 90 + (hash(voiceId || 'default') % 80); // «тембр» голоса
  const syllables = (text.match(/[аеёиоуыэюяaeiouy]+/gi) || ['—']).slice(0, 900);
  const perSyllable = Math.round((SAMPLE_RATE * 0.16) / speed);
  const total = syllables.length * perSyllable;
  const pcm = Buffer.alloc(total * 2);

  let phase = 0;
  for (let s = 0; s < syllables.length; s++) {
    const pitch = base * (1 + ((hash(syllables[s]) % 24) - 12) / 100);
    for (let i = 0; i < perSyllable; i++) {
      const t = i / perSyllable;
      const envelope = Math.sin(Math.PI * t) ** 1.5;
      phase += (2 * Math.PI * pitch) / SAMPLE_RATE;
      const value =
        Math.sin(phase) * 0.6 + Math.sin(phase * 2) * 0.25 + Math.sin(phase * 3) * 0.15 * (1 - settings.stability);
      pcm.writeInt16LE(Math.max(-1, Math.min(1, value * envelope * 0.5)) * 32767, (s * perSyllable + i) * 2);
    }
  }

  return {
    buffer: Buffer.concat([wavHeader(total), pcm]),
    ext: 'wav',
    contentType: 'audio/wav',
  };
}

function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return Math.abs(h);
}
