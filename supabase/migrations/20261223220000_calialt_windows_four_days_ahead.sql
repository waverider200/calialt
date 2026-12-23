-- Customers can only book windows in the next 4 days
create or replace function public.guest_open_windows(p_order_code text, p_pin text, p_kind text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_order uuid := private.verify_guest(p_order_code, p_pin);
begin
  if v_order is null then return null; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', w.id, 'starts_at', w.starts_at, 'minutes', w.minutes) order by w.starts_at)
    from public.appointment_windows w
    where w.kind = p_kind and w.order_id is null and w.starts_at > now() and w.starts_at <= now() + interval '4 days'), '[]'::jsonb);
end $$;
-- guest_book_window got the same 4-day check (see the applied migration calialt_windows_four_days_ahead).
