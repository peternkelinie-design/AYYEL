-- =====================================================
-- AYYEL - Database setup
-- Paste all of this in Supabase > SQL Editor > New query > Run
-- Safe to run once on a new project.
-- =====================================================

-- ---------- 1) Profiles (one row per user) ----------
create table if not exists public.profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- ---------- 2) Tasks ----------
-- "id" is the same id the app already uses on the phone,
-- "data" holds the whole task as JSON, so nothing gets lost on upload.
create table if not exists public.tasks (
  id         text not null,
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  data       jsonb not null default '{}'::jsonb,
  deleted    boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- ---------- 3) Notes ----------
create table if not exists public.notes (
  id         text not null,
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  data       jsonb not null default '{}'::jsonb,
  deleted    boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

create index if not exists tasks_user_updated_idx on public.tasks (user_id, updated_at);
create index if not exists notes_user_updated_idx on public.notes (user_id, updated_at);

-- ---------- 4) Keep updated_at fresh automatically ----------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger tasks_set_updated_at before update on public.tasks
  for each row execute function public.set_updated_at();
create trigger notes_set_updated_at before update on public.notes
  for each row execute function public.set_updated_at();

-- ---------- 5) Create a profile automatically on sign-up ----------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- 6) Security lock (RLS): each user sees only their own data ----------
alter table public.profiles enable row level security;
alter table public.tasks    enable row level security;
alter table public.notes    enable row level security;

create policy "profiles: read own"   on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy "profiles: update own" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "tasks: read own"   on public.tasks for select to authenticated using (user_id = (select auth.uid()));
create policy "tasks: insert own" on public.tasks for insert to authenticated with check (user_id = (select auth.uid()));
create policy "tasks: update own" on public.tasks for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "tasks: delete own" on public.tasks for delete to authenticated using (user_id = (select auth.uid()));

create policy "notes: read own"   on public.notes for select to authenticated using (user_id = (select auth.uid()));
create policy "notes: insert own" on public.notes for insert to authenticated with check (user_id = (select auth.uid()));
create policy "notes: update own" on public.notes for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "notes: delete own" on public.notes for delete to authenticated using (user_id = (select auth.uid()));

-- Signed-in users only; visitors who are not signed in get nothing.
revoke all on public.profiles, public.tasks, public.notes from anon;
grant select, update                 on public.profiles to authenticated;
grant select, insert, update, delete on public.tasks    to authenticated;
grant select, insert, update, delete on public.notes    to authenticated;

-- ---------- 7) Storage for note images (private) ----------
-- Each user's images live in a folder named with their user id.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('note-images', 'note-images', false, 5242880,
        array['image/jpeg','image/png','image/webp','image/gif','image/heic'])
on conflict (id) do nothing;

create policy "note-images: read own" on storage.objects for select to authenticated
  using (bucket_id = 'note-images' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "note-images: upload own" on storage.objects for insert to authenticated
  with check (bucket_id = 'note-images' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "note-images: update own" on storage.objects for update to authenticated
  using (bucket_id = 'note-images' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "note-images: delete own" on storage.objects for delete to authenticated
  using (bucket_id = 'note-images' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Done ✅
