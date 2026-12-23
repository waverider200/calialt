create table public.info_drafts (
  id bigint generated always as identity primary key,
  page text not null check (length(page) <= 60),
  body text not null check (length(body) <= 50000),
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid()
);
alter table public.info_drafts enable row level security;
revoke all on public.info_drafts from anon, public;
grant select, insert, delete on public.info_drafts to authenticated;
create policy info_drafts_staff_select on public.info_drafts for select to authenticated using (public.is_staff());
create policy info_drafts_staff_insert on public.info_drafts for insert to authenticated with check (public.is_staff());
create policy info_drafts_staff_delete on public.info_drafts for delete to authenticated using (public.is_staff());
