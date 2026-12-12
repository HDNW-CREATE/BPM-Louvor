import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2 } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/label';
import { PasswordInput } from '@/features/auth/PasswordInput';
import { supabase } from '@/lib/supabase';
import { friendlyError } from '@/lib/errors';
import { notify } from '@/lib/notify';

const schema = z
  .object({
    current: z.string().min(1, 'Informe sua senha atual.'),
    password: z.string().min(8, 'A senha precisa ter pelo menos 8 caracteres.').max(72, 'Use no máximo 72 caracteres.'),
    confirmPassword: z.string().min(1, 'Confirme a nova senha.'),
  })
  .refine((v) => v.password === v.confirmPassword, { path: ['confirmPassword'], message: 'As senhas não são iguais.' });
type Values = z.infer<typeof schema>;

export function ChangePasswordDialog({
  open,
  onOpenChange,
  email,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  email: string;
}) {
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { current: '', password: '', confirmPassword: '' } });

  useEffect(() => {
    if (open) {
      reset();
      setError(null);
    }
  }, [open, reset]);

  const onSubmit = handleSubmit(async (values) => {
    setError(null);
    // Confere a senha atual antes de trocar
    const check = await supabase.auth.signInWithPassword({ email, password: values.current });
    if (check.error) {
      setError(check.error.code === 'invalid_credentials' || /Invalid login/i.test(check.error.message)
        ? 'A senha atual não confere.'
        : friendlyError(check.error));
      return;
    }
    const { error: updateError } = await supabase.auth.updateUser({ password: values.password });
    if (updateError) {
      setError(friendlyError(updateError, 'Não consegui trocar a senha.'));
      return;
    }
    notify.success('Senha alterada!');
    onOpenChange(false);
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Trocar senha</DialogTitle>
          <DialogDescription>Use pelo menos 8 caracteres.</DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} noValidate className="grid gap-4">
          {error && (
            <p role="alert" className="rounded-2xl border border-danger/50 bg-danger/10 px-4 py-3 text-sm text-ink">
              {error}
            </p>
          )}
          <Field id="senha-atual" label="Senha atual" error={errors.current?.message}>
            <PasswordInput id="senha-atual" autoComplete="current-password" {...register('current')} />
          </Field>
          <Field id="senha-nova" label="Nova senha" error={errors.password?.message}>
            <PasswordInput id="senha-nova" autoComplete="new-password" {...register('password')} />
          </Field>
          <Field id="senha-nova-confirmar" label="Confirmar nova senha" error={errors.confirmPassword?.message}>
            <PasswordInput id="senha-nova-confirmar" autoComplete="new-password" {...register('confirmPassword')} />
          </Field>
          <DialogFooter>
            <Button variant="ghost" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Trocar senha
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
