create table public.shift_backups (
  owner uuid primary key default auth.uid() references auth.users on delete cascade,
  saved timestamptz not null default now(),
  snapshot jsonb not null check (jsonb_typeof(snapshot) = 'object')
);
create table public.shift_shares (
  owner uuid primary key default auth.uid() references auth.users on delete cascade,
  recipient uuid not null references auth.users on delete cascade,
  saved timestamptz not null default now(),
  availability jsonb not null check (jsonb_typeof(availability) = 'object'),
  check (recipient <> owner)
);
create index shift_shares_recipient on public.shift_shares (recipient);
alter table public.shift_backups enable row level security;
alter table public.shift_shares enable row level security;
revoke all on public.shift_backups, public.shift_shares from public, anon, authenticated;
grant select, insert, update, delete on public.shift_backups, public.shift_shares to authenticated;
create policy own_backup on public.shift_backups for all to authenticated
  using ((select auth.uid()) = owner) with check ((select auth.uid()) = owner);
create policy own_availability on public.shift_shares for all to authenticated
  using ((select auth.uid()) = owner) with check ((select auth.uid()) = owner);
create policy read_shared on public.shift_shares for select to authenticated
  using ((select auth.uid()) = recipient);
