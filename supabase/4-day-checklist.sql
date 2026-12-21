-- =====================================================
-- AYYEL - Day Checklist table (sync between devices)
-- Paste all of this in Supabase > SQL Editor > New query > Run
-- =====================================================

create table if not exists public.checklist (
  id         text not null,
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  data       jsonb not null default '{}'::jsonb,
  deleted    boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

create index if not exists checklist_user_updated_idx on public.checklist (user_id, updated_at);

drop trigger if exists checklist_set_updated_at on public.checklist;
create trigger checklist_set_updated_at before update on public.checklist
  for each row execute function public.set_updated_at();

-- Security lock: each user sees only their own items
alter table public.checklist enable row level security;

drop policy if exists "checklist: read own"   on public.checklist;
drop policy if exists "checklist: insert own" on public.checklist;
drop policy if exists "checklist: update own" on public.checklist;
drop policy if exists "checklist: delete own" on public.checklist;

create policy "checklist: read own"   on public.checklist for select to authenticated using (user_id = (select auth.uid()));
create policy "checklist: insert own" on public.checklist for insert to authenticated with check (user_id = (select auth.uid()));
create policy "checklist: update own" on public.checklist for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "checklist: delete own" on public.checklist for delete to authenticated using (user_id = (select auth.uid()));

revoke all on public.checklist from anon;
grant select, insert, update, delete on public.checklist to authenticated;

-- Done ✅
