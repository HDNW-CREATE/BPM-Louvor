import { describe, expect, it } from 'vitest';
import { accentFor } from './audio/audioContext';
import { beatsPerBar, isCompound, SONG_TIME_SIGNATURES, TIME_SIGNATURES } from './constants';

const accents = (bars: number) =>
  Array.from({ length: bars }, (_, i) => ({ strong: 'F', medium: 'm', weak: '.' })[accentFor(i, bars)]).join('');

describe('compassos', () => {
  it('conta os tempos e trata valor desconhecido como 4/4', () => {
    expect(['2/4', '3/4', '4/4', '5/4', '7/8', '12/8'].map(beatsPerBar)).toEqual([2, 3, 4, 5, 7, 12]);
    expect([null, undefined, '', '13/16'].map(beatsPerBar)).toEqual([4, 4, 4, 4]);
  });

  it('acentua cada grupo do compasso', () => {
    expect(accents(4)).toBe('F...');
    expect(accents(5)).toBe('F..m.');
    expect(accents(6)).toBe('F..m..');
    expect(accents(7)).toBe('F...m..');
    expect(accents(12)).toBe('F..m..m..m..');
    expect(TIME_SIGNATURES.filter(isCompound)).toEqual(['6/8', '9/8', '12/8']);
  });

  it('o banco aceita exatamente os compassos que dá para salvar', () => {
    const files = import.meta.glob<string>('../../supabase/migrations/*.sql', { query: '?raw', import: 'default', eager: true });
    const sql = Object.keys(files).sort().map((name) => files[name]).join('\n');
    const last = [...sql.matchAll(/time_signature in \(([^)]+)\)/g)].at(-1)![1];
    expect([...last.matchAll(/'([^']+)'/g)].map((m) => m[1]).sort()).toEqual([...SONG_TIME_SIGNATURES].sort());
  });
});
