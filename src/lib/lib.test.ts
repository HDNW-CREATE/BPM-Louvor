import { describe, expect, it } from 'vitest';
import { firstName, formatDuration, initialsFromTitle, titleFromFileName } from './format';
import { bpmInRange, bpmRangeById } from './constants';
import { sanitizeSearch } from './songs';
import { computeStats } from '@/features/profile/stats';
import { shareTextFor } from './share';

describe('formatação', () => {
  it('gera o título a partir do nome do arquivo', () => {
    expect(titleFromFileName('grande_e-o_Senhor.mp3')).toBe('grande e o Senhor');
    expect(titleFromFileName('Louvor.final.WAV')).toBe('Louvor.final');
  });
  it('formata duração', () => {
    expect(formatDuration(0)).toBe('0:00');
    expect(formatDuration(65.4)).toBe('1:05');
    expect(formatDuration(3725)).toBe('1:02:05');
  });
  it('pega iniciais e primeiro nome', () => {
    expect(initialsFromTitle('Grande é o Senhor')).toBe('GS');
    expect(initialsFromTitle('Ao Único')).toBe('AÚ');
    expect(initialsFromTitle('Aclame ao Senhor')).toBe('AS');
    expect(firstName('Henrique Souza')).toBe('Henrique');
  });
});

describe('faixas de BPM', () => {
  it('respeita os limites', () => {
    expect(bpmInRange(79, bpmRangeById('lento'))).toBe(true);
    expect(bpmInRange(80, bpmRangeById('lento'))).toBe(false);
    expect(bpmInRange(80, bpmRangeById('moderado'))).toBe(true);
    expect(bpmInRange(110, bpmRangeById('animado'))).toBe(true);
    expect(bpmInRange(140, bpmRangeById('animado'))).toBe(true);
    expect(bpmInRange(140, bpmRangeById('rapido'))).toBe(false);
    expect(bpmInRange(141, bpmRangeById('rapido'))).toBe(true);
  });
});

describe('busca', () => {
  it('remove caracteres que quebram o filtro', () => {
    expect(sanitizeSearch('  Oceanos (ao vivo), Hillsong  ')).toBe('Oceanos ao vivo Hillsong');
    expect(sanitizeSearch('%*')).toBe('');
  });
});

describe('estatísticas e compartilhamento', () => {
  it('calcula média, faixa e extremos', () => {
    const stats = computeStats([
      { id: '1', title: 'A', artist: null, bpm: 70, tags: [] },
      { id: '2', title: 'B', artist: null, bpm: 120, tags: [] },
      { id: '3', title: 'C', artist: null, bpm: 130, tags: [] },
    ]);
    expect(stats.total).toBe(3);
    expect(stats.averageBpm).toBe(107);
    expect(stats.commonRange).toBe('Animado (110–140)');
    expect(stats.fastest?.title).toBe('C');
    expect(stats.slowest?.title).toBe('A');
  });
  it('monta o texto de compartilhar', () => {
    expect(shareTextFor({ title: 'Oceanos', artist: 'Hillsong', bpm: 128 })).toBe('Oceanos – Hillsong: 128 BPM');
    expect(shareTextFor({ title: 'Oceanos', artist: null, bpm: 64.4 })).toBe('Oceanos: 64 BPM');
  });
});
