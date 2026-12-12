/** Traduz erros do Supabase/rede para mensagens amigáveis em português. */

interface MaybeError {
  message?: string;
  code?: string;
  status?: number;
  name?: string;
}

const AUTH_MESSAGES: Record<string, string> = {
  invalid_credentials: 'E-mail ou senha incorretos.',
  email_not_confirmed: 'Confirme seu e-mail antes de entrar. Procure o link na sua caixa de entrada.',
  user_already_exists: 'Já existe uma conta com esse e-mail. Que tal entrar?',
  email_exists: 'Já existe uma conta com esse e-mail. Que tal entrar?',
  weak_password: 'Essa senha é fraca. Use pelo menos 8 caracteres, misturando letras e números.',
  same_password: 'A nova senha precisa ser diferente da atual.',
  over_email_send_rate_limit: 'Muitos e-mails enviados em pouco tempo. Espere alguns minutos e tente de novo.',
  over_request_rate_limit: 'Muitas tentativas seguidas. Espere um pouquinho e tente de novo.',
  email_address_invalid: 'Esse e-mail não parece válido.',
  signup_disabled: 'O cadastro de novas contas está desativado no momento.',
  session_not_found: 'Sua sessão expirou. Entre de novo, por favor.',
  user_not_found: 'Não encontramos essa conta.',
  otp_expired: 'Esse link expirou. Peça um novo e-mail de recuperação.',
};

export function isNetworkError(error: unknown): boolean {
  const e = error as MaybeError | null;
  const message = e?.message ?? '';
  return (
    (typeof navigator !== 'undefined' && navigator.onLine === false) ||
    /Failed to fetch|NetworkError|Load failed|network/i.test(message) ||
    e?.name === 'AuthRetryableFetchError'
  );
}

export function friendlyError(error: unknown, fallback = 'Algo deu errado. Tente de novo em instantes.'): string {
  if (!error) return fallback;
  if (isNetworkError(error)) return 'Sem conexão com o servidor. Confira sua internet e tente de novo.';
  const e = error as MaybeError;
  if (e.code && AUTH_MESSAGES[e.code]) return AUTH_MESSAGES[e.code];
  const message = e.message ?? '';
  if (/Invalid login credentials/i.test(message)) return AUTH_MESSAGES.invalid_credentials;
  if (/Email not confirmed/i.test(message)) return AUTH_MESSAGES.email_not_confirmed;
  if (/already registered|already exists/i.test(message)) return AUTH_MESSAGES.user_already_exists;
  if (/rate limit/i.test(message)) return AUTH_MESSAGES.over_request_rate_limit;
  if (/JWT expired|session/i.test(message)) return AUTH_MESSAGES.session_not_found;
  if (/Payload too large|exceeded the maximum allowed size/i.test(message))
    return 'O arquivo passou do limite de 50 MB.';
  if (/mime type|invalid_mime_type/i.test(message)) return 'Esse tipo de arquivo não é aceito.';
  if (/row-level security|permission denied/i.test(message)) return 'Você não tem permissão para fazer isso.';
  return fallback;
}
