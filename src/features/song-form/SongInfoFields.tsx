import { Controller, type Control, type FieldErrors, type UseFormRegister } from 'react-hook-form';
import { Field } from '@/components/ui/label';
import { Input, NativeSelect, Textarea } from '@/components/ui/input';
import { MAJOR_KEYS, MINOR_KEYS, SONG_TIME_SIGNATURES } from '@/lib/constants';
import { TagInput } from './TagInput';
import type { SongInfoValues } from './schema';

interface SongInfoFieldsProps {
  idPrefix: string;
  register: UseFormRegister<SongInfoValues>;
  control: Control<SongInfoValues>;
  errors: FieldErrors<SongInfoValues>;
}

/** Campos comuns da música (título, artista, tom, compasso, tags, anotações). */
export function SongInfoFields({ idPrefix, register, control, errors }: SongInfoFieldsProps) {
  const id = (name: string) => `${idPrefix}-${name}`;
  return (
    <div className="grid gap-5">
      <Field id={id('titulo')} label="Título *" error={errors.title?.message}>
        <Input
          id={id('titulo')}
          autoComplete="off"
          aria-invalid={Boolean(errors.title)}
          aria-describedby={errors.title ? `${id('titulo')}-erro` : undefined}
          {...register('title')}
        />
      </Field>
      <Field id={id('artista')} label="Artista" error={errors.artist?.message}>
        <Input id={id('artista')} autoComplete="off" placeholder="Ex.: Ministério de louvor" {...register('artist')} />
      </Field>
      <div className="grid grid-cols-2 gap-4">
        <Field id={id('tom')} label="Tom">
          <NativeSelect id={id('tom')} {...register('musicalKey')}>
            <option value="">Não informado</option>
            <optgroup label="Maior">
              {MAJOR_KEYS.map((k) => (
                <option key={k.value} value={k.value}>
                  {k.label}
                </option>
              ))}
            </optgroup>
            <optgroup label="Menor">
              {MINOR_KEYS.map((k) => (
                <option key={k.value} value={k.value}>
                  {k.label}
                </option>
              ))}
            </optgroup>
          </NativeSelect>
        </Field>
        <Field id={id('compasso')} label="Compasso">
          <NativeSelect id={id('compasso')} {...register('timeSignature')}>
            {SONG_TIME_SIGNATURES.map((ts) => (
              <option key={ts} value={ts}>
                {ts}
              </option>
            ))}
          </NativeSelect>
        </Field>
      </div>
      <Field id={id('tags')} label="Tags" error={errors.tags?.message ?? errors.tags?.[0]?.message}>
        <Controller
          control={control}
          name="tags"
          render={({ field }) => <TagInput id={id('tags')} value={field.value} onChange={field.onChange} />}
        />
      </Field>
      <Field id={id('notas')} label="Anotações" error={errors.notes?.message}>
        <Textarea
          id={id('notas')}
          placeholder="Ex.: entrada do baixo no refrão, repetir a ponte 2x…"
          {...register('notes')}
        />
      </Field>
    </div>
  );
}
