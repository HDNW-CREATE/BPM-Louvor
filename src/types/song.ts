import type { Enums, Tables, TablesInsert, TablesUpdate } from './database';

export type Song = Tables<'songs'>;
export type SongInsert = TablesInsert<'songs'>;
export type SongUpdate = TablesUpdate<'songs'>;
export type Profile = Tables<'profiles'>;
export type BpmSource = Enums<'bpm_source'>;

export type SongSort = 'recentes' | 'bpm-asc' | 'bpm-desc' | 'titulo' | 'artista';

export interface SongFilters {
  search?: string;
  /** Faixa rápida (chips) */
  rangeId?: string;
  /** Faixa personalizada [min, max] inclusiva */
  customRange?: [number, number] | null;
  tags?: string[];
  musicalKey?: string | null;
  favoritesOnly?: boolean;
  sort?: SongSort;
}
