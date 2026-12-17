-- Permanent residence TV welcome endpoint.
-- Resolves the current active guest stay and live residence welcome settings
-- without requiring a per-stay URL token on the physical TV.

create or replace function public.get_tv_welcome(p_residence_id uuid)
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
    'background_image_url', coalesce(ws.background_image_url, ''),
    'music_url', coalesce(ws.music_url, ''),
    'image_paths', coalesce((
      select jsonb_agg(ri.storage_path order by ri.sort_order asc, ri.created_at asc)
      from public.residence_images ri
      where ri.residence_id = r.id
        and ri.is_published = true
    ), '[]'::jsonb)
  )
  from public.residences r
  left join public.residence_welcome_settings ws on ws.residence_id = r.id
  left join lateral (
    select gs.*
    from public.guest_stays gs
    where gs.residence_id = r.id
      and gs.is_active = true
      and (now() at time zone 'Africa/Nairobi')::date between gs.arrival_date and gs.departure_date
    order by gs.created_at desc
    limit 1
  ) gs on true
  where r.id = p_residence_id
    and coalesce(r.is_active, true) = true
  limit 1;
$$;

revoke all on function public.get_tv_welcome(uuid) from public;
grant execute on function public.get_tv_welcome(uuid) to anon, authenticated;


-- Secure TV device pairing and welcome access.
-- The legacy public TV function is retained only as a safe generic response so
-- older TV browsers do not expose guest or Wi-Fi information.

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.tv_device_pairings (
  id uuid primary key default gen_random_uuid(),
  residence_id uuid not null references public.residences(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null default (now() + interval '30 minutes'),
  used_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.tv_devices (
  id uuid primary key default gen_random_uuid(),
  residence_id uuid not null references public.residences(id) on delete cascade,
  token_hash text not null unique,
  last_seen_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  revoked_at timestamptz
);

alter table public.tv_device_pairings enable row level security;
alter table public.tv_devices enable row level security;

revoke all on public.tv_device_pairings from anon, authenticated;
revoke all on public.tv_devices from anon, authenticated;

create or replace function public.create_tv_pairing(p_residence_id uuid)
returns text
language plpgsql
security definer
set search_path = pg_catalog, public, extensions
as $$
declare
  pairing_token text := encode(gen_random_bytes(24), 'base64');
begin
  pairing_token := replace(replace(replace(pairing_token, '+', '-'), '/', '_'), '=', '');
  insert into public.tv_device_pairings(residence_id, token_hash)
  values (p_residence_id, encode(digest(pairing_token, 'sha256'), 'hex'));
  return pairing_token;
end;
$$;
revoke all on function public.create_tv_pairing(uuid) from public;

create or replace function public.claim_tv_pairing(p_residence_id uuid, p_pairing_token text, p_device_token text)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog, public, extensions
as $$
declare
  pairing_id uuid;
begin
  if length(coalesce(p_pairing_token,'')) < 20 or length(coalesce(p_device_token,'')) < 20 then return false; end if;
  select id into pairing_id
  from public.tv_device_pairings
  where residence_id = p_residence_id
    and token_hash = encode(digest(p_pairing_token, 'sha256'), 'hex')
    and used_at is null
    and expires_at > now()
  order by created_at desc
  limit 1;
  if pairing_id is null then return false; end if;
  insert into public.tv_devices(residence_id, token_hash, last_seen_at, revoked_at)
  values (p_residence_id, encode(digest(p_device_token, 'sha256'), 'hex'), now(), null)
  on conflict (token_hash) do update set residence_id = excluded.residence_id, last_seen_at = now(), revoked_at = null;
  update public.tv_device_pairings set used_at = now() where id = pairing_id;
  return true;
end;
$$;
revoke all on function public.claim_tv_pairing(uuid,text,text) from public;
grant execute on function public.claim_tv_pairing(uuid,text,text) to anon, authenticated;

create or replace function public.get_tv_welcome(p_residence_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = pg_catalog, public, extensions
as $$
  select jsonb_build_object(
    'authorized', false,
    'residence_name', r.name,
    'residence_location', r.location,
    'background_image_url', coalesce(ws.background_image_url, ''),
    'image_paths', coalesce((select jsonb_agg(ri.storage_path order by ri.sort_order asc, ri.created_at asc) from public.residence_images ri where ri.residence_id = r.id and ri.is_published = true), '[]'::jsonb)
  )
  from public.residences r
  left join public.residence_welcome_settings ws on ws.residence_id = r.id
  where r.id = p_residence_id and coalesce(r.is_active, true) = true
  limit 1;
$$;
revoke all on function public.get_tv_welcome(uuid) from public;
grant execute on function public.get_tv_welcome(uuid) to anon, authenticated;

create or replace function public.get_tv_welcome_secure(p_residence_id uuid, p_device_token text)
returns jsonb
language sql
stable
security definer
set search_path = pg_catalog, public, extensions
as $$
  select case when d.id is null then jsonb_build_object('authorized', false) else jsonb_build_object(
    'authorized', true,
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
    'background_image_url', coalesce(ws.background_image_url, ''),
    'music_url', coalesce(ws.music_url, ''),
    'image_paths', coalesce((select jsonb_agg(ri.storage_path order by ri.sort_order asc, ri.created_at asc) from public.residence_images ri where ri.residence_id = r.id and ri.is_published = true), '[]'::jsonb)
  ) end
  from public.residences r
  left join public.residence_welcome_settings ws on ws.residence_id = r.id
  left join public.tv_devices d on d.residence_id = r.id and d.token_hash = encode(digest(coalesce(p_device_token,''), 'sha256'), 'hex') and d.revoked_at is null
  left join lateral (
    select gs.* from public.guest_stays gs
    where gs.residence_id = r.id and gs.is_active = true
      and (now() at time zone 'Africa/Nairobi')::date between gs.arrival_date and gs.departure_date
    order by gs.created_at desc limit 1
  ) gs on true
  where r.id = p_residence_id and coalesce(r.is_active, true) = true
  limit 1;
$$;
revoke all on function public.get_tv_welcome_secure(uuid,text) from public;
grant execute on function public.get_tv_welcome_secure(uuid,text) to anon, authenticated;
