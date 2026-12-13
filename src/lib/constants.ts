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

/** Vídeos aceitos: o app tira o som deles no próprio aparelho e analisa só o áudio. */
export const VIDEO_EXTENSIONS: Record<string, string> = {
  mp4: 'video/mp4',
  mov: 'video/quicktime',
  m4v: 'video/x-m4v',
  '3gp': 'video/3gpp',
};

/** MP4/MOV são lidos aos pedaços (só a trilha de som), então podem ser bem grandes. */
export const MAX_VIDEO_FILE_SIZE_BYTES = 4 * 1024 * 1024 * 1024;

/** Outros formatos de vídeo precisam ser abertos inteiros pelo navegador: aí o limite é menor. */
export const MAX_VIDEO_DECODE_BYTES = 300 * 1024 * 1024;

export const ACCEPT_ATTRIBUTE = [
  ...Object.keys(AUDIO_EXTENSIONS).map((ext) => `.${ext}`),
  ...Object.keys(VIDEO_EXTENSIONS).map((ext) => `.${ext}`),
  'audio/*',
  'video/*',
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

/** O banco também confere esta lista (constraint songs_time_signature_check): mude os dois juntos. */
export const TIME_SIGNATURES = [
  '2/4', '3/4', '4/4', '5/4', '6/4', '7/4', '2/2', '3/8', '5/8', '6/8', '7/8', '9/8', '12/8',
] as const;
export type TimeSignature = (typeof TIME_SIGNATURES)[number];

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
