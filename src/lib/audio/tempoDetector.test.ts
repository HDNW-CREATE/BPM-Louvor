import { describe, expect, it } from 'vitest';
import { detectTempo } from './tempoDetector';

const RATE = 24000;

type Voice = 'kick' | 'snare' | 'hat' | 'piano';

/** Monta uma música simples: `pattern(batida)` diz o que toca e em que fração da batida. */
function render(bpm: number, seconds: number, pattern: (beat: number) => [Voice, number][], start = 0.3, level = 1) {
  const out = new Float32Array(RATE * seconds);
  let seed = 7;
  const noise = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return (seed / 2 ** 32) * 2 - 1;
  };
  const sounds: Record<Voice, { length: number; at: (t: number) => number }> = {
    kick: { length: 0.25, at: (t) => 0.8 * Math.exp(-t * 16) * Math.sin(2 * Math.PI * 60 * t) },
    snare: { length: 0.18, at: (t) => 0.5 * Math.exp(-t * 22) * noise() },
    hat: { length: 0.04, at: (t) => 0.12 * Math.exp(-t * 80) * noise() },
    piano: {
      length: 1.2,
      at: (t) => 0.3 * Math.min(1, t / 0.005) * Math.exp(-t * 3) * (Math.sin(2 * Math.PI * 262 * t) + 0.5 * Math.sin(2 * Math.PI * 524 * t)),
    },
  };
  const spb = 60 / bpm;
  for (let beat = 0; start + beat * spb < seconds; beat += 1) {
    for (const [voice, fraction] of pattern(beat)) {
      const from = Math.round((start + (beat + fraction) * spb) * RATE);
      const { length, at } = sounds[voice];
      for (let i = 0; i < length * RATE && from + i < out.length; i += 1) out[from + i] += level * at(i / RATE);
    }
  }
  return out;
}

const band = (beat: number): [Voice, number][] => [[beat % 2 === 0 ? 'kick' : 'snare', 0], ['hat', 0], ['hat', 0.5]];
const pianoOnly = (beat: number): [Voice, number][] =>
  beat % 4 === 0 ? [['piano', 0], ['piano', 0], ['piano', 0.5]] : [['piano', 0]];
const sixEight = (beat: number): [Voice, number][] => [
  [beat % 2 === 0 ? 'kick' : 'snare', 0],
  ['hat', 0],
  ['hat', 1 / 3],
  ['hat', 2 / 3],
];

describe('detectTempo', () => {
  // 63 e 144 ou mais eram impossíveis no detector antigo, que só respondia entre 70 e 140.
  it.each([63, 72, 88, 100, 125, 140, 144, 152])('acerta banda a %i BPM, sem trocar por metade ou dobro', (bpm) => {
    const result = detectTempo(render(bpm, 45, band), RATE);
    expect(result?.tempo).toBeGreaterThan(bpm - 0.3);
    expect(result?.tempo).toBeLessThan(bpm + 0.3);
  });

  it('acerta piano sem bateria', () => {
    expect(detectTempo(render(76, 45, pianoOnly), RATE)?.tempo).toBeCloseTo(76, 0);
  });

  it('conta 6/8 pela semínima pontuada', () => {
    expect(detectTempo(render(58, 45, sixEight), RATE)?.tempo).toBeCloseTo(58, 0);
  });

  it('não depende do volume da gravação', () => {
    expect(detectTempo(render(96, 45, band, 0.3, 0.01), RATE)?.tempo).toBeCloseTo(96, 0);
  });

  it('encontra o momento da batida (erro de até 30 ms)', () => {
    const spb = 60 / 100;
    const offset = detectTempo(render(100, 45, band, 0.25), RATE)?.offset ?? NaN;
    const distance = Math.abs(offset - 0.25) % spb;
    expect(Math.min(distance, spb - distance)).toBeLessThan(0.03);
  });

  it('devolve null para silêncio ou áudio curto demais', () => {
    expect(detectTempo(new Float32Array(RATE * 20), RATE)).toBeNull();
    expect(detectTempo(render(100, 3, band), RATE)).toBeNull();
  });
});
