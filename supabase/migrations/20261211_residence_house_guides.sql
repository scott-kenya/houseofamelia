-- Residence-specific digital House Guide.
create table if not exists public.residence_house_guides (
  residence_id uuid primary key references public.residences(id) on delete cascade,
  arrival_instructions text not null default 'Please coordinate your arrival time with your host before travelling to the residence.',
  check_in_time text not null default 'As confirmed by your host',
  check_out_time text not null default 'As confirmed by your host',
  appliances text not null default 'Your host can assist with operating the television, kitchen appliances, hot water and other facilities.',
  house_rules text not null default 'Please respect neighbours and keep noise to a considerate level. Smoking and parties are not permitted unless your host has expressly agreed.',
  housekeeping text not null default 'For housekeeping, linen changes or additional supplies, please contact guest assistance.',
  local_recommendations text not null default 'Ask your host for recommendations on nearby restaurants, shopping, transport and places of interest.',
  emergency_info text not null default 'For urgent assistance at the residence, contact the guest assistance number shown in this guide. For emergencies, contact the relevant local emergency services.',
  published boolean not null default false,
  updated_at timestamptz not null default now()
);

alter table public.residence_house_guides enable row level security;

drop policy if exists "Owners manage residence house guides" on public.residence_house_guides;
create policy "Owners manage residence house guides"
on public.residence_house_guides for all to authenticated
using (exists (
  select 1 from public.residence_members rm
  where rm.residence_id = residence_house_guides.residence_id
    and rm.user_id = auth.uid() and rm.role = 'owner'
))
with check (exists (
  select 1 from public.residence_members rm
  where rm.residence_id = residence_house_guides.residence_id
    and rm.user_id = auth.uid() and rm.role = 'owner'
));

create or replace function public.get_public_house_guide(p_slug text)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'residence_name', r.name,
    'residence_location', coalesce(r.location, ''),
    'description', coalesce(r.description, ''),
    'arrival_instructions', g.arrival_instructions,
    'check_in_time', g.check_in_time,
    'check_out_time', g.check_out_time,
    'wifi_network', coalesce(w.wifi_network, ''),
    'wifi_password', coalesce(w.wifi_password, ''),
    'guest_assistance_phone', coalesce(w.guest_assistance_phone, ''),
    'appliances', g.appliances,
    'house_rules', g.house_rules,
    'housekeeping', g.housekeeping,
    'local_recommendations', g.local_recommendations,
    'emergency_info', g.emergency_info
  )
  from public.residences r
  join public.residence_house_guides g on g.residence_id = r.id
  left join public.residence_welcome_settings w on w.residence_id = r.id
  where r.slug = p_slug and r.is_active = true and g.published = true
  limit 1;
$$;

revoke all on function public.get_public_house_guide(text) from public;
grant execute on function public.get_public_house_guide(text) to anon, authenticated;
