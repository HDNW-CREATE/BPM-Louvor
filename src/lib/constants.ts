export const MIN_BPM = 20;
export const MAX_BPM = 300;

export const MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024;

/** Extensões aceitas e o tipo MIME que mandamos para o Storage. */
export const AUDIO_EXTENSIONS: Record<string, string> = {
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  m4a: 'audio/mp4',
  aac: 'audio/aac',
  ogg: 'audio/ogg',
  flac: 'audio/flac',
  webm: 'audio/webm',
};

export const ACCEPT_ATTRIBUTE = [
  ...Object.keys(AUDIO_EXTENSIONS).map((ext) => `.${ext}`),
  'audio/*',
].join(',');

export type BpmRangeId = 'todas' | 'lento' | 'moderado' | 'animado' | 'rapido';

export interface BpmRange {
  id: BpmRangeId;
  label: string;
  /** Limite inferior inclusivo */
  min?: number;
  /** Limite superior exclusivo */
  maxExclusive?: number;
  /** Limite superior inclusivo */
  maxInclusive?: number;
  /** Limite inferior exclusivo */
  minExclusive?: number;
}

export const BPM_RANGES: BpmRange[] = [
  { id: 'todas', label: 'Todas' },
  { id: 'lento', label: 'Lento (< 80)', maxExclusive: 80 },
  { id: 'moderado', label: 'Moderado (80–110)', min: 80, maxExclusive: 110 },
  { id: 'animado', label: 'Animado (110–140)', min: 110, maxInclusive: 140 },
  { id: 'rapido', label: 'Rápido (> 140)', minExclusive: 140 },
];

export function bpmRangeById(id: string | null | undefined): BpmRange {
  return BPM_RANGES.find((r) => r.id === id) ?? BPM_RANGES[0];
}

export function bpmInRange(bpm: number, range: BpmRange): boolean {
  if (range.min != null && bpm < range.min) return false;
  if (range.minExclusive != null && bpm <= range.minExclusive) return false;
  if (range.maxExclusive != null && bpm >= range.maxExclusive) return false;
  if (range.maxInclusive != null && bpm > range.maxInclusive) return false;
  return true;
}

/** Compassos do metrônomo. */
export const TIME_SIGNATURES = [
  '2/4', '3/4', '4/4', '5/4', '6/4', '7/4', '2/2', '3/8', '5/8', '6/8', '7/8', '9/8', '12/8',
] as const;
export type TimeSignature = (typeof TIME_SIGNATURES)[number];

/** Compassos que dá para salvar na música: os que o banco aceita (constraint songs_time_signature_check). */
export const SONG_TIME_SIGNATURES = ['2/4', '3/4', '4/4', '6/8'] as const satisfies readonly TimeSignature[];
export type SongTimeSignature = (typeof SONG_TIME_SIGNATURES)[number];

export function beatsPerBar(timeSignature: string | null | undefined): number {
  const known = (TIME_SIGNATURES as readonly string[]).includes(timeSignature ?? '');
  return known ? Number.parseInt(timeSignature!, 10) : 4;
}

/** 6/8, 9/8 e 12/8: as batidas andam em grupos de três. */
export function isCompound(timeSignature: string): boolean {
  return timeSignature.endsWith('/8') && beatsPerBar(timeSignature) % 3 === 0 && beatsPerBar(timeSignature) > 3;
}

const NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const;

export interface MusicalKeyOption {
  value: string;
  label: string;
}

export const MAJOR_KEYS: MusicalKeyOption[] = NOTES.map((n) => ({ value: n, label: `${n} maior` }));
export const MINOR_KEYS: MusicalKeyOption[] = NOTES.map((n) => ({ value: `${n}m`, label: `${n} menor` }));
export const MUSICAL_KEYS = [...MAJOR_KEYS, ...MINOR_KEYS];

export function keyLabel(value: string | null | undefined): string | null {
  if (!value) return null;
  return MUSICAL_KEYS.find((k) => k.value === value)?.label ?? value;
}

export const SUGGESTED_TAGS = [
  'Adoração',
  'Celebração',
  'Ceia',
  'Ofertório',
  'Abertura',
  'Ministração',
  'Infantil',
] as const;

export const MAX_TAGS = 12;
export const MAX_TAG_LENGTH = 30;
export const PAGE_SIZE = 30;
