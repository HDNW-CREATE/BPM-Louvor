/** Funções puras de confiança do BPM (testáveis sem navegador). */

export type SegmentVerdict = 'agree' | 'half' | 'double' | 'disagree';

/** Metade ou dobro do resultado e quão perto chegou dele (0 a 1). */
export interface OctaveRival {
  relation: 'half' | 'double';
  closeness: number;
}

export const HIGH_CONFIDENCE = 0.8;
const MAX_CONFIDENCE = 0.95;
/** Teto quando há motivo para pedir que a pessoa confira. */
const DOUBTFUL = 0.75;
/** Menos trechos que isso (música de uns 18 s) é pouco para ter certeza. */
const MIN_WINDOWS = 3;

/** Compara o andamento de um trecho com o da música (tolerância relativa de 3%). */
export function compareSegment(main: number, segment: number, tolerance = 0.03): SegmentVerdict {
  const near = (target: number) => Math.abs(segment / target - 1) <= tolerance;
  if (near(main)) return 'agree';
  if (near(main / 2)) return 'half';
  if (near(main * 2)) return 'double';
  return 'disagree';
}

/**
 * Quanto os trechos confirmam o resultado. Metade e dobro contam a favor porque são as mesmas
 * batidas; a dúvida entre eles entra separada, pelo `rival`. Trechos sem ritmo (null: introdução,
 * ministração) não contam contra, mas se forem a maioria a confiança cai.
 */
export function computeConfidence(tempo: number, windows: (number | null)[], rival: OctaveRival | null): number {
  const voiced = windows.filter((w): w is number => w != null);
  if (voiced.length === 0) return 0;
  const agreeing = voiced.filter((w) => compareSegment(tempo, w) !== 'disagree').length;
  let confidence = MAX_CONFIDENCE * Math.sqrt(agreeing / voiced.length);
  const tooShort = windows.length < MIN_WINDOWS;
  const mostlySilent = voiced.length < windows.length / 2;
  const coinToss = rival != null && rival.closeness > 0.9;
  if (tooShort || mostlySilent || coinToss) confidence = Math.min(confidence, DOUBTFUL);
  return roundTo(confidence, 2);
}

/** Metade e dobro têm as mesmas batidas: quando a nota dos dois é parecida, avisamos. */
export function octaveHint(rival: OctaveRival | null): 'half' | 'double' | null {
  return rival && rival.closeness > 0.55 ? rival.relation : null;
}

export function isHighConfidence(confidence: number | null | undefined): boolean {
  return confidence != null && confidence >= HIGH_CONFIDENCE;
}

export function roundTo(value: number, digits: number): number {
  const f = 10 ** digits;
  return Math.round(value * f) / f;
}
