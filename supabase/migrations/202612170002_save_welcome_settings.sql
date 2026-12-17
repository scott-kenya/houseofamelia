-- Owner-authorized write path for private residence welcome settings.
-- The admin portal already verifies residence_members.role = 'owner'. This RPC
-- repeats that check server-side so the write does not depend on table UPDATE
-- policies or PostgREST upsert conflict handling.

create or replace function public.save_residence_welcome_settings(
  p_residence_id uuid,
  p_wifi_network text default '',
  p_wifi_password text default '',
  p_guest_assistance_phone text default '',
  p_house_guide_url text default '',
  p_welcome_message text default '',
  p_background_image_url text default '',
  p_music_url text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public, extensions
as $$
declare
  v_user_id uuid := auth.uid();
  v_row public.residence_welcome_settings%rowtype;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  if not exists (
    select 1
    from public.residence_members rm
    where rm.residence_id = p_residence_id
      and rm.user_id = v_user_id
      and rm.role = 'owner'
  ) then
    raise exception 'Owner access required for this residence';
  end if;

  insert into public.residence_welcome_settings (
    residence_id,
    wifi_network,
    wifi_password,
    guest_assistance_phone,
    house_guide_url,
    welcome_message,
    background_image_url,
    music_url,
    updated_at
  )
  values (
    p_residence_id,
    coalesce(p_wifi_network, ''),
    coalesce(p_wifi_password, ''),
    coalesce(p_guest_assistance_phone, ''),
    coalesce(p_house_guide_url, ''),
    coalesce(p_welcome_message, ''),
    coalesce(p_background_image_url, ''),
    coalesce(p_music_url, ''),
    now()
  )
  on conflict (residence_id) do update set
    wifi_network = excluded.wifi_network,
    wifi_password = excluded.wifi_password,
    guest_assistance_phone = excluded.guest_assistance_phone,
    house_guide_url = excluded.house_guide_url,
    welcome_message = excluded.welcome_message,
    background_image_url = excluded.background_image_url,
    music_url = excluded.music_url,
    updated_at = now()
  returning * into v_row;

  return to_jsonb(v_row);
end;
$$;

revoke all on function public.save_residence_welcome_settings(uuid,text,text,text,text,text,text,text) from public;
grant execute on function public.save_residence_welcome_settings(uuid,text,text,text,text,text,text,text) to authenticated;
