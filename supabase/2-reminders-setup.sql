-- =====================================================================
-- AYYEL: reminders that arrive even when the app is closed.
-- Paste ALL of this into Supabase → SQL Editor → New query → Run.
-- Safe to run more than once.
-- =====================================================================

-- 1. Where to send notifications: one row per phone / browser.
create table if not exists public.push_subscriptions (
    endpoint    text primary key,
    user_id     uuid not null default auth.uid() references auth.users on delete cascade,
    p256dh      text not null,
    auth        text not null,
    created_at  timestamptz not null default now()
);

-- 2. The reminders: one row per task that has a date and a time.
create table if not exists public.reminders (
    id          bigint generated always as identity primary key,
    user_id     uuid not null default auth.uid() references auth.users on delete cascade,
    task_id     text not null,
    title       text not null,
    remind_at   timestamptz not null,
    sent        boolean not null default false,
    unique (user_id, task_id, remind_at)
);
create index if not exists reminders_due on public.reminders (remind_at) where not sent;

-- 3. Lock: everyone sees and changes only their own rows.
alter table public.push_subscriptions enable row level security;
alter table public.reminders enable row level security;

drop policy if exists "own subscriptions" on public.push_subscriptions;
create policy "own subscriptions" on public.push_subscriptions
    for all to authenticated
    using (user_id = (select auth.uid()))
    with check (user_id = (select auth.uid()));

drop policy if exists "own reminders" on public.reminders;
create policy "own reminders" on public.reminders
    for all to authenticated
    using (user_id = (select auth.uid()))
    with check (user_id = (select auth.uid()));

-- 4. The app calls this to register a phone for notifications.
create or replace function public.save_push_subscription(p_endpoint text, p_p256dh text, p_auth text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
    if auth.uid() is null then
        raise exception 'not signed in';
    end if;
    insert into public.push_subscriptions (endpoint, user_id, p256dh, auth)
    values (p_endpoint, auth.uid(), p_p256dh, p_auth)
    on conflict (endpoint) do update
        set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth;
end;
$$;

-- 5. The app calls this after every change: "here are all my upcoming reminders".
create or replace function public.sync_reminders(items jsonb)
returns void
language plpgsql
security invoker
set search_path = public
as $$
begin
    if auth.uid() is null then
        raise exception 'not signed in';
    end if;
    delete from public.reminders where user_id = auth.uid() and not sent;
    insert into public.reminders (user_id, task_id, title, remind_at)
    select auth.uid(), x->>'task_id', left(x->>'title', 200), (x->>'remind_at')::timestamptz
    from jsonb_array_elements(items) as x
    where (x->>'remind_at')::timestamptz > now() - interval '2 minutes'
    limit 500
    on conflict (user_id, task_id, remind_at) do nothing;   -- already sent: don't send again
end;
$$;

revoke all on function public.save_push_subscription(text, text, text) from public, anon;
revoke all on function public.sync_reminders(jsonb) from public, anon;
grant execute on function public.save_push_subscription(text, text, text) to authenticated;
grant execute on function public.sync_reminders(jsonb) to authenticated;
