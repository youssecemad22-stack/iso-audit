-- One-time setup for the shared conformity target.
-- Run once in the Supabase SQL editor of the audit project. Nothing else in the app needs it.
--
-- Read and write: owner only.
-- The owner test is the same one the app uses to show "Owner (sees all)": a row in public.profiles
-- whose id is the signed-in auth user and whose role is 'owner'. Here it runs inside the database,
-- so it holds even if someone calls the API directly instead of using the page.
--
-- 2026-12-21: reads narrowed from "any signed-in user" to owner only, at Youssef's request to close
-- everything. Non-owner accounts no longer see the shared target; the app falls back to the local
-- default for them. Documents and document_versions are not touched by this file.

create table if not exists public.settings (
  key        text primary key,
  value      text not null,
  updated_at timestamptz not null default now()
);

alter table public.settings enable row level security;

drop policy if exists settings_read   on public.settings;
drop policy if exists settings_insert on public.settings;
drop policy if exists settings_update on public.settings;
drop policy if exists settings_delete on public.settings;

create policy settings_read on public.settings
  for select to authenticated
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'owner'));

create policy settings_insert on public.settings
  for insert to authenticated
  with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'owner'));

create policy settings_update on public.settings
  for update to authenticated
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'owner'))
  with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'owner'));

create policy settings_delete on public.settings
  for delete to authenticated
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'owner'));

-- The app writes the row itself the first time the owner saves the target, so no seed row is needed.
