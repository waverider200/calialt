revoke execute on function public.create_guest_buyer(text, text) from public, anon, authenticated;
revoke execute on function public.create_my_buyer(text, text, text, text, text, boolean) from public, anon, authenticated;
revoke execute on function public.create_my_order(text, text, text) from public, anon, authenticated;
revoke execute on function public.respond_to_my_quote(text, boolean) from public, anon, authenticated;
