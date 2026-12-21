-- Shared PIN check with lockout (5 wrong tries = 15 minutes)
create function private.check_buyer_pin(p_buyer_id uuid, p_pin text)
returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_buyer public.buyers;
begin
  select b.* into v_buyer from public.buyers b where b.id = p_buyer_id;
  if not found or v_buyer.pin_hash is null then
    return false;
  end if;

  if v_buyer.locked_until is not null and v_buyer.locked_until > now() then
    raise exception 'Too many wrong PIN attempts. Try again in a few minutes.';
  end if;

  if extensions.crypt(coalesce(p_pin, ''), v_buyer.pin_hash) <> v_buyer.pin_hash then
    update public.buyers set
      failed_pin_attempts = case
        when locked_until is not null and locked_until <= now() then 1
        else failed_pin_attempts + 1 end,
      locked_until = case
        when (case when locked_until is not null and locked_until <= now() then 1
                   else failed_pin_attempts + 1 end) >= 5
        then now() + interval '15 minutes' else null end
    where id = v_buyer.id;
    return false;
  end if;

  if v_buyer.failed_pin_attempts <> 0 or v_buyer.locked_until is not null then
    update public.buyers set failed_pin_attempts = 0, locked_until = null where id = v_buyer.id;
  end if;
  return true;
end $$;
revoke execute on function private.check_buyer_pin(uuid, text) from public, anon, authenticated;

create or replace function private.verify_guest(p_order_code text, p_pin text)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_order_id uuid;
  v_buyer_id uuid;
begin
  select o.id, o.buyer_id into v_order_id, v_buyer_id
  from public.orders o where o.order_code = upper(trim(p_order_code));
  if v_order_id is null then
    return null;
  end if;
  if private.check_buyer_pin(v_buyer_id, p_pin) then
    return v_order_id;
  end if;
  return null;
end $$;

create function private.verify_guest_buyer(p_buyer_code text, p_pin text)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_buyer_id uuid;
begin
  select b.id into v_buyer_id from public.buyers b
  where b.buyer_code = upper(trim(p_buyer_code)) and b.kind = 'guest';
  if v_buyer_id is null then
    return null;
  end if;
  if private.check_buyer_pin(v_buyer_id, p_pin) then
    return v_buyer_id;
  end if;
  return null;
end $$;
revoke execute on function private.verify_guest_buyer(text, text) from public, anon, authenticated;

-- Guest starts a repair request with C-ID + PIN
create function public.guest_create_order(
  p_buyer_code text, p_pin text, p_equipment text, p_part_number text, p_symptoms text)
returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_buyer_id uuid := private.verify_guest_buyer(p_buyer_code, p_pin);
  v_order_id uuid;
  v_code text;
begin
  if v_buyer_id is null then
    return null;
  end if;
  if (select count(*) from public.orders where buyer_id = v_buyer_id and status = 'requested') >= 10 then
    raise exception 'Too many open requests. Please drop off or cancel some first.';
  end if;
  insert into public.orders (buyer_id, status) values (v_buyer_id, 'requested')
  returning id, order_code into v_order_id, v_code;
  insert into public.units (order_id, unit_no, equipment, part_number, symptoms)
  values (v_order_id, 1, left(p_equipment, 200), left(p_part_number, 100), left(p_symptoms, 1000));
  return v_code;
end $$;

-- Signed-in customer starts a repair request
create function public.create_my_order(p_equipment text, p_part_number text, p_symptoms text)
returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_buyer_id uuid;
  v_order_id uuid;
  v_code text;
begin
  select b.id into v_buyer_id from public.buyers b where b.auth_user_id = (select auth.uid());
  if v_buyer_id is null then
    raise exception 'Finish setting up your account first';
  end if;
  if (select count(*) from public.orders where buyer_id = v_buyer_id and status = 'requested') >= 10 then
    raise exception 'Too many open requests. Please drop off or cancel some first.';
  end if;
  insert into public.orders (buyer_id, status) values (v_buyer_id, 'requested')
  returning id, order_code into v_order_id, v_code;
  insert into public.units (order_id, unit_no, equipment, part_number, symptoms)
  values (v_order_id, 1, left(p_equipment, 200), left(p_part_number, 100), left(p_symptoms, 1000));
  return v_code;
end $$;

-- Approve or decline a quote (guest)
create function public.guest_respond_quote(p_order_code text, p_pin text, p_approve boolean)
returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_order_id uuid := private.verify_guest(p_order_code, p_pin);
  v_rows int;
