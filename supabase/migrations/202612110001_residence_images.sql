-- House of Amelia: residence image gallery metadata
-- Apply in Supabase SQL Editor for the HouseOfAmeliaWelcome project.
-- This does not alter the existing residence records or Storage bucket.

create table if not exists public.residence_images (
  id uuid primary key default gen_random_uuid(),
  residence_id uuid not null references public.residences(id) on delete cascade,
  storage_path text not null unique,
  alt_text text not null default '',
  sort_order integer not null default 0,
  is_published boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint residence_images_storage_path_not_blank
    check (length(trim(storage_path)) > 0)
);

create index if not exists residence_images_residence_sort_idx
  on public.residence_images (residence_id, sort_order, created_at);

alter table public.residence_images enable row level security;

-- Public visitors can read only gallery entries explicitly marked published.
drop policy if exists "Public can view published residence images" on public.residence_images;
create policy "Public can view published residence images"
  on public.residence_images
  for select
  to anon, authenticated
  using (is_published = true);

-- Owners can view every gallery entry for residences assigned to them.
drop policy if exists "Owners can view assigned residence images" on public.residence_images;
create policy "Owners can view assigned residence images"
  on public.residence_images
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.residence_members rm
      where rm.residence_id = residence_images.residence_id
        and rm.user_id = auth.uid()
        and rm.role = 'owner'
    )
  );

drop policy if exists "Owners can add assigned residence images" on public.residence_images;
create policy "Owners can add assigned residence images"
  on public.residence_images
  for insert
  to authenticated
  with check (
    created_by = auth.uid()
    and exists (
      select 1
      from public.residence_members rm
      where rm.residence_id = residence_images.residence_id
        and rm.user_id = auth.uid()
        and rm.role = 'owner'
    )
    -- Keep storage objects inside the matching residence folder.
    and split_part(storage_path, '/', 1) = residence_id::text
  );

drop policy if exists "Owners can update assigned residence images" on public.residence_images;
create policy "Owners can update assigned residence images"
  on public.residence_images
  for update
  to authenticated
  using (
    exists (
      select 1
      from public.residence_members rm
      where rm.residence_id = residence_images.residence_id
        and rm.user_id = auth.uid()
        and rm.role = 'owner'
    )
  )
  with check (
    exists (
      select 1
      from public.residence_members rm
      where rm.residence_id = residence_images.residence_id
        and rm.user_id = auth.uid()
        and rm.role = 'owner'
    )
    and split_part(storage_path, '/', 1) = residence_id::text
  );

drop policy if exists "Owners can delete assigned residence images" on public.residence_images;
create policy "Owners can delete assigned residence images"
  on public.residence_images
  for delete
  to authenticated
  using (
    exists (
      select 1
      from public.residence_members rm
      where rm.residence_id = residence_images.residence_id
        and rm.user_id = auth.uid()
        and rm.role = 'owner'
    )
  );

-- Keep updated_at current when an image record is edited.
create or replace function public.set_residence_images_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists residence_images_set_updated_at on public.residence_images;
create trigger residence_images_set_updated_at
  before update on public.residence_images
  for each row execute function public.set_residence_images_updated_at();

-- Note: the existing residence-images Storage bucket is public. That means a
-- person with a direct object URL can access an uploaded file even if its
-- gallery row is unpublished. The is_published flag controls website display,
-- not direct-file confidentiality. Do not upload confidential images here.
