-- Daily digest at 08:30 BRT (11:30 UTC). Run AFTER deploying lead-digest and setting CRON_SECRET.
-- Replace <PROJECT_REF> and <CRON_SECRET> before running (do not commit the real secret).
create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule(
  'raw-lead-digest',
  '30 11 * * *',
  $$ select net.http_post(
       url := 'https://<PROJECT_REF>.supabase.co/functions/v1/english-lead-digest',
       headers := jsonb_build_object('x-cron-secret', '<CRON_SECRET>', 'content-type', 'application/json'),
       body := '{}'::jsonb
     ); $$
);

-- Housekeeping: drop rate-limit rows older than a day
select cron.schedule('raw-lead-rate-cleanup', '0 7 * * *',
  $$ delete from public.english_lead_rate where created_at < now() - interval '1 day'; $$);
