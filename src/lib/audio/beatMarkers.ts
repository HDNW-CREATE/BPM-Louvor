/** Posições das batidas a partir do BPM e do offset (momento da primeira batida). */

export function secondsPerBeat(bpm: number): number {
  return 60 / bpm;
}

/** Normaliza o offset para dentro do primeiro intervalo de batida. */
export function normalizeOffset(offset: number, bpm: number): number {
  const spb = secondsPerBeat(bpm);
  if (!Number.isFinite(offset) || spb <= 0) return 0;
  const r = offset % spb;
  return r < 0 ? r + spb : r;
}

export interface Beat {
  time: number;
  index: number;
  downbeat: boolean;
}

export function beatTimes(
  bpm: number,
  offset: number,
  duration: number,
  options: { beatsPerBar?: number; every?: number } = {},
): Beat[] {
  if (!(bpm > 0) || !(duration > 0)) return [];
  const beatsPerBar = Math.max(1, options.beatsPerBar ?? 4);
  const every = Math.max(1, Math.round(options.every ?? 1));
  const spb = secondsPerBeat(bpm);
  const start = Math.max(0, offset);
  const beats: Beat[] = [];
  for (let index = 0; ; index += every) {
    const time = start + index * spb;
    if (time > duration) break;
    beats.push({ time, index, downbeat: index % beatsPerBar === 0 });
    if (beats.length > 20000) break;
  }
  return beats;
}

/**
 * Quantas batidas pular entre marcadores para não virar um borrão em telas estreitas.
 * Retorna 1 (toda batida), beatsPerBar (só o "um" do compasso) ou múltiplos de compasso.
 */
export function markerStride(widthPx: number, duration: number, bpm: number, beatsPerBar = 4, minGapPx = 5): number {
  if (!(widthPx > 0) || !(duration > 0) || !(bpm > 0)) return 1;
  const totalBeats = (duration / 60) * bpm;
  const pxPerBeat = widthPx / totalBeats;
  if (pxPerBeat >= minGapPx) return 1;
  let stride = beatsPerBar;
  while (pxPerBeat * stride < minGapPx && stride < 4096) stride *= 2;
  return stride;
}

/** Fase dentro da batida atual: 0 exatamente na batida, perto de 1 logo antes da próxima. */
export function beatPhase(time: number, bpm: number, offset: number): number {
  const spb = secondsPerBeat(bpm);
  if (!(spb > 0)) return 0;
  const x = (time - offset) / spb;
  return x - Math.floor(x);
}

/**
 * Andamento "real" para sincronizar clique e marcadores. O BPM salvo é inteiro,
 * mas o detectado tem casa decimal: usar o detectado evita que o clique escorregue
 * ao longo da música (desde que o BPM salvo seja ele mesmo, a metade ou o dobro).
 */
export function effectiveTempo(bpm: number, bpmDetected: number | null | undefined): number {
  if (bpmDetected == null || !(bpmDetected > 0)) return bpm;
  for (const ratio of [1, 0.5, 2]) {
    const candidate = bpmDetected * ratio;
    if (Math.abs(candidate - bpm) < 1) return candidate;
  }
  return bpm;
}
