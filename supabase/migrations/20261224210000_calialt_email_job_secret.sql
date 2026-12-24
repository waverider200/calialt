create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron;
do $$ begin
  if not exists (select 1 from vault.secrets where name = 'send_emails_secret') then
    perform vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'send_emails_secret', 'Shared secret between the schedule and the send-emails function');
  end if;
end $$;
create or replace function public.email_job_secret() returns text
language sql security definer set search_path = '' as $$
  select decrypted_secret from vault.decrypted_secrets where name = 'send_emails_secret' limit 1
$$;
revoke all on function public.email_job_secret() from public, anon, authenticated;
grant execute on function public.email_job_secret() to service_role;
