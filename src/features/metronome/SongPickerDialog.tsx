import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { SongCover } from '@/components/song/SongCover';
import { BpmBadge } from '@/components/song/BpmBadge';
import { StateMessage } from '@/components/common/StateMessage';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { fetchSongsPreview, songKeys } from '@/lib/songs';
import { friendlyError } from '@/lib/errors';
import type { Song } from '@/types/song';

interface SongPickerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPick: (song: Song) => void;
}

export function SongPickerDialog({ open, onOpenChange, onPick }: SongPickerDialogProps) {
  const [search, setSearch] = useState('');
  const debounced = useDebouncedValue(search.trim(), 250);
  const query = useQuery({
    queryKey: songKeys.picker(debounced),
    queryFn: () => fetchSongsPreview({ search: debounced, sort: 'titulo' }, 60),
    enabled: open,
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Usar BPM de uma música</DialogTitle>
          <DialogDescription>Escolha um louvor da sua biblioteca.</DialogDescription>
        </DialogHeader>
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-muted" />
          <label htmlFor="busca-metronomo" className="sr-only">
            Buscar música
          </label>
          <Input
            id="busca-metronomo"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por título ou artista"
            className="pl-12"
          />
        </div>
        <div className="mt-4 max-h-[50dvh] overflow-y-auto pr-1">
          {query.isPending ? (
            <div className="grid gap-2">
              {Array.from({ length: 4 }, (_, i) => (
                <Skeleton key={i} className="h-16" />
              ))}
            </div>
          ) : query.isError ? (
            <p className="py-6 text-center text-sm text-danger">{friendlyError(query.error)}</p>
          ) : query.data.length === 0 ? (
            <StateMessage
              mood={debounced ? 'pensativo' : 'lendo-biblia'}
              size={100}
              title={debounced ? 'Não encontrei nenhum louvor com isso.' : 'Sua biblioteca está vazia.'}
              className="py-4"
            />
          ) : (
            <ul className="grid gap-2">
              {query.data.map((song) => (
                <li key={song.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onPick(song);
                      onOpenChange(false);
                    }}
                    className="flex w-full items-center gap-3 rounded-2xl bg-surface/70 p-2 text-left transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    <SongCover title={song.title} className="h-12 w-12 shrink-0" rounded="rounded-xl" textClassName="text-base" showIcon={false} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-bold text-ink">{song.title}</span>
                      <span className="block truncate text-sm text-ink-muted">{song.artist || 'Artista não informado'}</span>
                    </span>
                    <BpmBadge bpm={song.bpm} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
