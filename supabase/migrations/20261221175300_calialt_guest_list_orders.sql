-- A guest can see all of their repairs with customer ID + PIN.
create function public.guest_list_orders(p_buyer_code text, p_pin text)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_buyer uuid := private.verify_guest_buyer(p_buyer_code, p_pin);
begin
  if v_buyer is null then
    return null;
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'order_code', o.order_code, 'status', o.status, 'created_at', o.created_at,
      'equipment', (select string_agg(u.equipment, ', ' order by u.unit_no) from public.units u where u.order_id = o.id))
      order by o.created_at desc)
    from public.orders o where o.buyer_id = v_buyer), '[]'::jsonb);
end $$;

revoke execute on function public.guest_list_orders(text, text) from public, anon, authenticated;
grant execute on function public.guest_list_orders(text, text) to anon, authenticated;
