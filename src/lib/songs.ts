import { supabase, SIGNED_URL_SECONDS, SONGS_BUCKET } from '@/lib/supabase';
import { AUDIO_EXTENSIONS, bpmRangeById, PAGE_SIZE } from '@/lib/constants';
import { fileExtension } from '@/lib/format';
import type { Song, SongFilters, SongInsert, SongUpdate } from '@/types/song';

export const songKeys = {
  all: ['songs'] as const,
  list: (filters: SongFilters) => ['songs', 'list', filters] as const,
  detail: (id: string) => ['songs', 'detail', id] as const,
  recent: (rangeId: string) => ['songs', 'recent', rangeId] as const,
  favorites: (rangeId: string) => ['songs', 'favorites', rangeId] as const,
  stats: ['songs', 'stats'] as const,
  tags: ['songs', 'tags'] as const,
  picker: (search: string) => ['songs', 'picker', search] as const,
  adjacent: (id: string) => ['songs', 'adjacent', id] as const,
  signedUrl: (path: string) => ['signed-url', path] as const,
};

/** Tira caracteres que quebram a sintaxe de filtros do PostgREST. */
export function sanitizeSearch(text: string): string {
  return text.replace(/[,()"'\\%*:]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
}

const baseQuery = () => supabase.from('songs').select('*');
type SongQuery = ReturnType<typeof baseQuery>;

function applyFilters(query: SongQuery, filters: SongFilters): SongQuery {
  let q = query;
  const search = sanitizeSearch(filters.search ?? '');
  if (search) q = q.or(`title.ilike.%${search}%,artist.ilike.%${search}%`);

  if (filters.customRange) {
    q = q.gte('bpm', filters.customRange[0]).lte('bpm', filters.customRange[1]);
  } else if (filters.rangeId && filters.rangeId !== 'todas') {
    const r = bpmRangeById(filters.rangeId);
    if (r.min != null) q = q.gte('bpm', r.min);
    if (r.minExclusive != null) q = q.gt('bpm', r.minExclusive);
    if (r.maxExclusive != null) q = q.lt('bpm', r.maxExclusive);
    if (r.maxInclusive != null) q = q.lte('bpm', r.maxInclusive);
  }

  if (filters.tags && filters.tags.length > 0) q = q.contains('tags', filters.tags);
  if (filters.musicalKey) q = q.eq('musical_key', filters.musicalKey);
  if (filters.favoritesOnly) q = q.eq('is_favorite', true);

  switch (filters.sort ?? 'recentes') {
    case 'bpm-asc':
      q = q.order('bpm', { ascending: true });
      break;
    case 'bpm-desc':
      q = q.order('bpm', { ascending: false });
      break;
    case 'titulo':
      q = q.order('title', { ascending: true });
      break;
    case 'artista':
      q = q.order('artist', { ascending: true, nullsFirst: false }).order('title', { ascending: true });
      break;
    default:
      break;
  }
  // Ordem estável para a paginação infinita
  return q.order('created_at', { ascending: false }).order('id', { ascending: true });
}

export async function fetchSongsPage(filters: SongFilters, page: number): Promise<Song[]> {
  const from = page * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;
  const { data, error } = await applyFilters(baseQuery(), filters).range(from, to);
  if (error) throw error;
  return data ?? [];
}

export async function fetchSongsPreview(filters: SongFilters, limit: number): Promise<Song[]> {
  const { data, error } = await applyFilters(baseQuery(), filters).limit(limit);
  if (error) throw error;
  return data ?? [];
}

export async function fetchSong(id: string): Promise<Song | null> {
  const { data, error } = await supabase.from('songs').select('*').eq('id', id).maybeSingle();
  if (error) throw error;
  return data;
}

export async function countSongs(): Promise<number> {
  const { count, error } = await supabase.from('songs').select('id', { count: 'exact', head: true });
  if (error) throw error;
  return count ?? 0;
}

export interface SongStatsRow {
  id: string;
  title: string;
  artist: string | null;
  bpm: number;
  tags: string[];
}

export async function fetchSongStatsRows(): Promise<SongStatsRow[]> {
  const { data, error } = await supabase.from('songs').select('id,title,artist,bpm,tags').limit(5000);
  if (error) throw error;
  return data ?? [];
}

/** Música vizinha na biblioteca (por data de criação) para os botões anterior/próxima. */
export async function fetchAdjacentSongs(song: Song): Promise<{ previous: Song | null; next: Song | null }> {
  const [newer, older] = await Promise.all([
    supabase
      .from('songs')
      .select('*')
      .gt('created_at', song.created_at)
      .order('created_at', { ascending: true })
      .limit(1),
    supabase
      .from('songs')
      .select('*')
      .lt('created_at', song.created_at)
      .order('created_at', { ascending: false })
      .limit(1),
  ]);
  if (newer.error) throw newer.error;
  if (older.error) throw older.error;
  return { previous: newer.data?.[0] ?? null, next: older.data?.[0] ?? null };
}

export async function updateSong(id: string, patch: SongUpdate): Promise<Song> {
  const { data, error } = await supabase.from('songs').update(patch).eq('id', id).select('*').single();
  if (error) throw error;
  return data;
}

/** Apaga o registro e depois o arquivo no Storage. */
export async function deleteSong(song: Pick<Song, 'id' | 'file_path'>): Promise<void> {
  const { error } = await supabase.from('songs').delete().eq('id', song.id);
  if (error) throw error;
  const { error: storageError } = await supabase.storage.from(SONGS_BUCKET).remove([song.file_path]);
  if (storageError) {
    // O registro já foi apagado; um arquivo órfão não aparece para o usuário.
    throw Object.assign(new Error('A música foi removida, mas o arquivo não pôde ser apagado agora.'), {
      partial: true,
    });
  }
}

export async function createSignedSongUrl(path: string): Promise<string> {
  const { data, error } = await supabase.storage.from(SONGS_BUCKET).createSignedUrl(path, SIGNED_URL_SECONDS);
  if (error || !data) throw error ?? new Error('Não foi possível gerar o link do áudio.');
  return data.signedUrl;
}

export function contentTypeForFile(file: File): string {
  const ext = fileExtension(file.name);
  return AUDIO_EXTENSIONS[ext] ?? (file.type.startsWith('audio/') ? file.type : 'audio/mpeg');
}

export type NewSongData = Omit<SongInsert, 'id' | 'user_id' | 'file_path' | 'file_size_bytes' | 'mime_type'>;

/**
 * Fluxo de salvar: gera o id no cliente, envia o arquivo para songs/{user_id}/{id}.{ext}
 * e só então grava a linha. Se a gravação falhar, apaga o arquivo enviado.
 */
export async function uploadAndCreateSong(params: { file: File; userId: string; data: NewSongData }): Promise<Song> {
  const { file, userId, data } = params;
  const id = crypto.randomUUID();
  const ext = fileExtension(file.name) || 'mp3';
  const path = `${userId}/${id}.${ext}`;
  const contentType = contentTypeForFile(file);

  const upload = await supabase.storage.from(SONGS_BUCKET).upload(path, file, {
    contentType,
    cacheControl: '3600',
    upsert: false,
  });
  if (upload.error) throw upload.error;

  const { data: row, error } = await supabase
    .from('songs')
    .insert({
      ...data,
      id,
      user_id: userId,
      file_path: path,
      file_size_bytes: file.size,
      mime_type: contentType,
    })
    .select('*')
    .single();

  if (error || !row) {
    await supabase.storage.from(SONGS_BUCKET).remove([path]);
    throw error ?? new Error('Não foi possível salvar a música.');
  }
  return row;
}
