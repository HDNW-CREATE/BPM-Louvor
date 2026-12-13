import { useEffect } from 'react';
import { useForm, type Control, type FieldErrors, type UseFormRegister } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { SongInfoFields } from '@/features/song-form/SongInfoFields';
import { songEditSchema, type SongEditValues, type SongInfoValues } from '@/features/song-form/schema';
import { useUpdateSong } from '@/features/library/useSongMutations';
import { SONG_TIME_SIGNATURES, type SongTimeSignature } from '@/lib/constants';
import { notify } from '@/lib/notify';
import { friendlyError } from '@/lib/errors';
import type { Song } from '@/types/song';

interface EditSongDialogProps {
  song: Song;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function toValues(song: Song): SongEditValues {
  const ts = (SONG_TIME_SIGNATURES as readonly string[]).includes(song.time_signature)
    ? (song.time_signature as SongTimeSignature)
    : '4/4';
  return {
    title: song.title,
    artist: song.artist ?? '',
    musicalKey: song.musical_key ?? '',
    timeSignature: ts,
    tags: song.tags ?? [],
    notes: song.notes ?? '',
    bpm: Math.round(song.bpm),
  };
}

export function EditSongDialog({ song, open, onOpenChange }: EditSongDialogProps) {
  const update = useUpdateSong();
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<SongEditValues>({
    resolver: zodResolver(songEditSchema),
    defaultValues: toValues(song),
  });

  useEffect(() => {
    if (open) reset(toValues(song));
  }, [open, song, reset]);

  const onSubmit = handleSubmit(async (values) => {
    const bpmChanged = Math.round(values.bpm) !== Math.round(song.bpm);
    try {
      await update.mutateAsync({
        id: song.id,
        patch: {
          title: values.title,
          artist: values.artist || null,
          musical_key: values.musicalKey || null,
          time_signature: values.timeSignature,
          tags: values.tags,
          notes: values.notes || null,
          bpm: values.bpm,
          ...(bpmChanged ? { bpm_source: 'manual' as const } : {}),
        },
      });
      notify.success('Alterações salvas!');
      onOpenChange(false);
    } catch (error) {
      notify.error(friendlyError(error, 'Não consegui salvar as alterações.'));
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Editar louvor</DialogTitle>
          <DialogDescription>Ajuste as informações e o andamento da música.</DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} noValidate className="grid gap-5">
          <Field id="editar-bpm" label="BPM" error={errors.bpm?.message}>
            <Input
              id="editar-bpm"
              type="number"
              inputMode="numeric"
              min={20}
              max={300}
              step={1}
              aria-invalid={Boolean(errors.bpm)}
              {...register('bpm', { valueAsNumber: true })}
            />
          </Field>
          <SongInfoFields
            idPrefix="editar"
            register={register as unknown as UseFormRegister<SongInfoValues>}
            control={control as unknown as Control<SongInfoValues>}
            errors={errors as FieldErrors<SongInfoValues>}
          />
          <DialogFooter>
            <Button variant="ghost" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={update.isPending}>
              {update.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Salvar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
