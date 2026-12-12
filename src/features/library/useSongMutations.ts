import { useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { deleteSong, songKeys, updateSong } from '@/lib/songs';
import { notify } from '@/lib/notify';
import { friendlyError } from '@/lib/errors';
import { usePlayer } from '@/features/player/PlayerProvider';
import { effectiveTempo } from '@/lib/audio/beatMarkers';
import type { Song, SongUpdate } from '@/types/song';

type InfiniteSongs = { pages: Song[][]; pageParams: unknown[] };

function isSong(value: unknown): value is Song {
  return typeof value === 'object' && value !== null && 'id' in value && 'file_path' in value;
}

function isInfinite(value: unknown): value is InfiniteSongs {
  return typeof value === 'object' && value !== null && Array.isArray((value as InfiniteSongs).pages);
}

/** Aplica uma alteração (ou remoção) de música em todo o cache de listas e detalhes. */
export function patchSongCache(queryClient: QueryClient, id: string, patch: Partial<Song> | null): void {
  queryClient.setQueriesData({ queryKey: songKeys.all }, (old: unknown) => {
    const apply = (list: Song[]) =>
      patch === null ? list.filter((s) => s.id !== id) : list.map((s) => (s.id === id ? { ...s, ...patch } : s));
    if (Array.isArray(old)) return old.every(isSong) ? apply(old as Song[]) : old;
    if (isInfinite(old)) return { ...old, pages: old.pages.map(apply) };
    if (isSong(old) && old.id === id) return patch === null ? null : { ...old, ...patch };
    return old;
  });
}

/** Procura a música nas listas já carregadas (para abrir o detalhe sem esperar). */
export function findSongInCache(queryClient: QueryClient, id: string): Song | undefined {
  for (const [, data] of queryClient.getQueriesData({ queryKey: songKeys.all })) {
    if (Array.isArray(data)) {
      const found = (data as unknown[]).find((s) => isSong(s) && s.id === id);
      if (found) return found as Song;
    } else if (isInfinite(data)) {
      for (const page of data.pages) {
        const found = page.find((s) => s.id === id);
        if (found) return found;
      }
    } else if (isSong(data) && data.id === id) {
      return data;
    }
  }
  return undefined;
}

export function useToggleFavorite() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (song: Song) => updateSong(song.id, { is_favorite: !song.is_favorite }),
    onMutate: async (song) => {
      await queryClient.cancelQueries({ queryKey: songKeys.all });
      patchSongCache(queryClient, song.id, { is_favorite: !song.is_favorite });
    },
    onError: (error, song) => {
      patchSongCache(queryClient, song.id, { is_favorite: song.is_favorite });
      notify.error(friendlyError(error, 'Não consegui atualizar a favorita.'));
    },
    onSuccess: (updated) => {
      notify.success(updated.is_favorite ? 'Adicionada às favoritas' : 'Removida das favoritas', {
        mood: updated.is_favorite ? 'comemorando' : 'principal',
      });
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: songKeys.all }),
  });
}

export function useUpdateSong() {
  const queryClient = useQueryClient();
  const { track, updateTrack } = usePlayer();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: SongUpdate }) => updateSong(id, patch),
    onSuccess: (updated) => {
      patchSongCache(queryClient, updated.id, updated);
      if (track?.songId === updated.id) {
        updateTrack({
          title: updated.title,
          artist: updated.artist,
          bpm: updated.bpm,
          tempo: effectiveTempo(updated.bpm, updated.bpm_detected),
          beatOffset: updated.beat_offset_seconds ?? 0,
          timeSignature: updated.time_signature,
        });
      }
      void queryClient.invalidateQueries({ queryKey: songKeys.all });
    },
  });
}

export function useDeleteSong() {
  const queryClient = useQueryClient();
  const { track, stop } = usePlayer();
  return useMutation({
    mutationFn: (song: Song) => deleteSong(song),
    onSuccess: (_data, song) => {
      if (track?.songId === song.id) stop();
      patchSongCache(queryClient, song.id, null);
      queryClient.removeQueries({ queryKey: songKeys.detail(song.id) });
      void queryClient.invalidateQueries({ queryKey: songKeys.all });
      notify.success('Música excluída', { mood: 'principal' });
    },
    onError: (error: Error & { partial?: boolean }, song) => {
      if (error.partial) {
        if (track?.songId === song.id) stop();
        patchSongCache(queryClient, song.id, null);
        void queryClient.invalidateQueries({ queryKey: songKeys.all });
        notify.info(error.message, { mood: 'pensativo' });
        return;
      }
      notify.error(friendlyError(error, 'Não consegui excluir a música.'));
    },
  });
}
