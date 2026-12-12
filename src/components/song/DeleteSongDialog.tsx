import { Loader2, Trash2 } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Mascot } from '@/components/mascot/Mascot';
import { useDeleteSong } from '@/features/library/useSongMutations';
import type { Song } from '@/types/song';

interface DeleteSongDialogProps {
  song: Song;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDeleted?: () => void;
}

export function DeleteSongDialog({ song, open, onOpenChange, onDeleted }: DeleteSongDialogProps) {
  const remove = useDeleteSong();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="text-center">
        <div className="mx-auto mb-2">
          <Mascot mood="surpreso" size={120} />
        </div>
        <DialogHeader className="items-center pr-0 text-center">
          <DialogTitle>Tem certeza?</DialogTitle>
          <DialogDescription>
            Essa música vai sumir da sua biblioteca. <strong className="text-ink">“{song.title}”</strong> e o arquivo
            de áudio serão apagados.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="sm:justify-center">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button
            variant="destructive"
            disabled={remove.isPending}
            onClick={() =>
              remove.mutate(song, {
                onSettled: () => onOpenChange(false),
                onSuccess: () => onDeleted?.(),
              })
            }
          >
            {remove.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
            Excluir música
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
