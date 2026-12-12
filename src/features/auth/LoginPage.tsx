import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { StateMessage } from '@/components/common/StateMessage';
import { supabase } from '@/lib/supabase';
import { friendlyError } from '@/lib/errors';
import { notify } from '@/lib/notify';
import { AuthLayout } from './AuthLayout';
import { PasswordInput } from './PasswordInput';
import { signInSchema, signUpSchema, type SignInValues, type SignUpValues } from './schemas';

function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-2xl border border-danger/50 bg-danger/10 px-4 py-3 text-sm text-ink">
      {message}
    </p>
  );
}

function SignInForm() {
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignInValues>({ resolver: zodResolver(signInSchema), defaultValues: { email: '', password: '' } });

  const onSubmit = handleSubmit(async (values) => {
    setError(null);
    const { error: authError } = await supabase.auth.signInWithPassword(values);
    if (authError) setError(friendlyError(authError, 'Não consegui entrar. Tente de novo.'));
  });

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-4">
      <FormError message={error} />
      <Field id="entrar-email" label="E-mail" error={errors.email?.message}>
        <Input
          id="entrar-email"
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder="voce@email.com"
          aria-invalid={Boolean(errors.email)}
          {...register('email')}
        />
      </Field>
      <Field id="entrar-senha" label="Senha" error={errors.password?.message}>
        <PasswordInput
          id="entrar-senha"
          autoComplete="current-password"
          aria-invalid={Boolean(errors.password)}
          {...register('password')}
        />
      </Field>
      <div className="-mt-1 text-right">
        <Link to="/esqueci-senha" className="inline-flex min-h-11 items-center text-sm font-semibold text-accent hover:text-accent-bright">
          Esqueci minha senha
        </Link>
      </div>
      <Button type="submit" size="lg" disabled={isSubmitting}>
        {isSubmitting && <Loader2 className="h-5 w-5 animate-spin" />}
        Entrar
      </Button>
    </form>
  );
}

function SignUpForm({ onNeedsConfirmation }: { onNeedsConfirmation: (email: string) => void }) {
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignUpValues>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { name: '', email: '', password: '', confirmPassword: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    setError(null);
    const { data, error: authError } = await supabase.auth.signUp({
      email: values.email,
      password: values.password,
      options: {
        data: { display_name: values.name },
        emailRedirectTo: `${window.location.origin}/`,
      },
    });
    if (authError) {
      setError(friendlyError(authError, 'Não consegui criar sua conta. Tente de novo.'));
      return;
    }
    // Com confirmação de e-mail ligada, o Supabase devolve usuário sem sessão
    // (e sem identidades quando o e-mail já existe).
    if (data.user && data.user.identities && data.user.identities.length === 0) {
      setError('Já existe uma conta com esse e-mail. Que tal entrar?');
      return;
    }
    if (!data.session) {
      onNeedsConfirmation(values.email);
      return;
    }
    notify.success('Conta criada! Seja bem-vindo 🎶', { mood: 'comemorando' });
  });

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-4">
      <FormError message={error} />
      <Field id="cadastro-nome" label="Nome" error={errors.name?.message}>
        <Input
          id="cadastro-nome"
          autoComplete="name"
          placeholder="Como você se chama?"
          aria-invalid={Boolean(errors.name)}
          {...register('name')}
        />
      </Field>
      <Field id="cadastro-email" label="E-mail" error={errors.email?.message}>
        <Input
          id="cadastro-email"
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder="voce@email.com"
          aria-invalid={Boolean(errors.email)}
          {...register('email')}
        />
      </Field>
      <Field id="cadastro-senha" label="Senha" error={errors.password?.message} hint="Mínimo de 8 caracteres.">
        <PasswordInput
          id="cadastro-senha"
          autoComplete="new-password"
          aria-invalid={Boolean(errors.password)}
          {...register('password')}
        />
      </Field>
      <Field id="cadastro-confirmar" label="Confirmar senha" error={errors.confirmPassword?.message}>
        <PasswordInput
          id="cadastro-confirmar"
          autoComplete="new-password"
          aria-invalid={Boolean(errors.confirmPassword)}
          {...register('confirmPassword')}
        />
      </Field>
      <Button type="submit" size="lg" disabled={isSubmitting}>
        {isSubmitting && <Loader2 className="h-5 w-5 animate-spin" />}
        Criar conta
      </Button>
    </form>
  );
}

export function LoginPage() {
  const [params, setParams] = useSearchParams();
  const mode = params.get('modo') === 'cadastro' ? 'cadastro' : 'entrar';
  const [confirmEmail, setConfirmEmail] = useState<string | null>(null);

  if (confirmEmail) {
    return (
      <div className="flex min-h-dvh items-center justify-center px-5">
        <StateMessage
          mood="orando"
          size={170}
          title="Confira seu e-mail 🙏"
          description={
            <>
              Enviamos um link de confirmação para <strong className="text-ink">{confirmEmail}</strong>. Depois de
              confirmar, é só entrar com sua senha.
            </>
          }
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setConfirmEmail(null);
                setParams({});
              }}
            >
              Voltar para entrar
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <AuthLayout
      title={mode === 'cadastro' ? 'Crie sua conta' : 'Paz! Que bom te ver'}
      subtitle={
        mode === 'cadastro'
          ? 'Guarde seus louvores e o BPM de cada um em qualquer aparelho.'
          : 'Entre para ver sua biblioteca de louvores.'
      }
    >
      <Tabs value={mode} onValueChange={(v) => setParams(v === 'cadastro' ? { modo: 'cadastro' } : {}, { replace: true })}>
        <TabsList aria-label="Entrar ou criar conta">
          <TabsTrigger value="entrar">Entrar</TabsTrigger>
          <TabsTrigger value="cadastro">Criar conta</TabsTrigger>
        </TabsList>
        <TabsContent value="entrar">
          <SignInForm />
        </TabsContent>
        <TabsContent value="cadastro">
          <SignUpForm onNeedsConfirmation={setConfirmEmail} />
        </TabsContent>
      </Tabs>
    </AuthLayout>
  );
}
