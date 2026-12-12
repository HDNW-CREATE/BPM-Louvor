import { useState } from 'react';
import { Heart, HeartOff, MoreVertical, Pencil, Trash2 } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { useToggleFavorite } from '@/features/library/useSongMutations';
import { EditSongDialog } from './EditSongDialog';
import { DeleteSongDialog } from './DeleteSongDialog';
import type { Song } from '@/types/song';

interface SongMenuProps {
  song: Song;
  className?: string;
  onDeleted?: () => void;
}

/** Menu "⋮" de cada música: editar, favoritar e excluir. */
export function SongMenu({ song, className, onDeleted }: SongMenuProps) {
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const toggleFavorite = useToggleFavorite();

  return (
    <>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger
          aria-label={`Mais opções para ${song.title}`}
          className={cn(
            'flex h-11 w-11 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-surface-2 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
            className,
          )}
          onClick={(e) => e.stopPropagation()}
        >
          <MoreVertical className="h-5 w-5" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => setEditOpen(true)}>
            <Pencil />
            Editar
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => toggleFavorite.mutate(song)}>
            {song.is_favorite ? <HeartOff /> : <Heart />}
            {song.is_favorite ? 'Remover das favoritas' : 'Favoritar'}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem destructive onSelect={() => setDeleteOpen(true)}>
            <Trash2 />
            Excluir
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <EditSongDialog song={song} open={editOpen} onOpenChange={setEditOpen} />
      <DeleteSongDialog song={song} open={deleteOpen} onOpenChange={setDeleteOpen} onDeleted={onDeleted} />
    </>
  );
}
