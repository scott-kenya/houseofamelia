-- Extend the guest welcome RPC with the published residence gallery images.
-- Image paths are returned only through the existing high-entropy guest access token.

alter table public.residence_welcome_settings
  add column if not exists music_url text not null default '';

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
    'background_image_url', coalesce(ws.background_image_url, ''),
    'music_url', coalesce(ws.music_url, ''),
    'image_paths', coalesce((
      select jsonb_agg(ri.storage_path order by ri.sort_order asc, ri.created_at asc)
      from public.residence_images ri
      where ri.residence_id = gs.residence_id
        and ri.is_published = true
    ), '[]'::jsonb)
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
