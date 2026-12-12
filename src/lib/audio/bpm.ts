import { MAX_BPM, MIN_BPM } from '@/lib/constants';
import { clamp } from '@/lib/utils';
import {
  compareSegment,
  computeConfidence,
  consensusTempo,
  octaveHint,
  roundTo,
  segmentWindows,
  type SegmentVerdict,
} from './bpmConfidence';
import { normalizeOffset } from './beatMarkers';

/**
 * Detecção de BPM com algoritmos clássicos (sem IA): o web-audio-beat-detector
 * passa um filtro passa-baixa, encontra os picos (ataques) e escolhe o intervalo
 * mais frequente entre eles. A parte pesada roda num Web Worker da própria biblioteca.
 */
/**
 * Faixa de busca com exatamente UMA oitava. O detector dobra/divide cada intervalo até cair na
 * faixa; se ela for maior que uma oitava (ex.: 60–190), qualquer música acima de 120 BPM sai pela
 * metade, porque os intervalos de 2, 4 e 8 tempos somam votos para o andamento/2.
 * ~70–140 cobre a maior parte do louvor; fora disso o app sugere ×2 ou ÷2 (veja octaveHint).
 *
 * As bordas ficam fora de números inteiros e de meios (69,8 e 139,6): uma música gravada em
 * exatamente 140 BPM teria os votos divididos entre os baldes de 70 e de 140 e o resultado
 * escaparia para 2/3 (93,3).
 */
const MIN_TEMPO = 69.8;
export const TEMPO_SETTINGS = { minTempo: MIN_TEMPO, maxTempo: MIN_TEMPO * 2 } as const;

export class NoBeatsError extends Error {
  constructor() {
    super('Não encontrei batidas nesse áudio.');
    this.name = 'NoBeatsError';
  }
}

export interface SegmentResult {
  offset: number;
  bpm: number | null;
  verdict: SegmentVerdict;
}

export interface BpmAnalysis {
  /** BPM detectado com 1 casa decimal */
  bpmDetected: number;
  /** BPM exibido (inteiro) */
  bpm: number;
  /** Momento (s) da primeira batida */
  offset: number;
  duration: number;
  /** 0 a 1 */
  confidence: number;
  halfDoubleSuspect: boolean;
  /** Trechos apontaram metade/dobro */
  suggestion: 'half' | 'double' | null;
  /** Resultado perto da borda da faixa: pode ser o dobro (lento) ou a metade (rápido) */
  octaveHint: 'half' | 'double' | null;
  segments: SegmentResult[];
}

interface Estimate {
  /** Início do trecho analisado (s) */
  start: number;
  tempo: number;
  /** Primeira batida, relativa ao início do trecho (s) */
  offset: number;
}

interface GuessResult {
  bpm: number;
  offset: number;
  tempo?: number;
}

type GuessFn = (
  audioBuffer: AudioBuffer,
  offset: number,
  duration: number,
  tempoSettings: { minTempo: number; maxTempo: number },
) => Promise<GuessResult>;

let guessPromise: Promise<GuessFn> | null = null;

/** Carrega a biblioteca só quando a análise começa (ela cria um Web Worker ao ser importada). */
function loadGuess(): Promise<GuessFn> {
  guessPromise ??= import('web-audio-beat-detector').then((mod) => mod.guess as unknown as GuessFn);
  return guessPromise;
}

/** Mesmo passa-baixa que a biblioteca aplica antes de procurar os picos. */
const DETECTOR_LOWPASS_HZ = 240;
/** Abaixo de 0,25 a biblioteca desiste; deixamos folga. */
const MIN_FILTERED_PEAK = 0.5;
const TARGET_FILTERED_PEAK = 0.9;
const MAX_GAIN = 64;
const PEAK_PROBE_RATE = 8000;

/** Maior valor positivo, como a biblioteca mede. */
export function positivePeak(data: Float32Array): number {
  let peak = 0;
  for (let i = 0; i < data.length; i += 1) if (data[i] > peak) peak = data[i];
  return peak;
}

/** Ganho para o pico filtrado chegar perto de 0,9 (1 quando já está alto o bastante ou é silêncio). */
export function detectionGain(filteredPeak: number): number {
  if (filteredPeak <= 0 || filteredPeak >= MIN_FILTERED_PEAK) return 1;
  return Math.min(TARGET_FILTERED_PEAK / filteredPeak, MAX_GAIN);
}

