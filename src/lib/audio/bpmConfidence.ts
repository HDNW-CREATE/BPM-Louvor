/** Funções puras de confiança do BPM (testáveis sem navegador). */

export type SegmentVerdict = 'agree' | 'half' | 'double' | 'disagree' | 'failed';

export interface SegmentWindow {
  offset: number;
  duration: number;
}

export const INTRO_SECONDS = 10;
export const SEGMENT_SECONDS = 30;
/** Abaixo disso não dá para comparar trechos com segurança. */
export const MIN_DURATION_FOR_SEGMENTS = INTRO_SECONDS + SEGMENT_SECONDS + 5;
export const HIGH_CONFIDENCE = 0.8;

/**
 * Três trechos de ~30 s: início (pulando a introdução), meio e fim (evitando o fade-out).
 */
export function segmentWindows(duration: number): SegmentWindow[] {
  if (!Number.isFinite(duration) || duration < MIN_DURATION_FOR_SEGMENTS) return [];
  const length = SEGMENT_SECONDS;
  const start = INTRO_SECONDS;
  const tail = Math.min(5, duration * 0.05);
  const end = Math.max(start, duration - length - tail);
  const middle = (start + end) / 2;
  return [start, middle, end].map((offset) => ({
    offset,
    duration: Math.min(length, duration - offset),
  }));
}

export function compareSegment(main: number, segment: number | null, tolerance = 2): SegmentVerdict {
  if (segment == null || !Number.isFinite(segment)) return 'failed';
  if (Math.abs(segment - main) <= tolerance) return 'agree';
  if (Math.abs(segment - main / 2) <= tolerance) return 'half';
  if (Math.abs(segment - main * 2) <= tolerance) return 'double';
  return 'disagree';
}

/**
 * Escolhe o andamento em que mais estimativas concordam (± tolerância) e devolve a média
 * desse grupo. A primeira estimativa (a da música inteira) desempata.
 *
 * Por que votar: na música inteira o detector para nos 30 primeiros picos que acha com
 * limiar alto, ou seja, só as batidas mais fortes e espalhadas. Aí às vezes o intervalo
 * mais comum é de 3 ou 7 tempos e o resultado sai em 4/3 ou 8/7 do certo. Trechos de 30 s
 * usam todas as batidas e erram bem menos.
 */
export function consensusTempo(candidates: number[], tolerance = 2): number | null {
  const valid = candidates.filter((c) => Number.isFinite(c) && c > 0);
  if (valid.length === 0) return null;
  let best = valid[0];
  let bestVotes = 0;
  for (const c of valid) {
    const votes = valid.filter((o) => Math.abs(o - c) <= tolerance).length;
    if (votes > bestVotes) {
      best = c;
      bestVotes = votes;
    }
  }
  const group = valid.filter((o) => Math.abs(o - best) <= tolerance);
  return group.reduce((sum, v) => sum + v, 0) / group.length;
}

/** Abaixo disso o louvor pode ser o dobro; acima, a metade (a análise busca entre ~70 e ~140). */
export const OCTAVE_HINT_LOW = 80;
export const OCTAVE_HINT_HIGH = 125;

/**
 * Metade e dobro têm as mesmas batidas; só quem escuta decide. Perto das bordas da faixa
 * avisamos que a outra leitura também é possível.
 */
export function octaveHint(bpm: number): 'half' | 'double' | null {
  if (!Number.isFinite(bpm)) return null;
  if (bpm < OCTAVE_HINT_LOW) return 'double';
  if (bpm > OCTAVE_HINT_HIGH) return 'half';
  return null;
}

export interface ConfidenceResult {
  confidence: number;
  /** Algum trecho deu metade ou dobro do resultado principal */
  halfDoubleSuspect: boolean;
  /** Sugestão de correção quando os trechos apontam para metade/dobro */
  suggestion: 'half' | 'double' | null;
}

const WEIGHTS: Record<SegmentVerdict, number> = {
  agree: 1,
  half: 0.4,
  double: 0.4,
  failed: 0.3,
  disagree: 0,
};

export function computeConfidence(verdicts: SegmentVerdict[]): ConfidenceResult {
  if (verdicts.length === 0) {
    return { confidence: 0.5, halfDoubleSuspect: false, suggestion: null };
  }
  const score = verdicts.reduce((sum, v) => sum + WEIGHTS[v], 0) / verdicts.length;
  const confidence = Math.round(score * 0.95 * 100) / 100;
  const halves = verdicts.filter((v) => v === 'half').length;
  const doubles = verdicts.filter((v) => v === 'double').length;
  const halfDoubleSuspect = halves + doubles > 0;
  let suggestion: ConfidenceResult['suggestion'] = null;
  if (halfDoubleSuspect) suggestion = doubles >= halves ? 'double' : 'half';
  return { confidence, halfDoubleSuspect, suggestion };
}

export function isHighConfidence(confidence: number | null | undefined): boolean {
  return confidence != null && confidence >= HIGH_CONFIDENCE;
}

export function roundTo(value: number, digits: number): number {
  const f = 10 ** digits;
  return Math.round(value * f) / f;
}
