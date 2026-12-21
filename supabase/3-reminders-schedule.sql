-- =====================================================================
-- AYYEL: run "send-reminders" every minute.
-- Paste into Supabase → SQL Editor → New query → Run
-- (only AFTER the send-reminders function is deployed).
-- =====================================================================

create extension if not exists pg_cron;
create extension if not exists pg_net;

-- Remove an older copy of this schedule, if there is one
select cron.unschedule(jobid) from cron.job where jobname = 'ayyel-send-reminders';

select cron.schedule(
    'ayyel-send-reminders',
    '* * * * *',   -- every minute
    $$
    select net.http_post(
        url     := 'https://enonamzwyysxprsazweb.supabase.co/functions/v1/send-reminders',
        headers := '{"Content-Type": "application/json"}'::jsonb,
        body    := '{}'::jsonb
    );
    $$
);
