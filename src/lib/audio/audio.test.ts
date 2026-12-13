import { describe, expect, it } from 'vitest';
import { TapTempo } from './tapTempo';
import { beatPhase, beatTimes, effectiveTempo, markerStride, normalizeOffset } from './beatMarkers';
import { compareSegment, computeConfidence, isHighConfidence, octaveHint } from './bpmConfidence';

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
  });

  it('é alta quando os trechos confirmam e baixa quando discordam', () => {
    expect(isHighConfidence(computeConfidence(120, [120, 120.4, 119.8, 60], null))).toBe(true);
    expect(computeConfidence(120, [120, 93, 77, 104], null)).toBeLessThan(0.5);
    expect(computeConfidence(120, [null, null], null)).toBe(0);
  });

  it('pede para conferir em áudio curto, quase sem ritmo ou com metade/dobro empatados', () => {
    expect(isHighConfidence(computeConfidence(120, [120, 120], null))).toBe(false);
    expect(isHighConfidence(computeConfidence(120, [120, null, null, null], null))).toBe(false);
    expect(isHighConfidence(computeConfidence(120, [120, 120, 120], { relation: 'half', closeness: 0.95 }))).toBe(false);
  });

  it('sugere metade/dobro só quando é plausível', () => {
    expect(octaveHint({ relation: 'double', closeness: 0.7 })).toBe('double');
    expect(octaveHint({ relation: 'half', closeness: 0.2 })).toBeNull();
    expect(octaveHint(null)).toBeNull();
  });
});
