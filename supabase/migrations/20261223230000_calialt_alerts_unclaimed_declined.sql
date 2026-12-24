-- Email alerts, automatic unclaimed notices, declined-quote pickup.

-- ---- settings and columns
alter table public.shop_settings
  add column if not exists final_notice_days int not null default 14,
  add column if not exists absorb_after_days int not null default 7,
  add column if not exists site_url text not null default 'https://waverider200.github.io/calialt/';
alter table public.buyers add column if not exists email_alerts boolean not null default true;
alter table public.orders
  add column if not exists unclaimed_notice_at timestamptz,
  add column if not exists unclaimed_final_notice_at timestamptz,
  add column if not exists storage_fee_charged numeric;
alter table public.messages add column if not exists no_email boolean not null default false;
alter table public.appointment_windows add column if not exists reminder_sent_at timestamptz;

-- ---- email outbox (filled by triggers, sent by the send-emails edge function)
create table if not exists public.email_outbox (
  id bigint generated always as identity primary key,
  order_id uuid references public.orders(id) on delete cascade,
  buyer_id uuid references public.buyers(id) on delete cascade,
  to_email text not null,
  subject text not null,
  body text not null,
  created_at timestamptz not null default now(),
  sent_at timestamptz,
  attempts int not null default 0,
  last_error text
);
alter table public.email_outbox enable row level security;
revoke all on public.email_outbox from anon, public;
grant select on public.email_outbox to authenticated;
create policy outbox_staff_select on public.email_outbox for select to authenticated using (public.is_staff());

create or replace function private.queue_email(p_order uuid, p_subject text, p_body text) returns void
language plpgsql security definer set search_path = '' as $$
declare ord record; b record; s record;
begin
  select order_code, buyer_id into ord from public.orders where id = p_order;
  if ord.order_code is null then return; end if;
  select email, email_alerts, name into b from public.buyers where id = ord.buyer_id;
  if b.email is null or btrim(b.email) = '' or not b.email_alerts then return; end if;
  select site_url into s from public.shop_settings limit 1;
  insert into public.email_outbox (order_id, buyer_id, to_email, subject, body) values (p_order, ord.buyer_id, btrim(b.email), p_subject,
    'Hello ' || coalesce(nullif(b.name, ''), 'there') || E',\n\n' || p_body || E'\n\nOpen your repair: ' || s.site_url || 'order/' || ord.order_code ||
    E'\n\nCalialt\n\nYou are getting this because your Calialt account has this email address. You can turn email updates off under My details on the site.');
end $$;
revoke all on function private.queue_email(uuid, text, text) from public, anon, authenticated;

create or replace function private.email_on_status() returns trigger
language plpgsql security definer set search_path = '' as $$
declare subj text; body text; wd int;
begin
  if new.status is not distinct from old.status then return new; end if;
  select warranty_days into wd from public.shop_settings limit 1;
  if new.status = 'dropped_off' then subj := 'We received your alternator'; body := 'We have your alternator. We will check it in and find the problem next.';
  elsif new.status = 'quote_sent' then subj := 'Your quote is ready'; body := 'Your quote is ready. Open your repair to see the price and estimated time, and to approve or decline it. Nothing is repaired until you approve.';
  elsif new.status = 'ready_for_pickup' then subj := 'Your alternator is ready for pickup'; body := 'Your repair is finished. Open your repair and book a pickup time.';
  elsif new.status = 'beyond_repair' then subj := 'We could not repair your alternator'; body := 'We could not repair your alternator. There is no charge for opening it or assessing it. Open your repair and choose to pick it up or leave it with us.';
  elsif new.status = 'picked_up' then subj := 'Thank you'; body := 'Your alternator has been picked up and this repair is closed. Your ' || wd || '-day warranty runs from the pickup day. It covers our repair work and the parts we replaced.';
  else return new; end if;
  perform private.queue_email(new.id, 'Calialt: ' || subj || ' (' || new.order_code || ')', body);
  return new;
end $$;
revoke all on function private.email_on_status() from public, anon, authenticated;
drop trigger if exists zz_orders_email_status on public.orders;
create trigger zz_orders_email_status after update of status on public.orders for each row execute function private.email_on_status();

create or replace function private.email_on_message() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.sender = 'shop' and not new.no_email then
    perform private.queue_email(new.order_id, 'Calialt: new message about your repair', 'Calialt sent you a message:' || E'\n\n' || left(new.body, 1500));
  end if;
  return new;
end $$;
revoke all on function private.email_on_message() from public, anon, authenticated;
drop trigger if exists zz_messages_email on public.messages;
create trigger zz_messages_email after insert on public.messages for each row execute function private.email_on_message();

