import { BPM_RANGES, bpmInRange } from '@/lib/constants';
import type { SongStatsRow } from '@/lib/songs';

export interface LibraryStats {
  total: number;
  averageBpm: number | null;
  commonRange: string | null;
  fastest: SongStatsRow | null;
  slowest: SongStatsRow | null;
}

export function computeStats(rows: SongStatsRow[]): LibraryStats {
  if (rows.length === 0) {
    return { total: 0, averageBpm: null, commonRange: null, fastest: null, slowest: null };
  }
  let sum = 0;
  let fastest = rows[0];
  let slowest = rows[0];
  for (const row of rows) {
    const bpm = Number(row.bpm);
    sum += bpm;
    if (bpm > Number(fastest.bpm)) fastest = row;
    if (bpm < Number(slowest.bpm)) slowest = row;
  }
  const ranges = BPM_RANGES.filter((r) => r.id !== 'todas');
  let best: { label: string; count: number } | null = null;
  for (const range of ranges) {
    const count = rows.filter((r) => bpmInRange(Number(r.bpm), range)).length;
    if (count > 0 && (!best || count > best.count)) best = { label: range.label, count };
  }
  return {
    total: rows.length,
    averageBpm: Math.round(sum / rows.length),
    commonRange: best?.label ?? null,
    fastest,
    slowest,
  };
}
