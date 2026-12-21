-- New status for repairs a customer starts online before dropping the unit off
alter table public.orders drop constraint orders_status_check;
alter table public.orders add constraint orders_status_check check (status in (
  'requested','dropped_off','checked_in','diagnosing','quote_sent','approved','in_repair',
  'bench_tested','ready_for_pickup','picked_up','declined','unclaimed','canceled'));

-- Did the "we received your unit" text or call reach the customer?
alter table public.orders add column contact_check text not null default 'unchecked'
  check (contact_check in ('unchecked','ok','failed'));

-- Walk-ins with no phone or email
alter table public.buyers add column no_digital_contact boolean not null default false;

-- What actually failed, for the stats
alter table public.units add column failure_type text;

-- Parts used on each job, so you can see real margin
create table public.parts_used (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  unit_id uuid references public.units(id) on delete set null,
  description text not null,
  cost numeric(10,2) not null check (cost >= 0),
  created_at timestamptz not null default now()
);
create index parts_used_order_idx on public.parts_used (order_id);
create index parts_used_unit_idx on public.parts_used (unit_id);

-- Shop settings (one row). Values you have not decided yet are left empty.
create table public.shop_settings (
  id boolean primary key default true check (id),
  shop_name text not null default 'Calialt',
  warranty_months int check (warranty_months is null or warranty_months > 0) default 12,
  diagnostic_fee numeric(10,2) check (diagnostic_fee is null or diagnostic_fee >= 0),
  unclaimed_after_days int check (unclaimed_after_days is null or unclaimed_after_days > 0),
  updated_at timestamptz not null default now()
);
insert into public.shop_settings default values;

create trigger shop_settings_touch before update on public.shop_settings
  for each row execute function public.touch_updated_at();

alter table public.parts_used enable row level security;
alter table public.shop_settings enable row level security;
create policy staff_all_parts on public.parts_used for all to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));
create policy staff_all_settings on public.shop_settings for all to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));

-- Warranty end date is filled in automatically when the unit is picked up
create function public.set_warranty_on_pickup() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_months int;
begin
  if new.status = 'picked_up' and old.status is distinct from 'picked_up' then
    select warranty_months into v_months from public.shop_settings limit 1;
    if v_months is not null then
      update public.units
      set warranty_ends_on = (current_date + make_interval(months => v_months))::date
      where order_id = new.id and warranty_ends_on is null;
    end if;
  end if;
  return new;
end $$;

create trigger orders_set_warranty after update of status on public.orders
  for each row execute function public.set_warranty_on_pickup();

revoke execute on function public.set_warranty_on_pickup() from public, anon, authenticated;

-- Private storage for check-in photos (staff only)
insert into storage.buckets (id, name, public) values ('order-photos', 'order-photos', false)
on conflict (id) do nothing;
create policy staff_photos_all on storage.objects for all to authenticated
  using (bucket_id = 'order-photos' and (select public.is_staff()))
  with check (bucket_id = 'order-photos' and (select public.is_staff()));

-- Live updates for your dashboard and chat
alter publication supabase_realtime add table public.messages, public.orders;

revoke all on all tables in schema public from anon;
