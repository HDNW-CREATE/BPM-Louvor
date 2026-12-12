// Edge Function: apaga a conta do usuário logado, os arquivos e os registros dele.
// Usa a service role SOMENTE aqui no servidor (nunca no frontend).
// Deploy: supabase functions deploy delete-account
import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

/** Lista todos os arquivos dentro de uma pasta (com paginação) e apaga em lotes. */
async function removeFolder(
  admin: ReturnType<typeof createClient>,
  bucket: string,
  folder: string,
): Promise<void> {
  const pageSize = 100;
  for (;;) {
    const { data, error } = await admin.storage.from(bucket).list(folder, { limit: pageSize, offset: 0 });
    if (error) throw error;
    if (!data || data.length === 0) return;
    const paths = data.map((f) => `${folder}/${f.name}`);
    const { error: removeError } = await admin.storage.from(bucket).remove(paths);
    if (removeError) throw removeError;
    if (data.length < pageSize) return;
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Método não permitido' }, 405);

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!supabaseUrl || !anonKey || !serviceKey) return json({ error: 'Função mal configurada' }, 500);

  const authHeader = req.headers.get('Authorization');
  if (!authHeader) return json({ error: 'Não autenticado' }, 401);

  // Descobre quem está chamando a partir do token do próprio usuário
  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false },
  });
  const {
    data: { user },
    error: userError,
  } = await userClient.auth.getUser();
  if (userError || !user) return json({ error: 'Não autenticado' }, 401);

  const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });

  try {
    await removeFolder(admin, 'songs', user.id);
    await removeFolder(admin, 'avatars', user.id);
    // Apagar o usuário remove perfil e músicas em cascata (on delete cascade)
    const { error: deleteError } = await admin.auth.admin.deleteUser(user.id);
    if (deleteError) throw deleteError;
    return json({ ok: true });
  } catch (error) {
    console.error('delete-account', error);
    return json({ error: 'Não foi possível excluir a conta agora.' }, 500);
  }
});
