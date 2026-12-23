-- Appointments can only be between 10:00 and 17:00 shop time (change in shop_settings)
alter table public.shop_settings
  add column if not exists appointment_open time not null default '10:00',
  add column if not exists appointment_close time not null default '17:00';

create or replace function private.check_window_hours() returns trigger
language plpgsql security definer set search_path = '' as $$
declare s record; l_start timestamp; l_end timestamp;
begin
  select timezone, appointment_open, appointment_close into s from public.shop_settings limit 1;
  l_start := new.starts_at at time zone s.timezone;
  l_end := l_start + (new.minutes || ' minutes')::interval;
  if l_start::time < s.appointment_open or l_end::time > s.appointment_close or l_end::date <> l_start::date then
    raise exception 'Appointments must be between % and % (shop time).', to_char(s.appointment_open, 'HH12:MI AM'), to_char(s.appointment_close, 'HH12:MI AM');
  end if;
  return new;
end $$;
revoke all on function private.check_window_hours() from public, anon, authenticated;
create trigger appointment_windows_hours before insert or update of starts_at, minutes on public.appointment_windows
for each row execute function private.check_window_hours();
