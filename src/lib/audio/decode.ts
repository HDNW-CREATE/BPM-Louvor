/**
 * Taxa usada na análise: leve e mais que suficiente para achar batidas (o detector só olha
 * abaixo de 240 Hz).
 *
 * IMPORTANTE: precisa ser divisível por 4. Depois de cada pico o web-audio-beat-detector pula
 * `sampleRate / 4 - 1` amostras; com 22.050 Hz esse salto é fracionário, todos os índices
 * seguintes viram decimais e nenhum outro pico é encontrado ("sem batidas", e bem devagar).
 */
export const ANALYSIS_SAMPLE_RATE = 24000;

export class AudioDecodeError extends Error {
  constructor(message = 'Não consegui ler esse arquivo de áudio.') {
    super(message);
    this.name = 'AudioDecodeError';
  }
}

type WebkitWindow = Window & { webkitAudioContext?: typeof AudioContext };

function getAudioContextCtor(): typeof AudioContext | undefined {
  return window.AudioContext ?? (window as WebkitWindow).webkitAudioContext;
}

/** Junta todos os canais em um só (média simples). */
function mixToMono(source: AudioBuffer, ctx: BaseAudioContext): AudioBuffer {
  if (source.numberOfChannels === 1) return source;
  const length = source.length;
  const mono = ctx.createBuffer(1, length, source.sampleRate);
  const out = mono.getChannelData(0);
  const channels = source.numberOfChannels;
  for (let c = 0; c < channels; c += 1) {
    const data = source.getChannelData(c);
    for (let i = 0; i < length; i += 1) out[i] += data[i];
  }
  const scale = 1 / channels;
  for (let i = 0; i < length; i += 1) out[i] *= scale;
  return mono;
}

/** Plano B: decodifica na taxa original e reamostra para mono na taxa de análise com OfflineAudioContext. */
async function decodeWithAudioContextAndResample(file: Blob, sampleRate: number): Promise<AudioBuffer> {
  const Ctor = getAudioContextCtor();
  if (!Ctor) throw new AudioDecodeError('Seu navegador não tem suporte a áudio (Web Audio API).');
  const ctx = new Ctor();
  try {
    const decoded = await ctx.decodeAudioData(await file.arrayBuffer());
    const length = Math.max(1, Math.ceil(decoded.duration * sampleRate));
    const offline = new OfflineAudioContext(1, length, sampleRate);
    const source = offline.createBufferSource();
    source.buffer = decoded;
    source.connect(offline.destination);
    source.start(0);
    return await offline.startRendering();
  } finally {
    void ctx.close().catch(() => undefined);
  }
}

/**
 * Lê o arquivo, decodifica e devolve um AudioBuffer mono na taxa de análise (24 kHz).
 * O decodeAudioData de um OfflineAudioContext já reamostra para a taxa do contexto,
 * o que economiza memória em músicas longas.
 */
export async function decodeToMono(file: Blob, sampleRate = ANALYSIS_SAMPLE_RATE): Promise<AudioBuffer> {
  if (typeof OfflineAudioContext === 'undefined') {
    throw new AudioDecodeError('Seu navegador não tem suporte a áudio (Web Audio API).');
  }
  try {
    const offline = new OfflineAudioContext(1, 1, sampleRate);
    const decoded = await offline.decodeAudioData(await file.arrayBuffer());
    if (decoded.length === 0 || decoded.duration === 0) throw new AudioDecodeError('O arquivo está vazio.');
    return mixToMono(decoded, offline);
  } catch (firstError) {
    if (firstError instanceof AudioDecodeError) throw firstError;
    try {
      return await decodeWithAudioContextAndResample(file, sampleRate);
    } catch {
      throw new AudioDecodeError();
    }
  }
}
