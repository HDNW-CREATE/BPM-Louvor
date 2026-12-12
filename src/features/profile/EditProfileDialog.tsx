import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQueryClient } from '@tanstack/react-query';
import { Camera, Loader2, Trash2 } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { UserAvatar } from '@/components/common/UserAvatar';
import { profileKeys, updateProfile, uploadAvatar } from '@/lib/profile';
import { friendlyError } from '@/lib/errors';
import { notify } from '@/lib/notify';
import type { Profile } from '@/types/song';

const schema = z.object({
  displayName: z.string().trim().min(2, 'Conte pra gente como você se chama.').max(80, 'Use no máximo 80 caracteres.'),
  ministry: z.string().trim().max(120, 'Use no máximo 120 caracteres.'),
});
type Values = z.infer<typeof schema>;

interface EditProfileDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId: string;
  profile: Profile | null;
  displayName: string;
}

export function EditProfileDialog({ open, onOpenChange, userId, profile, displayName }: EditProfileDialogProps) {
  const queryClient = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [removeAvatar, setRemoveAvatar] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { displayName, ministry: profile?.ministry ?? '' } });

  useEffect(() => {
    if (open) {
      reset({ displayName, ministry: profile?.ministry ?? '' });
      setAvatarFile(null);
      setPreview(null);
      setRemoveAvatar(false);
    }
  }, [open, displayName, profile, reset]);

  useEffect(() => {
    if (!avatarFile) return;
    const url = URL.createObjectURL(avatarFile);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [avatarFile]);

  const onSubmit = handleSubmit(async (values) => {
    try {
      let avatarUrl: string | null | undefined;
      if (avatarFile) avatarUrl = await uploadAvatar(userId, avatarFile);
      else if (removeAvatar) avatarUrl = null;
      const updated = await updateProfile(userId, {
        display_name: values.displayName,
        ministry: values.ministry || null,
        ...(avatarUrl !== undefined ? { avatar_url: avatarUrl } : {}),
      });
      queryClient.setQueryData(profileKeys.detail(userId), updated);
      notify.success('Perfil atualizado!');
      onOpenChange(false);
    } catch (error) {
      notify.error(error instanceof Error && !('code' in error) ? error.message : friendlyError(error, 'Não consegui salvar o perfil.'));
    }
  });

  const shownAvatar = preview ?? (removeAvatar ? null : profile?.avatar_url ?? null);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Editar perfil</DialogTitle>
          <DialogDescription>Seu nome aparece na saudação da tela inicial.</DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} noValidate className="grid gap-5">
          <div className="flex items-center gap-4">
            <UserAvatar url={shownAvatar} name={displayName} size={80} />
            <div className="flex flex-col gap-2">
              <Button variant="secondary" size="sm" onClick={() => fileRef.current?.click()}>
                <Camera className="h-4 w-4" />
                Trocar foto
              </Button>
              {shownAvatar && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setAvatarFile(null);
                    setPreview(null);
                    setRemoveAvatar(true);
                  }}
                >
                  <Trash2 className="h-4 w-4" />
                  Usar o peixinho
                </Button>
              )}
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              tabIndex={-1}
              aria-label="Escolher foto de perfil"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) {
                  setAvatarFile(f);
                  setRemoveAvatar(false);
                }
                e.target.value = '';
              }}
            />
          </div>
          <Field id="perfil-nome" label="Nome" error={errors.displayName?.message}>
            <Input id="perfil-nome" autoComplete="name" aria-invalid={Boolean(errors.displayName)} {...register('displayName')} />
          </Field>
          <Field id="perfil-ministerio" label="Ministério / igreja (opcional)" error={errors.ministry?.message}>
            <Input id="perfil-ministerio" placeholder="Ex.: Ministério de Louvor Ágape" {...register('ministry')} />
          </Field>
          <DialogFooter>
            <Button variant="ghost" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Salvar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
