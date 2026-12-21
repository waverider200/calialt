-- One row per unit that has a warranty end date. days_left is negative once it has expired.
create or replace view public.v_warranties with (security_invoker = true) as
  select u.id as unit_id, o.order_code, b.buyer_code,
         coalesce(b.name, b.business_name) as customer_name, b.phone, b.email,
         u.equipment, u.part_number, u.failure_type, u.warranty_ends_on,
         (u.warranty_ends_on - current_date) as days_left,
         (u.warranty_ends_on >= current_date) as is_active,
         o.is_warranty_claim,
         exists (select 1 from public.orders c where c.original_order_id = o.id) as has_claim
  from public.units u
  join public.orders o on o.id = u.order_id
  join public.buyers b on b.id = o.buyer_id
  where u.warranty_ends_on is not null;
