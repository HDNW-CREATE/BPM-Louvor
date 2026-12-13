import { describe, expect, it } from 'vitest';
import { clickGain, DEFAULT_VOLUMES, musicGain, parseVolumes } from './volume';

describe('volumes separados', () => {
  it('vai do silêncio ao máximo, sempre subindo', () => {
    for (const gain of [musicGain, clickGain]) {
      expect(gain(0)).toBe(0);
      for (let level = 5; level <= 100; level += 5) expect(gain(level)).toBeGreaterThan(gain(level - 5));
    }
    expect(musicGain(100)).toBe(1);
  });

  it('o padrão mantém o volume de antes e deixa o clique dobrar', () => {
    expect(musicGain(DEFAULT_VOLUMES.music)).toBe(1);
    expect(clickGain(DEFAULT_VOLUMES.click)).toBeCloseTo(0.8, 1);
    expect(clickGain(100)).toBeCloseTo(2 * clickGain(DEFAULT_VOLUMES.click), 0);
  });

  it('lê o que foi salvo e ignora valores estranhos', () => {
    expect(parseVolumes('{"music":30,"click":0}')).toEqual({ music: 30, click: 0 });
    expect(parseVolumes('{"music":900,"click":"alto"}')).toEqual({ music: 100, click: DEFAULT_VOLUMES.click });
    for (const raw of [null, '', 'null', '{quebrado', '[]']) expect(parseVolumes(raw)).toEqual(DEFAULT_VOLUMES);
  });
});