-- ---- customer opt-out and account data
create or replace function public.account_get(p_buyer_code text, p_pin text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_id uuid := private.verify_guest_buyer(p_buyer_code, p_pin);
begin
  if v_id is null then return null; end if;
  return (select jsonb_build_object('buyer_code', b.buyer_code, 'name', b.name, 'phone', b.phone, 'email', b.email,
            'business_name', b.business_name, 'business_type', b.business_type, 'fleet_status', b.fleet_status, 'email_alerts', b.email_alerts)
          from public.buyers b where b.id = v_id);
end $$;

create or replace function public.account_set_email_alerts(p_buyer_code text, p_pin text, p_on boolean) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_id uuid := private.verify_guest_buyer(p_buyer_code, p_pin);
begin
  if v_id is null then return false; end if;
  update public.buyers set email_alerts = coalesce(p_on, true) where id = v_id;
  return true;
end $$;
revoke all on function public.account_set_email_alerts(text, text, boolean) from public;
grant execute on function public.account_set_email_alerts(text, text, boolean) to anon, authenticated;

-- ---- declined quotes: customer can choose pickup; unclaimed units can still be picked up
create or replace function public.guest_beyond_repair_choice(p_order_code text, p_pin text, p_choice text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_order uuid := private.verify_guest(p_order_code, p_pin); v_rows int;
begin
  if v_order is null or p_choice not in ('pickup','leave') then return false; end if;
  update public.orders set beyond_repair_choice = p_choice,
         status = case when p_choice = 'leave' then 'left_for_parts' else status end
   where id = v_order and (status = 'beyond_repair' or (status = 'declined' and p_choice = 'pickup'));
  get diagnostics v_rows = row_count;
  if v_rows <> 1 then return false; end if;
  insert into public.messages (order_id, sender, body) values (v_order, 'customer',
    case when p_choice = 'leave' then 'I would like to leave it with Calialt.' else 'I would like to pick up my alternator.' end);
  return true;
end $$;

create or replace function public.guest_book_window(p_order_code text, p_pin text, p_window_id uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_order uuid := private.verify_guest(p_order_code, p_pin); v_status text; v_kind text; v_choice text; v_start timestamptz; tz text;
begin
  if v_order is null then return false; end if;
  select status, beyond_repair_choice into v_status, v_choice from public.orders where id = v_order;
  select kind into v_kind from public.appointment_windows
    where id = p_window_id and order_id is null and starts_at > now() and starts_at < private.window_range_end();
  if v_kind is null then return false; end if;
  if v_kind = 'dropoff' and v_status not in ('requested') then return false; end if;
  if v_kind = 'pickup' and not (v_status in ('ready_for_pickup', 'unclaimed') or (v_status in ('beyond_repair', 'declined') and v_choice = 'pickup')) then return false; end if;
  update public.appointment_windows set order_id = null, booked_at = null, reminder_sent_at = null where order_id = v_order and kind = v_kind;
  update public.appointment_windows set order_id = v_order, booked_at = now() where id = p_window_id and order_id is null returning starts_at into v_start;
  if v_start is null then return false; end if;
  select timezone into tz from public.shop_settings limit 1;
  insert into public.messages (order_id, sender, body, no_email)
    values (v_order, 'customer', case when v_kind = 'dropoff' then 'I booked a drop-off time. See the appointment on this order.' else 'I booked a pickup time. See the appointment on this order.' end, true);
  perform private.queue_email(v_order, 'Calialt: your ' || case when v_kind = 'dropoff' then 'drop-off' else 'pickup' end || ' time is booked',
    'Your ' || case when v_kind = 'dropoff' then 'drop-off' else 'pickup' end || ' time is ' || to_char(v_start at time zone tz, 'FMDay, FMMonth FMDD "at" FMHH12:MI AM') || ' (shop time).' ||
    case when v_kind = 'dropoff' then E'\n\nDrop-off is by appointment only. Put the alternator, with its tag attached, in the drop trailer during your window, then press "I dropped it off" on your repair and take a photo.' else '' end);
  return true;
end $$;

create or replace function public.guest_order_lookup(p_order_code text, p_pin text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_order_id uuid := private.verify_guest(p_order_code, p_pin);
begin
  if v_order_id is null then return null; end if;
  return (
    select jsonb_build_object(
      'order_code', o.order_code, 'status', o.status, 'quote_amount', o.quote_amount,
      'quote_estimate', o.quote_estimate, 'beyond_repair_choice', o.beyond_repair_choice, 'updated_at', o.updated_at,
      'storage_fee_charged', o.storage_fee_charged,
      'units', coalesce((select jsonb_agg(jsonb_build_object('unit_no', u.unit_no, 'equipment', u.equipment, 'part_number', u.part_number,
          'symptoms', u.symptoms, 'test_result', u.test_result, 'warranty_ends_on', u.warranty_ends_on) order by u.unit_no)
        from public.units u where u.order_id = o.id), '[]'::jsonb),
      'history', coalesce((select jsonb_agg(jsonb_build_object('status', h.status, 'note', h.note, 'at', h.created_at) order by h.created_at)
        from public.status_history h where h.order_id = o.id), '[]'::jsonb),
      'messages', coalesce((select jsonb_agg(jsonb_build_object('sender', m.sender, 'body', m.body, 'at', m.created_at) order by m.created_at)
        from public.messages m where m.order_id = o.id), '[]'::jsonb))
    from public.orders o where o.id = v_order_id);
end $$;

-- ---- automatic unclaimed notices (stage 1 and final notice). Absorbing a unit stays your decision (back office button).
create or replace function private.run_unclaimed() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare s record; r record; n1 int := 0; n2 int := 0; msg text; absorb_on text;
begin
  select * into s from public.shop_settings limit 1;
  for r in
    select o.id, o.order_code, (select max(h.created_at) from public.status_history h where h.order_id = o.id and h.status = o.status) as since
    from public.orders o
    where o.status in ('ready_for_pickup', 'declined', 'beyond_repair') and o.unclaimed_notice_at is null
      and not exists (select 1 from public.appointment_windows w where w.order_id = o.id and w.kind = 'pickup' and w.starts_at > now())
  loop
    if r.since is not null and r.since <= now() - make_interval(days => s.unclaimed_after_days) then
      update public.orders set status = 'unclaimed', unclaimed_notice_at = now(), storage_fee_charged = coalesce(s.storage_fee, 0) where id = r.id;
      msg := 'Your alternator (' || r.order_code || ') has not been picked up and is now considered unclaimed. A one-time storage fee of $' || trim(to_char(coalesce(s.storage_fee, 0), 'FM999990.00')) ||
             ' now applies. Please open your repair and book a pickup time, or message us. If no action is taken, your alternator will be absorbed by Calialt (kept, sold or salvaged for parts).';
      insert into public.messages (order_id, sender, body, no_email) values (r.id, 'shop', msg, true);
      perform private.queue_email(r.id, 'Calialt: your alternator is unclaimed (' || r.order_code || ')', msg);
      n1 := n1 + 1;
    end if;
  end loop;
  for r in
    select o.id, o.order_code from public.orders o
    where o.status = 'unclaimed' and o.unclaimed_notice_at is not null and o.unclaimed_final_notice_at is null
      and o.unclaimed_notice_at <= now() - make_interval(days => s.final_notice_days)
      and not exists (select 1 from public.appointment_windows w where w.order_id = o.id and w.kind = 'pickup' and w.starts_at > now())
  loop
    absorb_on := to_char((now() + make_interval(days => s.absorb_after_days)) at time zone s.timezone, 'FMDay, FMMonth FMDD');
    update public.orders set unclaimed_final_notice_at = now() where id = r.id;
    msg := 'Final notice: your alternator (' || r.order_code || ') is still unclaimed. If you do not pick it up or contact us by ' || absorb_on ||
           ', it will be absorbed by Calialt (kept, sold or salvaged for parts). The one-time storage fee of $' || trim(to_char(coalesce(s.storage_fee, 0), 'FM999990.00')) || ' applies. Open your repair to book a pickup time.';
    insert into public.messages (order_id, sender, body, no_email) values (r.id, 'shop', msg, true);
    perform private.queue_email(r.id, 'Calialt: FINAL notice for your alternator (' || r.order_code || ')', msg);
    n2 := n2 + 1;
  end loop;
  return jsonb_build_object('unclaimed_notices', n1, 'final_notices', n2);
end $$;
revoke all on function private.run_unclaimed() from public, anon, authenticated;

-- appointment reminders (once, when the time is within 24 hours and was booked earlier than that)
create or replace function private.run_reminders() returns int
language plpgsql security definer set search_path = '' as $$
declare w record; tz text; n int := 0;
begin
  select timezone into tz from public.shop_settings limit 1;
  for w in select id, kind, starts_at, order_id from public.appointment_windows
           where order_id is not null and reminder_sent_at is null and starts_at > now() and starts_at <= now() + interval '24 hours'
             and booked_at < starts_at - interval '24 hours'
  loop
    update public.appointment_windows set reminder_sent_at = now() where id = w.id;
    perform private.queue_email(w.order_id, 'Calialt: reminder, your ' || case when w.kind = 'dropoff' then 'drop-off' else 'pickup' end || ' time is coming up',
      'Reminder: your ' || case when w.kind = 'dropoff' then 'drop-off' else 'pickup' end || ' time is ' || to_char(w.starts_at at time zone tz, 'FMDay, FMMonth FMDD "at" FMHH12:MI AM') || ' (shop time).');
    n := n + 1;
  end loop;
  return n;
end $$;
revoke all on function private.run_reminders() from public, anon, authenticated;
