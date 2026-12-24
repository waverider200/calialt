select cron.schedule('calialt-send-emails', '*/5 * * * *', $$
  select net.http_post(
    url := 'https://tcaqgmgbdekonvfihfdn.supabase.co/functions/v1/send-emails',
    headers := jsonb_build_object('Content-Type','application/json','x-send-secret', public.email_job_secret()),
    body := '{}'::jsonb)
$$);
select cron.schedule('calialt-unclaimed', '0 16 * * *', 'select private.run_unclaimed()');
select cron.schedule('calialt-reminders', '5 * * * *', 'select private.run_reminders()');
