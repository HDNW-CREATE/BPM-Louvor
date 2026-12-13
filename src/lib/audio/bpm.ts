import { MAX_BPM, MIN_BPM } from '@/lib/constants';
import { clamp } from '@/lib/utils';
import { computeConfidence, octaveHint, roundTo } from './bpmConfidence';
import { detectTempo, type TempoResult } from './tempoDetector';

export class NoBeatsError extends Error {
  constructor() {
    super('Não encontrei batidas nesse áudio.');
    this.name = 'NoBeatsError';
  }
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
  /** A metade ou o dobro também seria uma leitura plausível */
  octaveHint: 'half' | 'double' | null;
}

/** Calcula num Web Worker; se o navegador não deixar criar um, calcula aqui mesmo. */
async function runDetector(samples: Float32Array, sampleRate: number): Promise<TempoResult | null> {
  let worker: Worker | null = null;
  try {
    const started = new Worker(new URL('./tempo.worker.ts', import.meta.url), { type: 'module' });
    worker = started;
    return await new Promise<TempoResult | null>((resolve, reject) => {
      started.onmessage = (event: MessageEvent<TempoResult | null>) => resolve(event.data);
      started.onerror = (event) => reject(new Error(event.message));
      started.postMessage({ samples, sampleRate });
    });
  } catch {
    return detectTempo(samples, sampleRate);
  } finally {
    worker?.terminate();
  }
}

export async function analyzeBpm(
  decoded: AudioBuffer,
  onProgress?: (fraction: number) => void,
): Promise<BpmAnalysis> {
  const result = await runDetector(decoded.getChannelData(0), decoded.sampleRate);
  onProgress?.(1);
  if (!result) throw new NoBeatsError();

  const tempo = clamp(result.tempo, MIN_BPM, MAX_BPM);
  return {
    bpmDetected: roundTo(tempo, 1),
    bpm: Math.round(tempo),
    offset: Math.max(0, roundTo(result.offset, 3)),
    duration: roundTo(decoded.duration, 2),
    confidence: computeConfidence(tempo, result.windows.map((w) => w.tempo), result.rival),
    octaveHint: octaveHint(result.rival),
  };
}
