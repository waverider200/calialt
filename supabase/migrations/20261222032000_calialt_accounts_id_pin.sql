-- One account type: customer ID + PIN. Made by the customer on the site, or by staff at the counter.

-- Any buyer with a PIN can sign in (not just kind = guest).
create or replace function private.verify_guest_buyer(p_buyer_code text, p_pin text)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_buyer_id uuid;
begin
  select b.id into v_buyer_id from public.buyers b where b.buyer_code = upper(trim(p_buyer_code));
  if v_buyer_id is null then return null; end if;
  if private.check_buyer_pin(v_buyer_id, p_pin) then return v_buyer_id; end if;
  return null;
end $$;
revoke execute on function private.verify_guest_buyer(text, text) from public, anon, authenticated;

-- Create an account. Returns the customer ID and a PIN (shown once). Limited per connection and overall.
create function public.account_create(
  p_name text, p_phone text default null, p_email text default null,
  p_business_name text default null, p_business_type text default null, p_wants_fleet boolean default false)
returns table (out_buyer_code text, out_pin text)
language plpgsql security definer set search_path = '' as $$
declare v_pin text; v_code text; v_ip text; v_biz boolean := coalesce(trim(p_business_name), '') <> '';
begin
  if coalesce(trim(p_name), '') = '' then raise exception 'Please enter your name'; end if;
  if coalesce(trim(p_phone), '') = '' and coalesce(trim(p_email), '') = '' then
    raise exception 'A phone number or email is required so we can reach you';
  end if;
  if char_length(p_name) > 200 or char_length(coalesce(p_phone, '')) > 30 or char_length(coalesce(p_email, '')) > 200
     or char_length(coalesce(p_business_name, '')) > 200 then
    raise exception 'Something you entered is too long';
  end if;
  if p_business_type is not null and p_business_type not in ('farm','fleet','dealer','shop','other') then
    raise exception 'Invalid business type';
  end if;

  begin
    v_ip := split_part(coalesce(current_setting('request.headers', true)::json->>'x-forwarded-for', ''), ',', 1);
  exception when others then v_ip := '';
  end;
  delete from private.guest_create_log where created_at < now() - interval '2 days';
  if v_ip <> '' and (select count(*) from private.guest_create_log where ip = v_ip and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'Too many accounts requested from this connection. Please try again later or call the shop.';
  end if;
  if (select count(*) from private.guest_create_log where created_at > now() - interval '1 hour') >= 60 then
    raise exception 'We are getting a lot of requests right now. Please try again in a little while.';
  end if;
  insert into private.guest_create_log (ip) values (nullif(v_ip, ''));

  v_pin := lpad(((('x' || encode(extensions.gen_random_bytes(4), 'hex'))::bit(32)::bigint) % 1000000)::text, 6, '0');
  insert into public.buyers (kind, name, phone, email, business_name, business_type, fleet_status, pin_hash)
  values (case when v_biz then 'business' else 'guest' end, trim(p_name), nullif(trim(p_phone), ''), nullif(trim(p_email), ''),
          case when v_biz then trim(p_business_name) end, case when v_biz then p_business_type end,
          case when v_biz and p_wants_fleet then 'requested' else 'none' end,
          extensions.crypt(v_pin, extensions.gen_salt('bf')))
  returning public.buyers.buyer_code into v_code;
  return query select v_code, v_pin;
end $$;

-- Sign in: returns the profile, or null if the ID and PIN do not match.
create function public.account_get(p_buyer_code text, p_pin text)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_id uuid := private.verify_guest_buyer(p_buyer_code, p_pin);
begin
  if v_id is null then return null; end if;
  return (select jsonb_build_object('buyer_code', b.buyer_code, 'name', b.name, 'phone', b.phone, 'email', b.email,
            'business_name', b.business_name, 'business_type', b.business_type, 'fleet_status', b.fleet_status)
          from public.buyers b where b.id = v_id);
end $$;

create function public.account_update(
  p_buyer_code text, p_pin text, p_name text, p_phone text, p_email text,
  p_business_name text default null, p_business_type text default null, p_wants_fleet boolean default false)
returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_id uuid := private.verify_guest_buyer(p_buyer_code, p_pin); v_biz boolean := coalesce(trim(p_business_name), '') <> '';
begin
  if v_id is null then return false; end if;
  if coalesce(trim(p_name), '') = '' then raise exception 'Please enter your name'; end if;
  if coalesce(trim(p_phone), '') = '' and coalesce(trim(p_email), '') = '' then
    raise exception 'A phone number or email is required so we can reach you';
  end if;
  if p_business_type is not null and p_business_type not in ('farm','fleet','dealer','shop','other') then
    raise exception 'Invalid business type';
  end if;
  update public.buyers b set
    name = left(trim(p_name), 200), phone = left(nullif(trim(p_phone), ''), 30), email = left(nullif(trim(p_email), ''), 200),
    kind = case when v_biz then 'business' else 'guest' end,
    business_name = case when v_biz then left(trim(p_business_name), 200) end,
    business_type = case when v_biz then p_business_type end,
    fleet_status = case when v_biz and p_wants_fleet and b.fleet_status = 'none' then 'requested' else b.fleet_status end
  where b.id = v_id;
  return true;
end $$;

create function public.account_change_pin(p_buyer_code text, p_pin text, p_new_pin text)
returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_id uuid := private.verify_guest_buyer(p_buyer_code, p_pin);
begin
  if v_id is null then return false; end if;
  if p_new_pin !~ '^[0-9]{4,8}$' then raise exception 'PIN must be 4 to 8 digits'; end if;
  update public.buyers set pin_hash = extensions.crypt(p_new_pin, extensions.gen_salt('bf')) where id = v_id;
  return true;
end $$;

create function public.account_equipment_list(p_buyer_code text, p_pin text)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_id uuid := private.verify_guest_buyer(p_buyer_code, p_pin);
begin
  if v_id is null then return null; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', e.id, 'unit_label', e.unit_label, 'make', e.make,
            'model', e.model, 'year', e.year, 'part_number', e.part_number) order by e.created_at)
          from public.buyer_equipment e where e.buyer_id = v_id), '[]'::jsonb);