/**
 * O detector ignora áudio cujo sinal filtrado não passa de 0,25. Gravações baixinhas
 * (ao vivo, voz e violão) caem nisso mesmo tendo pulso claro, então subimos o volume antes.
 * O filtro é linear, então aumentar antes ou depois dá no mesmo.
 */
async function normalizeForDetection(buffer: AudioBuffer): Promise<AudioBuffer> {
  // Só para medir o pico: 8 kHz basta para um sinal abaixo de 240 Hz e gasta 1/3 da memória.
  const ctx = new OfflineAudioContext(1, Math.max(1, Math.ceil(buffer.duration * PEAK_PROBE_RATE)), PEAK_PROBE_RATE);
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = DETECTOR_LOWPASS_HZ;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.connect(filter).connect(ctx.destination);
  source.start(0);
  const filtered = await ctx.startRendering();

  const gain = detectionGain(positivePeak(filtered.getChannelData(0)));
  if (gain === 1) return buffer;

  const boosted = new OfflineAudioContext(1, 1, buffer.sampleRate).createBuffer(1, buffer.length, buffer.sampleRate);
  const input = buffer.getChannelData(0);
  const output = boosted.getChannelData(0);
  for (let i = 0; i < input.length; i += 1) output[i] = input[i] * gain;
  return boosted;
}

async function guessTempo(buffer: AudioBuffer, offset: number, duration: number): Promise<GuessResult> {
  const guess = await loadGuess();
  const result = await guess(buffer, offset, duration, { ...TEMPO_SETTINGS });
  return { ...result, tempo: result.tempo ?? result.bpm };
}

export async function analyzeBpm(
  decoded: AudioBuffer,
  onProgress?: (fraction: number) => void,
): Promise<BpmAnalysis> {
  const duration = decoded.duration;
  // Se a medição falhar por qualquer motivo, segue com o áudio original.
  const buffer = await normalizeForDetection(decoded).catch(() => decoded);

  const estimate = async (start: number, length: number): Promise<Estimate | null> => {
    try {
      const r = await guessTempo(buffer, start, length);
      return { start, tempo: r.tempo ?? r.bpm, offset: r.offset };
    } catch {
      return null;
    }
  };

  // 1) Música inteira  2) três trechos de 30 s. O andamento final sai por votação.
  const whole = await estimate(0, duration);
  onProgress?.(0.4);

  const windows = segmentWindows(duration);
  const windowEstimates: (Estimate | null)[] = [];
  for (let i = 0; i < windows.length; i += 1) {
    windowEstimates.push(await estimate(windows[i].offset, windows[i].duration));
    onProgress?.(0.4 + (0.6 * (i + 1)) / windows.length);
  }
  onProgress?.(1);

  const candidates = [whole, ...windowEstimates].filter((e): e is Estimate => e != null);
  const tempo = consensusTempo(candidates.map((c) => c.tempo));
  if (tempo == null) throw new NoBeatsError();

  // Primeira batida: de uma estimativa que concorda (de preferência a da música inteira).
  const anchor = candidates.find((c) => compareSegment(tempo, c.tempo) === 'agree') ?? candidates[0];
  const offset = normalizeOffset(anchor.start + anchor.offset, tempo);

  const segments: SegmentResult[] = windows.map((w, i) => {
    const segmentBpm = windowEstimates[i]?.tempo ?? null;
    return {
      offset: w.offset,
      bpm: segmentBpm == null ? null : roundTo(segmentBpm, 1),
      verdict: compareSegment(tempo, segmentBpm),
    };
  });

  const { confidence, halfDoubleSuspect, suggestion } = computeConfidence(segments.map((s) => s.verdict));

  return {
    bpmDetected: roundTo(clamp(tempo, MIN_BPM, MAX_BPM), 1),
    bpm: Math.round(clamp(tempo, MIN_BPM, MAX_BPM)),
    offset: Math.max(0, roundTo(offset, 3)),
    duration: roundTo(duration, 2),
    confidence,
    halfDoubleSuspect,
    suggestion,
    octaveHint: octaveHint(tempo),
    segments,
  };
}
