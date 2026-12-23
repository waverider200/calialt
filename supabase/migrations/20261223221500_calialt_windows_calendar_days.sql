-- Bookable range: from the start of today through the end of the 4th day after today, in the shop's time zone.
alter table public.shop_settings add column if not exists timezone text not null default 'America/Los_Angeles';
create or replace function private.window_range_end() returns timestamptz
language sql stable security definer set search_path = '' as $$
  select (date_trunc('day', now() at time zone s.timezone) + interval '5 days') at time zone s.timezone
  from public.shop_settings s limit 1
$$;
revoke all on function private.window_range_end() from public, anon, authenticated;
-- guest_open_windows and guest_book_window now use: w.starts_at > now() and w.starts_at < private.window_range_end()
-- (see the applied migration calialt_windows_calendar_days for the full function bodies).