end $$;

create function public.account_equipment_add(
  p_buyer_code text, p_pin text, p_unit_label text, p_make text, p_model text, p_year int, p_part_number text)
returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_id uuid := private.verify_guest_buyer(p_buyer_code, p_pin);
begin
  if v_id is null then return false; end if;
  if (select count(*) from public.buyer_equipment where buyer_id = v_id) >= 200 then raise exception 'Equipment list is full'; end if;
  insert into public.buyer_equipment (buyer_id, unit_label, make, model, year, part_number)
  values (v_id, left(nullif(trim(p_unit_label), ''), 100), left(nullif(trim(p_make), ''), 100), left(nullif(trim(p_model), ''), 100),
          p_year, left(nullif(trim(p_part_number), ''), 100));
  return true;
end $$;

create function public.account_equipment_delete(p_buyer_code text, p_pin text, p_id uuid)
returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_id uuid := private.verify_guest_buyer(p_buyer_code, p_pin);
begin
  if v_id is null then return false; end if;
  delete from public.buyer_equipment where id = p_id and buyer_id = v_id;
  return true;
end $$;

do $$ declare f text; begin
  foreach f in array array[
    'account_create(text,text,text,text,text,boolean)','account_get(text,text)',
    'account_update(text,text,text,text,text,text,text,boolean)','account_change_pin(text,text,text)',
    'account_equipment_list(text,text)','account_equipment_add(text,text,text,text,text,int,text)',
    'account_equipment_delete(text,text,uuid)'] loop
    execute format('revoke execute on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to anon, authenticated', f);
  end loop;
end $$;
