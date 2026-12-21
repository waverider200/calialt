create function private.verify_guest(p_order_code text, p_pin text)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_order_id uuid;
  v_buyer public.buyers;
begin
  select o.id into v_order_id from public.orders o
  where o.order_code = upper(trim(p_order_code));
  if v_order_id is null then
    return null;
  end if;

  select b.* into v_buyer from public.buyers b
  join public.orders o on o.buyer_id = b.id
  where o.id = v_order_id;

  if v_buyer.pin_hash is null then
    return null;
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
    return null;
  end if;

  if v_buyer.failed_pin_attempts <> 0 or v_buyer.locked_until is not null then
    update public.buyers set failed_pin_attempts = 0, locked_until = null where id = v_buyer.id;
  end if;
  return v_order_id;
end $$;

revoke execute on function private.verify_guest(text, text) from public, anon, authenticated;

create function public.create_guest_buyer(p_phone text default null, p_email text default null)
returns table (out_buyer_code text, out_pin text)
language plpgsql security definer set search_path = '' as $$
declare
  v_pin text;
  v_code text;
begin
  if coalesce(trim(p_phone), '') = '' and coalesce(trim(p_email), '') = '' then
    raise exception 'A phone number or email is required';
  end if;
  if char_length(coalesce(p_phone, '')) > 30 or char_length(coalesce(p_email, '')) > 200 then
    raise exception 'Contact details are too long';
  end if;

  v_pin := lpad(((('x' || encode(extensions.gen_random_bytes(4), 'hex'))::bit(32)::bigint) % 1000000)::text, 6, '0');

  insert into public.buyers (kind, phone, email, pin_hash)
  values ('guest', nullif(trim(p_phone), ''), nullif(trim(p_email), ''),
          extensions.crypt(v_pin, extensions.gen_salt('bf')))
  returning public.buyers.buyer_code into v_code;

  return query select v_code, v_pin;
end $$;

create function public.create_my_buyer(
  p_name text,
  p_phone text default null,
  p_kind text default 'individual',
  p_business_name text default null,
  p_business_type text default null,
  p_wants_fleet boolean default false)
returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_code text;
  v_email text;
begin
  if v_uid is null then
    raise exception 'Sign in first';
  end if;
  if p_kind not in ('individual', 'business') then
    raise exception 'Invalid account type';
  end if;

  select b.buyer_code into v_code from public.buyers b where b.auth_user_id = v_uid;
  if v_code is not null then
    return v_code;
  end if;

  select u.email into v_email from auth.users u where u.id = v_uid;

  insert into public.buyers (auth_user_id, kind, name, phone, email, business_name, business_type, fleet_status)
  values (v_uid, p_kind, left(p_name, 200), left(p_phone, 30), v_email,
          case when p_kind = 'business' then left(p_business_name, 200) end,
          case when p_kind = 'business' then p_business_type end,
          case when p_kind = 'business' and p_wants_fleet then 'requested' else 'none' end)
  returning public.buyers.buyer_code into v_code;

  return v_code;
end $$;

create function public.guest_order_lookup(p_order_code text, p_pin text)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_order_id uuid := private.verify_guest(p_order_code, p_pin);
begin
  if v_order_id is null then
    return null;
  end if;
  return (
    select jsonb_build_object(
      'order_code', o.order_code,
      'status', o.status,
      'quote_amount', o.quote_amount,
      'updated_at', o.updated_at,
      'units', coalesce((select jsonb_agg(jsonb_build_object(
          'unit_no', u.unit_no, 'equipment', u.equipment, 'part_number', u.part_number,
          'symptoms', u.symptoms, 'test_result', u.test_result,
          'warranty_ends_on', u.warranty_ends_on) order by u.unit_no)
        from public.units u where u.order_id = o.id), '[]'::jsonb),
      'history', coalesce((select jsonb_agg(jsonb_build_object(
          'status', h.status, 'note', h.note, 'at', h.created_at) order by h.created_at)
        from public.status_history h where h.order_id = o.id), '[]'::jsonb),
      'messages', coalesce((select jsonb_agg(jsonb_build_object(
          'sender', m.sender, 'body', m.body, 'at', m.created_at) order by m.created_at)
        from public.messages m where m.order_id = o.id), '[]'::jsonb))
    from public.orders o where o.id = v_order_id);
end $$;

create function public.guest_send_message(p_order_code text, p_pin text, p_body text)
returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_order_id uuid := private.verify_guest(p_order_code, p_pin);
begin
  if v_order_id is null then
    return false;
  end if;
  if char_length(coalesce(trim(p_body), '')) not between 1 and 2000 then
    raise exception 'Message must be 1 to 2000 characters';
  end if;
  insert into public.messages (order_id, sender, body) values (v_order_id, 'customer', trim(p_body));
  return true;
end $$;

revoke execute on function public.create_guest_buyer(text, text) from public, anon, authenticated;
revoke execute on function public.create_my_buyer(text, text, text, text, text, boolean) from public, anon, authenticated;
revoke execute on function public.guest_order_lookup(text, text) from public, anon, authenticated;
revoke execute on function public.guest_send_message(text, text, text) from public, anon, authenticated;

grant execute on function public.create_guest_buyer(text, text) to anon, authenticated;
grant execute on function public.create_my_buyer(text, text, text, text, text, boolean) to authenticated;
grant execute on function public.guest_order_lookup(text, text) to anon, authenticated;
grant execute on function public.guest_send_message(text, text, text) to anon, authenticated;
