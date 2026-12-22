-- Spam protection for guest ID creation: limit per visitor address and overall, per hour.
create table if not exists private.guest_create_log (
  id bigserial primary key,
  ip text,
  created_at timestamptz not null default now()
);
create index if not exists guest_create_log_time on private.guest_create_log (created_at);

create or replace function public.create_guest_buyer(p_phone text default null, p_email text default null)
returns table (out_buyer_code text, out_pin text)
language plpgsql security definer set search_path = '' as $$
declare
  v_pin text;
  v_code text;
  v_ip text;
begin
  if coalesce(trim(p_phone), '') = '' and coalesce(trim(p_email), '') = '' then
    raise exception 'A phone number or email is required';
  end if;
  if char_length(coalesce(p_phone, '')) > 30 or char_length(coalesce(p_email, '')) > 200 then
    raise exception 'Contact details are too long';
  end if;

  begin
    v_ip := split_part(coalesce(current_setting('request.headers', true)::json->>'x-forwarded-for', ''), ',', 1);
  exception when others then v_ip := '';
  end;

  delete from private.guest_create_log where created_at < now() - interval '2 days';
  if v_ip <> '' and (select count(*) from private.guest_create_log where ip = v_ip and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'Too many IDs requested from this connection. Please try again later or call the shop.';
  end if;
  if (select count(*) from private.guest_create_log where created_at > now() - interval '1 hour') >= 60 then
    raise exception 'We are getting a lot of requests right now. Please try again in a little while.';
  end if;
  insert into private.guest_create_log (ip) values (nullif(v_ip, ''));

  v_pin := lpad(((('x' || encode(extensions.gen_random_bytes(4), 'hex'))::bit(32)::bigint) % 1000000)::text, 6, '0');
  insert into public.buyers (kind, phone, email, pin_hash)
  values ('guest', nullif(trim(p_phone), ''), nullif(trim(p_email), ''),
          extensions.crypt(v_pin, extensions.gen_salt('bf')))
  returning public.buyers.buyer_code into v_code;
  return query select v_code, v_pin;
end $$;

revoke all on private.guest_create_log from public, anon, authenticated;
revoke execute on function public.create_guest_buyer(text, text) from public;
grant execute on function public.create_guest_buyer(text, text) to anon, authenticated;
