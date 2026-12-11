-- House of Amelia guest welcome: private residence settings + token-based TV access.
-- Run once in Supabase Dashboard > SQL Editor.
-- No guest records or Wi-Fi credentials are inserted by this migration.

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.residence_welcome_settings (
  residence_id uuid primary key references public.residences(id) on delete cascade,
  wifi_network text not null default '',
  wifi_password text not null default '',
  guest_assistance_phone text not null default '+254 112 415 949',
  house_guide_url text not null default '',
  welcome_message text not null default 'We are delighted to have you with us. Settle in, make yourself comfortable, and let us take care of the details.',
  background_image_url text not null default '',
  updated_at timestamptz not null default now()
);

create table if not exists public.guest_stays (
  id uuid primary key default gen_random_uuid(),
  residence_id uuid not null references public.residences(id) on delete cascade,
  guest_name text not null,
  arrival_date date not null,
  departure_date date not null,
  access_token_hash text not null unique,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint guest_stays_valid_dates check (departure_date >= arrival_date)
);

-- If guest_stays existed before this migration, CREATE TABLE IF NOT EXISTS
-- does not add new columns. Add the token hash safely without deleting existing rows.
alter table public.guest_stays
  add column if not exists access_token_hash text;

create unique index if not exists guest_stays_access_token_hash_uidx
  on public.guest_stays (access_token_hash)
  where access_token_hash is not null;

create index if not exists guest_stays_residence_dates_idx
  on public.guest_stays (residence_id, arrival_date, departure_date);

alter table public.residence_welcome_settings enable row level security;
alter table public.guest_stays enable row level security;

drop policy if exists "Residence owners manage welcome settings" on public.residence_welcome_settings;
create policy "Residence owners manage welcome settings"
on public.residence_welcome_settings
for all to authenticated
using (
  exists (
    select 1 from public.residence_members rm
    where rm.residence_id = residence_welcome_settings.residence_id
      and rm.user_id = (select auth.uid())
      and rm.role = 'owner'
  )
)
with check (
  exists (
    select 1 from public.residence_members rm
    where rm.residence_id = residence_welcome_settings.residence_id
      and rm.user_id = (select auth.uid())
      and rm.role = 'owner'
  )
);

drop policy if exists "Residence owners manage guest stays" on public.guest_stays;
create policy "Residence owners manage guest stays"
on public.guest_stays
for all to authenticated
using (
  exists (
    select 1 from public.residence_members rm
    where rm.residence_id = guest_stays.residence_id
      and rm.user_id = (select auth.uid())
      and rm.role = 'owner'
  )
)
with check (
  exists (
    select 1 from public.residence_members rm
    where rm.residence_id = guest_stays.residence_id
      and rm.user_id = (select auth.uid())
      and rm.role = 'owner'
  )
);

-- Authenticated owners can manage records; anonymous visitors cannot query either table.
grant select, insert, update, delete on public.residence_welcome_settings, public.guest_stays to authenticated;
revoke all on public.residence_welcome_settings, public.guest_stays from anon;

-- A TV URL contains a high-entropy, per-stay access token. Only its SHA-256 hash is stored.
-- This narrowly-scoped RPC returns the welcome fields for a currently valid stay only.
create or replace function public.get_guest_welcome(p_access_token text)
returns jsonb
language sql
stable
security definer
set search_path = pg_catalog, public, extensions
as $$
  select jsonb_build_object(
    'guest_name', gs.guest_name,
    'arrival_date', gs.arrival_date,
    'departure_date', gs.departure_date,
    'residence_name', r.name,
    'residence_location', r.location,
    'wifi_network', coalesce(ws.wifi_network, ''),
    'wifi_password', coalesce(ws.wifi_password, ''),
    'guest_assistance_phone', coalesce(ws.guest_assistance_phone, ''),
    'house_guide_url', coalesce(ws.house_guide_url, ''),
    'welcome_message', coalesce(ws.welcome_message, ''),
    'background_image_url', coalesce(ws.background_image_url, '')
  )
  from public.guest_stays gs
  join public.residences r on r.id = gs.residence_id
  left join public.residence_welcome_settings ws on ws.residence_id = gs.residence_id
  where p_access_token is not null
    and length(p_access_token) >= 32
    and gs.access_token_hash = encode(extensions.digest(convert_to(p_access_token, 'UTF8'), 'sha256'), 'hex')
    and gs.is_active = true
    and current_date between gs.arrival_date and gs.departure_date
    and coalesce(r.is_active, true) = true
  limit 1;
$$;

revoke all on function public.get_guest_welcome(text) from public;
grant execute on function public.get_guest_welcome(text) to anon, authenticated;
