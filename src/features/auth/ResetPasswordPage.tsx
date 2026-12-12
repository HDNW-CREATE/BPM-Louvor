import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/label';
import { StateMessage } from '@/components/common/StateMessage';
import { Splash } from '@/app/Splash';
import { supabase } from '@/lib/supabase';
import { friendlyError } from '@/lib/errors';
import { notify } from '@/lib/notify';
import { AuthLayout } from './AuthLayout';
import { PasswordInput } from './PasswordInput';
import { useAuth } from './AuthProvider';
import { newPasswordSchema, type NewPasswordValues } from './schemas';

/** Tela aberta pelo link do e-mail de recuperação. */
export function ResetPasswordPage() {
  const { session, loading, clearRecovering } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<NewPasswordValues>({
    resolver: zodResolver(newPasswordSchema),
    defaultValues: { password: '', confirmPassword: '' },
  });

  if (loading) return <Splash />;

  if (!session) {
    return (
      <div className="flex min-h-dvh items-center justify-center px-5">
        <StateMessage
          mood="surpreso"
          title="Esse link não vale mais"
          description="O link de recuperação expirou ou já foi usado. Peça um novo e-mail, é rapidinho."
          action={
            <Button asChild>
              <Link to="/esqueci-senha">Pedir novo link</Link>
            </Button>
          }
        />
      </div>
    );
  }

  const onSubmit = handleSubmit(async ({ password }) => {
    setError(null);
    const { error: authError } = await supabase.auth.updateUser({ password });
    if (authError) {
      setError(friendlyError(authError, 'Não consegui trocar a senha. Tente de novo.'));
      return;
    }
    clearRecovering();
    notify.success('Senha alterada!', { mood: 'comemorando' });
    navigate('/', { replace: true });
  });

  return (
    <AuthLayout mood="principal" title="Crie uma nova senha" subtitle="Escolha uma senha com pelo menos 8 caracteres.">
      <form onSubmit={onSubmit} noValidate className="grid gap-4">
        {error && (
          <p role="alert" className="rounded-2xl border border-danger/50 bg-danger/10 px-4 py-3 text-sm text-ink">
            {error}
          </p>
        )}
        <Field id="nova-senha" label="Nova senha" error={errors.password?.message}>
          <PasswordInput id="nova-senha" autoComplete="new-password" aria-invalid={Boolean(errors.password)} {...register('password')} />
        </Field>
        <Field id="nova-senha-confirmar" label="Confirmar nova senha" error={errors.confirmPassword?.message}>
          <PasswordInput
            id="nova-senha-confirmar"
            autoComplete="new-password"
            aria-invalid={Boolean(errors.confirmPassword)}
            {...register('confirmPassword')}
          />
        </Field>
        <Button type="submit" size="lg" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="h-5 w-5 animate-spin" />}
          Salvar nova senha
        </Button>
      </form>
    </AuthLayout>
  );
}
