import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { StateMessage } from '@/components/common/StateMessage';
import { supabase } from '@/lib/supabase';
import { friendlyError } from '@/lib/errors';
import { AuthLayout } from './AuthLayout';
import { forgotSchema, type ForgotValues } from './schemas';

export function ForgotPasswordPage() {
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotValues>({ resolver: zodResolver(forgotSchema), defaultValues: { email: '' } });

  const onSubmit = handleSubmit(async ({ email }) => {
    setError(null);
    const { error: authError } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/redefinir-senha`,
    });
    if (authError) {
      setError(friendlyError(authError, 'Não consegui enviar o e-mail agora. Tente de novo.'));
      return;
    }
    setSentTo(email);
  });

  if (sentTo) {
    return (
      <div className="flex min-h-dvh items-center justify-center px-5">
        <StateMessage
          mood="orando"
          size={170}
          title="Confira sua caixa de entrada 🙏"
          description={
            <>
              Enviamos um link pro seu e-mail (<strong className="text-ink">{sentTo}</strong>). Abra o link para criar
              uma nova senha. Se não aparecer, olhe também a pasta de spam.
            </>
          }
          action={
            <Button asChild variant="secondary">
              <Link to="/entrar">Voltar para entrar</Link>
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <AuthLayout mood="pensativo" title="Esqueceu a senha?" subtitle="Sem problemas! Informe seu e-mail que eu te mando um link.">
      <form onSubmit={onSubmit} noValidate className="grid gap-4">
        {error && (
          <p role="alert" className="rounded-2xl border border-danger/50 bg-danger/10 px-4 py-3 text-sm text-ink">
            {error}
          </p>
        )}
        <Field id="recuperar-email" label="E-mail" error={errors.email?.message}>
          <Input
            id="recuperar-email"
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder="voce@email.com"
            aria-invalid={Boolean(errors.email)}
            {...register('email')}
          />
        </Field>
        <Button type="submit" size="lg" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="h-5 w-5 animate-spin" />}
          Enviar link
        </Button>
        <Button asChild variant="ghost">
          <Link to="/entrar">
            <ArrowLeft className="h-4 w-4" />
            Voltar para entrar
          </Link>
        </Button>
      </form>
    </AuthLayout>
  );
}
