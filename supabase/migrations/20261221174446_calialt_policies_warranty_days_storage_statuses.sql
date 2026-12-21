-- Warranty counted in days (30), unclaimed after 20 days, optional storage fee,
-- and two new outcomes for units that are beyond repair.
alter table public.shop_settings
  add column warranty_days int check (warranty_days is null or warranty_days > 0) default 30,
  add column storage_fee numeric(10,2) check (storage_fee is null or storage_fee >= 0);

update public.shop_settings set warranty_days = 30, unclaimed_after_days = 20;

create or replace function public.set_warranty_on_pickup() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_days int;
begin
  if new.status = 'picked_up' and old.status is distinct from 'picked_up' then
    select warranty_days into v_days from public.shop_settings limit 1;
    if v_days is not null then
      update public.units
      set warranty_ends_on = current_date + v_days
      where order_id = new.id and warranty_ends_on is null;
    end if;
  end if;
  return new;
end $$;

alter table public.shop_settings drop column warranty_months;

alter table public.orders drop constraint orders_status_check;
alter table public.orders add constraint orders_status_check check (status in (
  'requested','dropped_off','checked_in','diagnosing','quote_sent','approved','in_repair',
  'bench_tested','ready_for_pickup','picked_up','declined','beyond_repair','left_for_parts',
  'unclaimed','canceled'));

-- Units left for parts are no longer "waiting"; beyond-repair and declined units still need a decision or pickup.
create or replace view public.v_stuck_orders with (security_invoker = true) as
  select o.order_code, b.buyer_code, o.status, s.since as in_status_since,
         round(extract(epoch from (now() - s.since)) / 86400, 1) as days_in_status
  from public.orders o
  join public.buyers b on b.id = o.buyer_id
  cross join lateral (
    select coalesce(max(h.created_at), o.created_at) as since
    from public.status_history h where h.order_id = o.id and h.status = o.status) s
  where o.status not in ('picked_up', 'canceled', 'left_for_parts')
  order by days_in_status desc;

create or replace view public.v_unclaimed_candidates with (security_invoker = true) as
  select s.order_code, s.buyer_code, s.in_status_since, s.days_in_status
  from public.v_stuck_orders s
  where s.status in ('ready_for_pickup', 'beyond_repair', 'declined')
    and exists (select 1 from public.shop_settings ss
                where ss.unclaimed_after_days is not null and s.days_in_status >= ss.unclaimed_after_days);
