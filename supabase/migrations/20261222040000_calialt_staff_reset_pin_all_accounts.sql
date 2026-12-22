create or replace function public.staff_reset_guest_pin(p_buyer_code text)
returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_pin text;
  v_rows int;
begin
  if not (select public.is_staff()) then
    raise exception 'Staff only';
  end if;
  v_pin := lpad(((('x' || encode(extensions.gen_random_bytes(4), 'hex'))::bit(32)::bigint) % 1000000)::text, 6, '0');
  update public.buyers
  set pin_hash = extensions.crypt(v_pin, extensions.gen_salt('bf')), failed_pin_attempts = 0, locked_until = null
  where buyer_code = upper(trim(p_buyer_code)) and kind in ('guest', 'business');
  get diagnostics v_rows = row_count;
  if v_rows <> 1 then
    raise exception 'No customer with that ID';
  end if;
  return v_pin;
end $$;
