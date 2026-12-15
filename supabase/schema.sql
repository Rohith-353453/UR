-- ============================================================================
-- Your Space (MySpace) — Supabase Postgres + Storage + Row Level Security
-- Run this entire script inside your Supabase SQL Editor.
-- ============================================================================

-- 1. User Profiles (auto-created on Auth signup)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

-- Trigger to automatically create profile row on Google OAuth or Email signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 2. Personal Wall Cards (supports both standard JSON payloads and local AES-GCM ciphertext)
create table if not exists public.cards (
  id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  type text not null check (type in ('note', 'checklist', 'streak', 'photo', 'voice', 'research')),
  title text not null,
  x integer not null default 20,
  y integer not null default 20,
  width integer not null default 312,
  height integer not null default 228,
  z_index integer not null default 1,
  is_pinned boolean not null default false,
  is_position_locked boolean not null default false,
  is_encrypted boolean not null default false,
  color text not null default 'amber',
  payload jsonb not null default '{}'::jsonb,
  encrypted_data jsonb,
  created_at bigint not null,
  updated_at bigint not null,
  deleted_at bigint
);

create index if not exists cards_user_updated_idx
  on public.cards (user_id, updated_at desc);

alter table public.cards enable row level security;

create policy "Users can view own cards"
  on public.cards for select
  using (auth.uid() = user_id);

create policy "Users can insert own cards"
  on public.cards for insert
  with check (auth.uid() = user_id);

create policy "Users can update own cards"
  on public.cards for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own cards"
  on public.cards for delete
  using (auth.uid() = user_id);

-- 3. User Preferences (theme, interests)
create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users (id) on delete cascade,
  selected_interests text[] not null default '{}',
  wall_theme text not null default 'dark',
  updated_at bigint not null default (extract(epoch from now()) * 1000)::bigint
);

alter table public.user_preferences enable row level security;

create policy "Users can view own preferences"
  on public.user_preferences for select
  using (auth.uid() = user_id);

create policy "Users can upsert own preferences"
  on public.user_preferences for insert
  with check (auth.uid() = user_id);

create policy "Users can update own preferences"
  on public.user_preferences for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 4. Private Storage Bucket for Photos & Voice Memos
insert into storage.buckets (id, name, public)
values ('myspace-media', 'myspace-media', false)
on conflict (id) do nothing;

create policy "Users can read own media objects"
  on storage.objects for select
  using (
    bucket_id = 'myspace-media'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Users can upload own media objects"
  on storage.objects for insert
  with check (
    bucket_id = 'myspace-media'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Users can update own media objects"
  on storage.objects for update
  using (
    bucket_id = 'myspace-media'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Users can delete own media objects"
  on storage.objects for delete
  using (
    bucket_id = 'myspace-media'
    and auth.uid()::text = (storage.foldername(name))[1]
  );