begin
  if v_order_id is null then
    return false;
  end if;
  update public.orders
  set status = case when p_approve then 'approved' else 'declined' end,
      quote_approved_at = case when p_approve then now() else null end
  where id = v_order_id and status = 'quote_sent';
  get diagnostics v_rows = row_count;
  return v_rows = 1;
end $$;

-- Approve or decline a quote (signed-in customer)
create function public.respond_to_my_quote(p_order_code text, p_approve boolean)
returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_rows int;
begin
  update public.orders o
  set status = case when p_approve then 'approved' else 'declined' end,
      quote_approved_at = case when p_approve then now() else null end
  where o.order_code = upper(trim(p_order_code)) and o.status = 'quote_sent'
    and o.buyer_id in (select b.id from public.buyers b where b.auth_user_id = (select auth.uid()));
  get diagnostics v_rows = row_count;
  return v_rows = 1;
end $$;

-- Staff: create a walk-in buyer (works even with no phone or email)
create function public.staff_create_walkin(
  p_name text default null, p_phone text default null, p_email text default null)
returns table (out_buyer_code text, out_pin text)
language plpgsql security definer set search_path = '' as $$
declare
  v_pin text;
  v_code text;
begin
  if not (select public.is_staff()) then
    raise exception 'Staff only';
  end if;
  v_pin := lpad(((('x' || encode(extensions.gen_random_bytes(4), 'hex'))::bit(32)::bigint) % 1000000)::text, 6, '0');
  insert into public.buyers (kind, name, phone, email, pin_hash, no_digital_contact)
  values ('guest', nullif(trim(p_name), ''), nullif(trim(p_phone), ''), nullif(trim(p_email), ''),
          extensions.crypt(v_pin, extensions.gen_salt('bf')),
          coalesce(trim(p_phone), '') = '' and coalesce(trim(p_email), '') = '')
  returning public.buyers.buyer_code into v_code;
  return query select v_code, v_pin;
end $$;

-- Staff: new PIN for a guest who lost their tag (also clears any lockout)
create function public.staff_reset_guest_pin(p_buyer_code text)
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
  where buyer_code = upper(trim(p_buyer_code)) and kind = 'guest';
  get diagnostics v_rows = row_count;
  if v_rows <> 1 then
    raise exception 'No guest buyer with that ID';
  end if;
  return v_pin;
end $$;

-- Staff: open a warranty claim linked to the original order
create function public.staff_create_warranty_order(p_original_order_code text)
returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_orig public.orders;
  v_new_id uuid;
  v_code text;
begin
  if not (select public.is_staff()) then
    raise exception 'Staff only';
  end if;
  select o.* into v_orig from public.orders o where o.order_code = upper(trim(p_original_order_code));
  if not found then
    raise exception 'No order with that ID';
  end if;
  insert into public.orders (buyer_id, status, is_warranty_claim, original_order_id)
  values (v_orig.buyer_id, 'dropped_off', true, v_orig.id)
  returning id, order_code into v_new_id, v_code;
  insert into public.units (order_id, unit_no, equipment, part_number)
  select v_new_id, u.unit_no, u.equipment, u.part_number from public.units u where u.order_id = v_orig.id;
  return v_code;
end $$;

revoke execute on function public.guest_create_order(text, text, text, text, text) from public, anon, authenticated;
revoke execute on function public.create_my_order(text, text, text) from public, anon, authenticated;
revoke execute on function public.guest_respond_quote(text, text, boolean) from public, anon, authenticated;
revoke execute on function public.respond_to_my_quote(text, boolean) from public, anon, authenticated;
revoke execute on function public.staff_create_walkin(text, text, text) from public, anon, authenticated;
revoke execute on function public.staff_reset_guest_pin(text) from public, anon, authenticated;
revoke execute on function public.staff_create_warranty_order(text) from public, anon, authenticated;

grant execute on function public.guest_create_order(text, text, text, text, text) to anon, authenticated;
grant execute on function public.guest_respond_quote(text, text, boolean) to anon, authenticated;
grant execute on function public.create_my_order(text, text, text) to authenticated;
grant execute on function public.respond_to_my_quote(text, boolean) to authenticated;
grant execute on function public.staff_create_walkin(text, text, text) to authenticated;
grant execute on function public.staff_reset_guest_pin(text) to authenticated;
grant execute on function public.staff_create_warranty_order(text) to authenticated;
