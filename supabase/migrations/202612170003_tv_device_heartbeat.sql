-- Keep the TV device last_seen_at current whenever the paired TV polls.
-- This also lets the admin side identify which paired device is actually in use.

create or replace function public.get_tv_welcome_secure(
  p_residence_id uuid,
  p_device_token text
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = pg_catalog, public, extensions
as $$
declare
  v_device_id uuid;
  v_result jsonb;
begin
  select d.id
    into v_device_id
  from public.tv_devices d
  where d.residence_id = p_residence_id
    and d.token_hash = encode(digest(coalesce(p_device_token, ''), 'sha256'), 'hex')
    and d.revoked_at is null
  limit 1;

  if v_device_id is null then
    return jsonb_build_object('authorized', false);
  end if;

  update public.tv_devices
  set last_seen_at = now()
  where id = v_device_id;

  select jsonb_build_object(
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
    'image_paths', coalesce((
      select jsonb_agg(
        ri.storage_path
        order by ri.sort_order asc, ri.created_at asc
      )
      from public.residence_images ri
      where ri.residence_id = r.id
        and ri.is_published = true
    ), '[]'::jsonb)
  )
    into v_result
  from public.residences r
  left join public.residence_welcome_settings ws
    on ws.residence_id = r.id
  left join lateral (
    select gs.*
    from public.guest_stays gs
    where gs.residence_id = r.id
      and gs.is_active = true
      and (now() at time zone 'Africa/Nairobi')::date
          between gs.arrival_date and gs.departure_date
    order by gs.created_at desc
    limit 1
  ) gs on true
  where r.id = p_residence_id
    and coalesce(r.is_active, true) = true
  limit 1;

  return coalesce(v_result, jsonb_build_object('authorized', false));
end;
$$;

revoke all on function public.get_tv_welcome_secure(uuid,text) from public;
grant execute on function public.get_tv_welcome_secure(uuid,text) to anon, authenticated;
