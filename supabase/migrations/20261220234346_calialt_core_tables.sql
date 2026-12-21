create extension if not exists pgcrypto with schema extensions;
create schema if not exists private;

create sequence public.buyer_code_seq start 1;
create sequence public.order_code_seq start 1;

create table public.staff (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.buyers (
  id uuid primary key default gen_random_uuid(),
  buyer_code text not null unique
    default ('C-' || lpad(nextval('public.buyer_code_seq')::text, 5, '0')),
  auth_user_id uuid unique references auth.users(id) on delete set null,
  kind text not null default 'guest' check (kind in ('guest','individual','business')),
  name text,
  phone text,
  email text,
  business_name text,
  business_type text check (business_type in ('farm','fleet','dealer','shop','other')),
  fleet_status text not null default 'none' check (fleet_status in ('none','requested','approved')),
  net30_approved boolean not null default false,
  notes text,
  pin_hash text,
  failed_pin_attempts int not null default 0,
  locked_until timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index buyers_phone_idx on public.buyers (phone);
create index buyers_email_idx on public.buyers (email);

create table public.buyer_equipment (
  id uuid primary key default gen_random_uuid(),
  buyer_id uuid not null references public.buyers(id) on delete cascade,
  unit_label text,
  make text,
  model text,
  year int,
  part_number text,
  created_at timestamptz not null default now()
);
create index buyer_equipment_buyer_idx on public.buyer_equipment (buyer_id);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_code text not null unique
    default ('CA-' || to_char(now(), 'YY') || '-' || lpad(nextval('public.order_code_seq')::text, 4, '0')),
  buyer_id uuid not null references public.buyers(id) on delete restrict,
  status text not null default 'dropped_off' check (status in (
    'dropped_off','checked_in','diagnosing','quote_sent','approved','in_repair',
    'bench_tested','ready_for_pickup','picked_up','declined','unclaimed','canceled')),
  is_warranty_claim boolean not null default false,
  original_order_id uuid references public.orders(id) on delete set null,
  quote_amount numeric(10,2),
  quote_approved_at timestamptz,
  paid_at timestamptz,
  internal_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index orders_buyer_idx on public.orders (buyer_id);
create index orders_status_idx on public.orders (status);
create index orders_original_idx on public.orders (original_order_id);

create table public.units (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  unit_no int not null default 1,
  equipment text,
  part_number text,
  symptoms text,
  test_result text,
  warranty_ends_on date,
  photo_paths text[] not null default '{}',
  created_at timestamptz not null default now(),
  unique (order_id, unit_no)
);

create table public.status_history (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders(id) on delete cascade,
  status text not null,
  note text,
  changed_by uuid,
  created_at timestamptz not null default now()
);
create index status_history_order_idx on public.status_history (order_id);

create table public.messages (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders(id) on delete cascade,
  sender text not null check (sender in ('shop','customer')),
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index messages_order_idx on public.messages (order_id);

create function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger buyers_touch before update on public.buyers
  for each row execute function public.touch_updated_at();
create trigger orders_touch before update on public.orders
  for each row execute function public.touch_updated_at();

create function public.log_order_status() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    insert into public.status_history (order_id, status, changed_by)
    values (new.id, new.status, (select auth.uid()));
  end if;
  return new;
end $$;

create trigger orders_log_status_ins after insert on public.orders
  for each row execute function public.log_order_status();
create trigger orders_log_status_upd after update of status on public.orders
  for each row execute function public.log_order_status();

create function public.is_staff() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.staff where user_id = (select auth.uid()))
$$;

alter table public.staff enable row level security;
alter table public.buyers enable row level security;
alter table public.buyer_equipment enable row level security;
alter table public.orders enable row level security;
alter table public.units enable row level security;
alter table public.status_history enable row level security;
alter table public.messages enable row level security;

create policy staff_all_buyers on public.buyers for all to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));
create policy staff_all_equipment on public.buyer_equipment for all to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));
create policy staff_all_orders on public.orders for all to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));
create policy staff_all_units on public.units for all to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));
create policy staff_all_history on public.status_history for all to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));
create policy staff_all_messages on public.messages for all to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));

create policy own_buyer_select on public.buyers for select to authenticated
  using (auth_user_id = (select auth.uid()));
create policy own_equipment_all on public.buyer_equipment for all to authenticated
  using (buyer_id in (select id from public.buyers where auth_user_id = (select auth.uid())))
  with check (buyer_id in (select id from public.buyers where auth_user_id = (select auth.uid())));
create policy own_orders_select on public.orders for select to authenticated
  using (buyer_id in (select id from public.buyers where auth_user_id = (select auth.uid())));
create policy own_units_select on public.units for select to authenticated
  using (order_id in (select o.id from public.orders o join public.buyers b on b.id = o.buyer_id
                      where b.auth_user_id = (select auth.uid())));
create policy own_history_select on public.status_history for select to authenticated
  using (order_id in (select o.id from public.orders o join public.buyers b on b.id = o.buyer_id
                      where b.auth_user_id = (select auth.uid())));
create policy own_messages_select on public.messages for select to authenticated
  using (order_id in (select o.id from public.orders o join public.buyers b on b.id = o.buyer_id
                      where b.auth_user_id = (select auth.uid())));
create policy own_messages_insert on public.messages for insert to authenticated
  with check (sender = 'customer' and order_id in (
    select o.id from public.orders o join public.buyers b on b.id = o.buyer_id
    where b.auth_user_id = (select auth.uid())));

revoke all on all tables in schema public from anon;

revoke execute on function public.is_staff() from public, anon;
grant execute on function public.is_staff() to authenticated;
revoke execute on function public.log_order_status() from public, anon, authenticated;
revoke execute on function public.touch_updated_at() from public, anon, authenticated;
