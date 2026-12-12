import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';

const url = import.meta.env.VITE_SUPABASE_URL?.trim() ?? '';
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() ?? '';

/** true quando as variáveis do Supabase foram preenchidas no .env */
export const isSupabaseConfigured = url.length > 0 && anonKey.length > 0;

// Quando o .env ainda não foi preenchido, criamos o cliente com valores
// provisórios só para o app abrir e mostrar a tela "Configure o Supabase".
export const supabase: SupabaseClient<Database> = createClient<Database>(
  isSupabaseConfigured ? url : 'http://localhost:54321',
  isSupabaseConfigured ? anonKey : 'chave-provisoria',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      // "implicit" permite abrir o link de recuperação de senha em outro aparelho
      flowType: 'implicit',
    },
  },
);

export const SONGS_BUCKET = 'songs';
export const AVATARS_BUCKET = 'avatars';
export const SIGNED_URL_SECONDS = 60 * 60;
