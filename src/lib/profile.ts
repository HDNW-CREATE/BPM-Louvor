import { AVATARS_BUCKET, supabase } from '@/lib/supabase';
import { fileExtension } from '@/lib/format';
import type { Profile } from '@/types/song';

export const profileKeys = {
  detail: (userId: string) => ['profile', userId] as const,
};

export async function fetchProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle();
  if (error) throw error;
  return data;
}

export async function updateProfile(
  userId: string,
  patch: { display_name?: string; ministry?: string | null; avatar_url?: string | null },
): Promise<Profile> {
  const { data, error } = await supabase.from('profiles').update(patch).eq('id', userId).select('*').single();
  if (error) throw error;
  return data;
}

export const AVATAR_MAX_BYTES = 2 * 1024 * 1024;
const AVATAR_TYPES: Record<string, string> = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp' };

/** Envia a foto para avatars/{user_id}/avatar.{ext} e devolve a URL pública (com versão para furar cache). */
export async function uploadAvatar(userId: string, file: File): Promise<string> {
  const ext = fileExtension(file.name);
  const contentType = AVATAR_TYPES[ext] ?? file.type;
  if (!Object.values(AVATAR_TYPES).includes(contentType)) {
    throw new Error('Use uma imagem PNG, JPG ou WEBP.');
  }
  if (file.size > AVATAR_MAX_BYTES) throw new Error('A foto precisa ter no máximo 2 MB.');
  const normalizedExt = contentType === 'image/jpeg' ? 'jpg' : contentType.split('/')[1];
  const path = `${userId}/avatar.${normalizedExt}`;

  // Remove versões antigas com outra extensão
  const others = ['png', 'jpg', 'webp'].filter((e) => e !== normalizedExt).map((e) => `${userId}/avatar.${e}`);
  await supabase.storage.from(AVATARS_BUCKET).remove(others);

  const { error } = await supabase.storage.from(AVATARS_BUCKET).upload(path, file, {
    contentType,
    upsert: true,
    cacheControl: '3600',
  });
  if (error) throw error;
  const { data } = supabase.storage.from(AVATARS_BUCKET).getPublicUrl(path);
  return `${data.publicUrl}?v=${Date.now()}`;
}
