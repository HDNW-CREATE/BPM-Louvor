import { z } from 'zod';

const email = z.string().trim().min(1, 'Informe seu e-mail.').email('Esse e-mail não parece válido.');
const password = z.string().min(8, 'A senha precisa ter pelo menos 8 caracteres.').max(72, 'Use no máximo 72 caracteres.');

export const signInSchema = z.object({
  email,
  password: z.string().min(1, 'Informe sua senha.'),
});
export type SignInValues = z.infer<typeof signInSchema>;

export const signUpSchema = z
  .object({
    name: z.string().trim().min(2, 'Conte pra gente como você se chama.').max(80, 'Use no máximo 80 caracteres.'),
    email,
    password,
    confirmPassword: z.string().min(1, 'Confirme sua senha.'),
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ['confirmPassword'],
    message: 'As senhas não são iguais.',
  });
export type SignUpValues = z.infer<typeof signUpSchema>;

export const forgotSchema = z.object({ email });
export type ForgotValues = z.infer<typeof forgotSchema>;

export const newPasswordSchema = z
  .object({
    password,
    confirmPassword: z.string().min(1, 'Confirme sua senha.'),
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ['confirmPassword'],
    message: 'As senhas não são iguais.',
  });
export type NewPasswordValues = z.infer<typeof newPasswordSchema>;
