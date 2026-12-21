create view public.v_orders_by_status with (security_invoker = true) as
  select status, count(*)::int as orders from public.orders group by status;

create view public.v_stuck_orders with (security_invoker = true) as
  select o.order_code, b.buyer_code, o.status, s.since as in_status_since,
         round(extract(epoch from (now() - s.since)) / 86400, 1) as days_in_status
  from public.orders o
  join public.buyers b on b.id = o.buyer_id
  cross join lateral (
    select coalesce(max(h.created_at), o.created_at) as since
    from public.status_history h where h.order_id = o.id and h.status = o.status) s
  where o.status not in ('picked_up', 'declined', 'canceled')
  order by days_in_status desc;

create view public.v_unclaimed_candidates with (security_invoker = true) as
  select s.order_code, s.buyer_code, s.in_status_since, s.days_in_status
  from public.v_stuck_orders s
  where s.status = 'ready_for_pickup'
    and exists (select 1 from public.shop_settings ss
                where ss.unclaimed_after_days is not null and s.days_in_status >= ss.unclaimed_after_days);

create view public.v_turnaround with (security_invoker = true) as
  select o.order_code, o.buyer_id, d.at as dropped_off_at, r.at as ready_at,
         round(extract(epoch from (r.at - d.at)) / 86400, 1) as days_to_ready
  from public.orders o
  cross join lateral (select min(created_at) as at from public.status_history
                      where order_id = o.id and status in ('dropped_off', 'checked_in')) d
  cross join lateral (select min(created_at) as at from public.status_history
                      where order_id = o.id and status = 'ready_for_pickup') r
  where d.at is not null and r.at is not null;

create view public.v_turnaround_monthly with (security_invoker = true) as
  select date_trunc('month', ready_at)::date as month, count(*)::int as orders,
         round(avg(days_to_ready), 1) as avg_days_to_ready
  from public.v_turnaround group by 1 order by 1;

create view public.v_quote_stats with (security_invoker = true) as
  select date_trunc('month', created_at)::date as month,
         count(*) filter (where quote_amount is not null)::int as quotes,
         count(*) filter (where quote_approved_at is not null)::int as approved,
         count(*) filter (where status = 'declined')::int as declined,
         round(100.0 * count(*) filter (where quote_approved_at is not null)
               / nullif(count(*) filter (where quote_amount is not null), 0), 1) as approval_rate_pct
  from public.orders group by 1 order by 1;

create view public.v_revenue_monthly with (security_invoker = true) as
  select date_trunc('month', paid_at)::date as month, count(*)::int as paid_orders,
         coalesce(sum(quote_amount), 0) as revenue
  from public.orders where paid_at is not null group by 1 order by 1;

create view public.v_common_units with (security_invoker = true) as
  select coalesce(part_number, 'unknown') as part_number, count(*)::int as units
  from public.units group by 1 order by units desc;

create view public.v_failure_types with (security_invoker = true) as
  select coalesce(failure_type, 'unclassified') as failure_type, count(*)::int as units
  from public.units group by 1 order by units desc;

create view public.v_warranty_returns with (security_invoker = true) as
  select w.order_code as claim_order, w.created_at as claim_date,
         orig.order_code as original_order, orig.created_at as original_date,
         (select string_agg(distinct u.failure_type, ', ') from public.units u
          where u.order_id = w.id and u.failure_type is not null) as claim_failure
  from public.orders w join public.orders orig on orig.id = w.original_order_id
  where w.is_warranty_claim;

create view public.v_buyer_summary with (security_invoker = true) as
  select b.buyer_code, b.kind, b.name, b.business_name, b.fleet_status, b.net30_approved,
         count(o.id)::int as orders,
         count(o.id) filter (where o.paid_at is not null)::int as paid_orders,
         coalesce(sum(o.quote_amount) filter (where o.paid_at is not null), 0) as total_paid,
         max(o.created_at) as last_order_at,
         count(o.id) > 1 as repeat_customer
  from public.buyers b left join public.orders o on o.buyer_id = b.id
  group by b.id;

create view public.v_order_margin with (security_invoker = true) as
  select o.order_code, o.quote_amount, coalesce(p.parts_cost, 0) as parts_cost,
         o.quote_amount - coalesce(p.parts_cost, 0) as margin
  from public.orders o
  left join (select order_id, sum(cost) as parts_cost from public.parts_used group by order_id) p
    on p.order_id = o.id
  where o.quote_amount is not null;

create view public.v_unread_messages with (security_invoker = true) as
  select o.order_code, count(*)::int as unread, max(m.created_at) as latest
  from public.messages m join public.orders o on o.id = m.order_id
  where m.sender = 'customer' and m.read_at is null
  group by o.order_code order by latest desc;

revoke all on all tables in schema public from anon;
