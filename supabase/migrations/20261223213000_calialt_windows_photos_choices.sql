-- Appointment windows (drop-off and pickup), set by staff and booked by customers
create table public.appointment_windows (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('dropoff','pickup')),
  starts_at timestamptz not null,
  minutes int not null default 20 check (minutes between 5 and 240),
  order_id uuid references public.orders(id) on delete set null,
  booked_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index appointment_windows_one_order_per_kind on public.appointment_windows (order_id, kind) where order_id is not null;
alter table public.appointment_windows enable row level security;
revoke all on public.appointment_windows from anon, public;
grant select, insert, update, delete on public.appointment_windows to authenticated;
create policy appt_staff_all on public.appointment_windows for all to authenticated using (public.is_staff()) with check (public.is_staff());

-- Photo the customer takes when dropping off
create table public.order_photos (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders(id) on delete cascade,
  kind text not null default 'dropoff',
  data text not null check (length(data) <= 700000),
  created_at timestamptz not null default now()
);
alter table public.order_photos enable row level security;
revoke all on public.order_photos from anon, public;
grant select, delete on public.order_photos to authenticated;
create policy photos_staff_select on public.order_photos for select to authenticated using (public.is_staff());
create policy photos_staff_delete on public.order_photos for delete to authenticated using (public.is_staff());

alter table public.orders add column quote_estimate text check (length(quote_estimate) <= 200);
alter table public.orders add column beyond_repair_choice text check (beyond_repair_choice in ('pickup','leave'));

create function public.guest_open_windows(p_order_code text, p_pin text, p_kind text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_order uuid := private.verify_guest(p_order_code, p_pin);
begin
  if v_order is null then return null; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', w.id, 'starts_at', w.starts_at, 'minutes', w.minutes) order by w.starts_at)
    from public.appointment_windows w where w.kind = p_kind and w.order_id is null and w.starts_at > now()), '[]'::jsonb);
end $$;

create function public.guest_my_windows(p_order_code text, p_pin text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_order uuid := private.verify_guest(p_order_code, p_pin);
begin
  if v_order is null then return null; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', w.id, 'kind', w.kind, 'starts_at', w.starts_at, 'minutes', w.minutes) order by w.starts_at)
    from public.appointment_windows w where w.order_id = v_order), '[]'::jsonb);
end $$;

create function public.guest_book_window(p_order_code text, p_pin text, p_window_id uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_order uuid := private.verify_guest(p_order_code, p_pin); v_status text; v_kind text; v_choice text; v_start timestamptz;
begin
  if v_order is null then return false; end if;
  select status, beyond_repair_choice into v_status, v_choice from public.orders where id = v_order;
  select kind into v_kind from public.appointment_windows where id = p_window_id and order_id is null and starts_at > now();
  if v_kind is null then return false; end if;
  if v_kind = 'dropoff' and v_status not in ('requested') then return false; end if;
  if v_kind = 'pickup' and not (v_status = 'ready_for_pickup' or (v_status = 'beyond_repair' and v_choice = 'pickup')) then return false; end if;
  update public.appointment_windows set order_id = null, booked_at = null where order_id = v_order and kind = v_kind;
  update public.appointment_windows set order_id = v_order, booked_at = now() where id = p_window_id and order_id is null returning starts_at into v_start;
  if v_start is null then return false; end if;
  insert into public.messages (order_id, sender, body)
    values (v_order, 'customer', case when v_kind = 'dropoff' then 'I booked a drop-off time. See the appointment on this order.' else 'I booked a pickup time. See the appointment on this order.' end);
  return true;
end $$;

create function public.guest_mark_dropped_off(p_order_code text, p_pin text, p_photo text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_order uuid := private.verify_guest(p_order_code, p_pin); v_rows int;
begin
  if v_order is null then return false; end if;
  if p_photo is null or left(p_photo, 11) <> 'data:image/' or length(p_photo) > 700000 then raise exception 'A photo is required'; end if;
  update public.orders set status = 'dropped_off' where id = v_order and status = 'requested';
  get diagnostics v_rows = row_count;
  if v_rows <> 1 then return false; end if;
  insert into public.order_photos (order_id, kind, data) values (v_order, 'dropoff', p_photo);
  insert into public.messages (order_id, sender, body) values (v_order, 'customer', 'I dropped it off in the trailer (photo attached).');
  return true;
end $$;

create function public.guest_beyond_repair_choice(p_order_code text, p_pin text, p_choice text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_order uuid := private.verify_guest(p_order_code, p_pin); v_rows int;
begin
  if v_order is null or p_choice not in ('pickup','leave') then return false; end if;
  update public.orders set beyond_repair_choice = p_choice,
         status = case when p_choice = 'leave' then 'left_for_parts' else status end
   where id = v_order and status = 'beyond_repair';
  get diagnostics v_rows = row_count;
  if v_rows <> 1 then return false; end if;
  insert into public.messages (order_id, sender, body) values (v_order, 'customer',
    case when p_choice = 'leave' then 'I would like to leave it with Calialt.' else 'I would like to pick up my alternator.' end);
  return true;
end $$;

create or replace function public.guest_order_lookup(p_order_code text, p_pin text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_order_id uuid := private.verify_guest(p_order_code, p_pin);
begin
  if v_order_id is null then return null; end if;
  return (
    select jsonb_build_object(
      'order_code', o.order_code, 'status', o.status, 'quote_amount', o.quote_amount,
      'quote_estimate', o.quote_estimate, 'beyond_repair_choice', o.beyond_repair_choice, 'updated_at', o.updated_at,
      'units', coalesce((select jsonb_agg(jsonb_build_object('unit_no', u.unit_no, 'equipment', u.equipment, 'part_number', u.part_number,
          'symptoms', u.symptoms, 'test_result', u.test_result, 'warranty_ends_on', u.warranty_ends_on) order by u.unit_no)
        from public.units u where u.order_id = o.id), '[]'::jsonb),
      'history', coalesce((select jsonb_agg(jsonb_build_object('status', h.status, 'note', h.note, 'at', h.created_at) order by h.created_at)
        from public.status_history h where h.order_id = o.id), '[]'::jsonb),
      'messages', coalesce((select jsonb_agg(jsonb_build_object('sender', m.sender, 'body', m.body, 'at', m.created_at) order by m.created_at)
        from public.messages m where m.order_id = o.id), '[]'::jsonb))
    from public.orders o where o.id = v_order_id);
end $$;

revoke all on function public.guest_open_windows(text,text,text), public.guest_my_windows(text,text), public.guest_book_window(text,text,uuid),
  public.guest_mark_dropped_off(text,text,text), public.guest_beyond_repair_choice(text,text,text) from public;
grant execute on function public.guest_open_windows(text,text,text), public.guest_my_windows(text,text), public.guest_book_window(text,text,uuid),
  public.guest_mark_dropped_off(text,text,text), public.guest_beyond_repair_choice(text,text,text) to anon, authenticated;
