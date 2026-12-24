create or replace function public.staff_reset_codes_if_empty() returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_staff() then raise exception 'Staff only'; end if;
  if exists (select 1 from public.buyers) or exists (select 1 from public.orders) then return false; end if;
  perform setval('public.buyer_code_seq', 1, false);
  perform setval('public.order_code_seq', 1, false);
  return true;
end $$;
revoke all on function public.staff_reset_codes_if_empty() from public, anon;
grant execute on function public.staff_reset_codes_if_empty() to authenticated;
