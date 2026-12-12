import { describe, expect, it } from 'vitest';
import { TapTempo } from './tapTempo';
import { beatPhase, beatTimes, effectiveTempo, markerStride, normalizeOffset } from './beatMarkers';
import {
  compareSegment,
  computeConfidence,
  consensusTempo,
  octaveHint,
  segmentWindows,
  MIN_DURATION_FOR_SEGMENTS,
} from './bpmConfidence';
import { ANALYSIS_SAMPLE_RATE } from './decode';
import { detectionGain, positivePeak, TEMPO_SETTINGS } from './bpm';

describe('faixa de busca', () => {
  it('tem exatamente uma oitava (senão músicas rápidas saem pela metade)', () => {
    expect(TEMPO_SETTINGS.maxTempo / TEMPO_SETTINGS.minTempo).toBe(2);
  });

  it('não tem borda em BPM inteiro nem em meio (os votos se dividiriam)', () => {
    for (const edge of [TEMPO_SETTINGS.minTempo, TEMPO_SETTINGS.maxTempo]) {
      const frac = edge % 0.5;
      expect(Math.min(frac, 0.5 - frac)).toBeGreaterThan(0.05);
    }
  });

  it('sugere dobro/metade perto das bordas', () => {
    expect(octaveHint(72)).toBe('double');
    expect(octaveHint(100)).toBeNull();
    expect(octaveHint(132)).toBe('half');
  });
});

describe('consensusTempo', () => {
  it('fica com o andamento da maioria quando a música inteira erra (4/3, 8/7…)', () => {
    expect(consensusTempo([96, 72, 72.1, 71.9])).toBeCloseTo(72);
    expect(consensusTempo([99.4, 87, 87, 87])).toBeCloseTo(87);
  });

  it('a música inteira desempata', () => {
    expect(consensusTempo([120, 120.5, 90, 90.2])).toBeCloseTo(120.25);
  });

  it('ignora valores inválidos e devolve null sem estimativas', () => {
    expect(consensusTempo([NaN, 0, 128])).toBe(128);
    expect(consensusTempo([])).toBeNull();
  });
});

describe('preparação para o detector', () => {
  it('usa taxa divisível por 4 (o detector pula sampleRate/4 - 1 amostras após cada pico)', () => {
    expect(Number.isInteger(ANALYSIS_SAMPLE_RATE / 4)).toBe(true);
  });

  it('mede o maior valor positivo, como a biblioteca', () => {
    expect(positivePeak(new Float32Array([-0.9, 0.2, 0.4, -0.1]))).toBeCloseTo(0.4);
    expect(positivePeak(new Float32Array([-0.5, -0.2]))).toBe(0);
  });

  it('só aumenta o volume de áudio baixo, com limite', () => {
    expect(detectionGain(0.8)).toBe(1);
    expect(detectionGain(0.5)).toBe(1);
    expect(detectionGain(0)).toBe(1);
    expect(detectionGain(0.1)).toBeCloseTo(9);
    expect(detectionGain(0.001)).toBe(64);
  });
});

describe('TapTempo', () => {
  it('calcula a média dos intervalos e só fica estável com 4 toques', () => {
    const t = new TapTempo();
    expect(t.tap(0).bpm).toBeNull();
    expect(t.tap(500)).toEqual({ bpm: 120, taps: 2, stable: false });
    t.tap(1000);
    const s = t.tap(1500);
    expect(s).toEqual({ bpm: 120, taps: 4, stable: true });
  });

  it('usa no máximo os últimos 8 toques', () => {
    const t = new TapTempo();
    // 4 toques lentos (60 BPM) seguidos de 8 rápidos (120 BPM)
    let now = 0;
    for (let i = 0; i < 4; i += 1) t.tap((now += 1000));
    let state = t.state();
    for (let i = 0; i < 8; i += 1) state = t.tap((now += 500));
    expect(state.taps).toBe(8);
    expect(state.bpm).toBe(120);
  });

  it('zera se passar 2 s sem tocar', () => {
    const t = new TapTempo();
    t.tap(0);
    t.tap(500);
    t.tap(1000);
    const s = t.tap(3500);
    expect(s.taps).toBe(1);
    expect(s.bpm).toBeNull();
  });
});

describe('marcadores de batida', () => {
  it('gera as batidas a partir do offset', () => {
    const beats = beatTimes(120, 0.25, 2.5, { beatsPerBar: 4 });
    expect(beats.map((b) => b.time)).toEqual([0.25, 0.75, 1.25, 1.75, 2.25]);
    expect(beats.map((b) => b.downbeat)).toEqual([true, false, false, false, true]);
  });

  it('pula batidas em telas estreitas', () => {
    // 4 minutos a 120 BPM = 480 batidas em 320 px -> denso demais
    expect(markerStride(320, 240, 120, 4)).toBeGreaterThan(1);
    expect(markerStride(4000, 60, 60, 4)).toBe(1);
  });

  it('calcula a fase da batida', () => {
    expect(beatPhase(0.5, 120, 0)).toBeCloseTo(0);
    expect(beatPhase(0.75, 120, 0)).toBeCloseTo(0.5);
    expect(normalizeOffset(1.3, 120)).toBeCloseTo(0.3);
  });

  it('usa o andamento detectado quando bate com o BPM salvo', () => {
    expect(effectiveTempo(128, 127.8)).toBeCloseTo(127.8);
    expect(effectiveTempo(64, 127.8)).toBeCloseTo(63.9);
    expect(effectiveTempo(256, 127.8)).toBeCloseTo(255.6);
    expect(effectiveTempo(90, 127.8)).toBe(90);
    expect(effectiveTempo(90, null)).toBe(90);
  });
});

describe('confiança do BPM', () => {
  it('classifica os trechos', () => {
    expect(compareSegment(128, 127)).toBe('agree');
    expect(compareSegment(128, 64.5)).toBe('half');
    expect(compareSegment(128, 255)).toBe('double');
    expect(compareSegment(128, 100)).toBe('disagree');
    expect(compareSegment(128, null)).toBe('failed');
  });

  it('dá alta confiança só quando os três trechos concordam', () => {
    expect(computeConfidence(['agree', 'agree', 'agree']).confidence).toBeGreaterThanOrEqual(0.8);
    const hd = computeConfidence(['agree', 'agree', 'double']);
    expect(hd.confidence).toBeLessThan(0.8);
    expect(hd.halfDoubleSuspect).toBe(true);
    expect(hd.suggestion).toBe('double');
    expect(computeConfidence(['agree', 'disagree', 'disagree']).confidence).toBeLessThan(0.5);
    expect(computeConfidence([]).confidence).toBe(0.5);
  });

  it('escolhe três janelas de 30 s ignorando a introdução', () => {
    expect(segmentWindows(MIN_DURATION_FOR_SEGMENTS - 1)).toEqual([]);
    const w = segmentWindows(240);
    expect(w).toHaveLength(3);
    expect(w[0].offset).toBe(10);
    expect(w.every((x) => x.duration === 30)).toBe(true);
    expect(w[2].offset + w[2].duration).toBeLessThanOrEqual(240);
  });
});
