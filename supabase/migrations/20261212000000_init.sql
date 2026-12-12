-- BPM Louvor — estrutura inicial do banco
-- Perfis, músicas, buckets do Storage e políticas de segurança (RLS).

-- Extensões
create extension if not exists pg_trgm;

-- Perfis (1 por usuário)
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 80),
  ministry text check (char_length(ministry) <= 120),
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Origem do BPM
create type public.bpm_source as enum ('auto', 'tap', 'manual');

-- Músicas
create table public.songs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  artist text check (char_length(artist) <= 200),
  bpm numeric(5,1) not null check (bpm between 20 and 300),
  bpm_detected numeric(5,1),
  bpm_confidence real check (bpm_confidence between 0 and 1),
  bpm_source public.bpm_source not null default 'auto',
  beat_offset_seconds real,
  musical_key text check (char_length(musical_key) <= 8),
  time_signature text not null default '4/4' check (time_signature in ('2/4', '3/4', '4/4', '6/8')),
  duration_seconds real,
  file_path text not null,
  file_size_bytes bigint,
  mime_type text,
  tags text[] not null default '{}' check (cardinality(tags) <= 20),
  notes text check (char_length(notes) <= 2000),
  is_favorite boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index songs_user_created_idx on public.songs (user_id, created_at desc);
create index songs_user_bpm_idx on public.songs (user_id, bpm);
create index songs_tags_idx on public.songs using gin (tags);
create index songs_title_trgm_idx on public.songs using gin (title gin_trgm_ops);
create index songs_artist_trgm_idx on public.songs using gin (artist gin_trgm_ops);

-- updated_at automático
create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger songs_set_updated_at before update on public.songs
  for each row execute function public.set_updated_at();

-- Cria o perfil automaticamente quando o usuário se cadastra
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    left(coalesce(nullif(new.raw_user_meta_data ->> 'display_name', ''), split_part(new.email, '@', 1)), 80)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Segurança: cada usuário só vê e mexe no que é dele
alter table public.profiles enable row level security;
alter table public.songs enable row level security;

-- Acesso pela API de Dados (necessário quando o projeto não expõe tabelas novas automaticamente).
-- O RLS acima continua decidindo quais linhas cada usuário enxerga.
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.profiles, public.songs to authenticated;

create policy "profiles: ler o próprio" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);
create policy "profiles: criar o próprio" on public.profiles
  for insert to authenticated with check ((select auth.uid()) = id);
create policy "profiles: editar o próprio" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create policy "songs: ler as próprias" on public.songs
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "songs: criar as próprias" on public.songs
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "songs: editar as próprias" on public.songs
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "songs: apagar as próprias" on public.songs
  for delete to authenticated using ((select auth.uid()) = user_id);

-- Storage: buckets
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('songs', 'songs', false, 52428800, array[
    'audio/mpeg','audio/mp3','audio/wav','audio/x-wav','audio/wave','audio/mp4',
    'audio/x-m4a','audio/aac','audio/ogg','audio/flac','audio/x-flac','audio/webm'
  ]),
  ('avatars', 'avatars', true, 2097152, array['image/png','image/jpeg','image/webp'])
on conflict (id) do nothing;

-- Storage: arquivos de música ficam em songs/{user_id}/{song_id}.{ext}
create policy "song files: ler os próprios" on storage.objects
  for select to authenticated
  using (bucket_id = 'songs' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "song files: enviar os próprios" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'songs' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "song files: atualizar os próprios" on storage.objects
  for update to authenticated
  using (bucket_id = 'songs' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "song files: apagar os próprios" on storage.objects
  for delete to authenticated
  using (bucket_id = 'songs' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Storage: avatares em avatars/{user_id}/avatar.{ext} (leitura pública pela URL)
-- A política de leitura do próprio avatar é necessária para o "upsert" (trocar a foto).
create policy "avatars: ler o próprio" on storage.objects
  for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "avatars: enviar o próprio" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "avatars: atualizar o próprio" on storage.objects
  for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "avatars: apagar o próprio" on storage.objects
  for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
