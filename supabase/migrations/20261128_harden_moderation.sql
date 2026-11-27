begin;

alter table public.artisan_profiles
  add column if not exists image_path text;

alter table public.artisan_products
  add column if not exists image_path text;

create or replace function public.reset_artisan_profile_review()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if auth.uid() = old.user_id and not public.is_portal_admin() then
    new.status := 'pending';
    new.rejection_reason := null;
  end if;

  if new.image_path is not null and split_part(new.image_path, '/', 1) <> new.user_id::text then
    raise exception 'Profile image must be stored in the artisan account folder';
  end if;

  return new;
end;
$$;

drop trigger if exists reset_artisan_profile_review on public.artisan_profiles;
create trigger reset_artisan_profile_review
  before update on public.artisan_profiles
  for each row execute function public.reset_artisan_profile_review();

create or replace function public.reset_artisan_product_review()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if auth.uid() = old.user_id and not public.is_portal_admin() then
    new.status := 'pending';
    new.rejection_reason := null;
  end if;

  if new.image_path is not null and split_part(new.image_path, '/', 1) <> new.user_id::text then
    raise exception 'Product image must be stored in the artisan account folder';
  end if;

  return new;
end;
$$;

drop trigger if exists reset_artisan_product_review on public.artisan_products;
create trigger reset_artisan_product_review
  before update on public.artisan_products
  for each row execute function public.reset_artisan_product_review();

drop policy if exists "public approved artisan profiles" on public.artisan_profiles;

revoke all on table public.artisan_profiles from public, anon;
grant select, insert, update, delete on table public.artisan_profiles to authenticated;

create or replace view public.approved_artisan_profiles
  with (security_barrier = true)
as
select id, name, district, craft, description, image_path
from public.artisan_profiles
where status = 'approved';

grant select on public.approved_artisan_profiles to anon, authenticated;

alter table public.heritage_places enable row level security;

drop policy if exists "public read approved heritage places" on public.heritage_places;
create policy "public read approved heritage places" on public.heritage_places
  for select to anon, authenticated
  using (is_approved is true);

drop policy if exists "admins manage heritage places" on public.heritage_places;
create policy "admins manage heritage places" on public.heritage_places
  for all to authenticated
  using (public.is_portal_admin())
  with check (public.is_portal_admin());

drop policy if exists "artisans insert own profile" on public.artisan_profiles;
create policy "artisans insert own profile" on public.artisan_profiles
  for insert to authenticated
  with check (
    auth.uid() = user_id
    and status = 'pending'
    and (image_path is null or split_part(image_path, '/', 1) = user_id::text)
  );

drop policy if exists "artisans update own profile" on public.artisan_profiles;
create policy "artisans update own profile" on public.artisan_profiles
  for update to authenticated
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and (image_path is null or split_part(image_path, '/', 1) = user_id::text)
  );

drop policy if exists "artisans insert own products" on public.artisan_products;
create policy "artisans insert own products" on public.artisan_products
  for insert to authenticated
  with check (
    auth.uid() = user_id
    and status = 'pending'
    and (image_path is null or split_part(image_path, '/', 1) = user_id::text)
    and exists (
      select 1
      from public.artisan_profiles profile
      where profile.id = artisan_id
        and profile.user_id = auth.uid()
        and profile.status = 'approved'
    )
  );

drop policy if exists "artisans update own products" on public.artisan_products;
create policy "artisans update own products" on public.artisan_products
  for update to authenticated
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and (image_path is null or split_part(image_path, '/', 1) = user_id::text)
    and exists (
      select 1
      from public.artisan_profiles profile
      where profile.id = artisan_id
        and profile.user_id = auth.uid()
        and profile.status = 'approved'
    )
  );

do $$
begin
  if not exists (select 1 from storage.buckets where id = 'artisan-work') then
    raise exception 'The artisan-work bucket is missing; apply the base moderation migration first';
  end if;
end;
$$;

update storage.buckets
set public = false,
    file_size_limit = 5242880,
    allowed_mime_types = array['image/jpeg','image/png','image/webp']
where id = 'artisan-work';

drop policy if exists "artisans upload own work" on storage.objects;
create policy "artisans upload own work" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'artisan-work'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "artisans read own work" on storage.objects;
create policy "artisans read own work" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'artisan-work'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "public read approved artisan work" on storage.objects;
create policy "public read approved artisan work" on storage.objects
  for select to anon, authenticated
  using (
    bucket_id = 'artisan-work'
    and (
      exists (
        select 1
        from public.approved_artisan_profiles profile
        where profile.image_path = name
      )
      or exists (
        select 1
        from public.artisan_products product
        where product.image_path = name
          and product.status = 'approved'
      )
    )
  );

drop policy if exists "artisans delete own work" on storage.objects;
create policy "artisans delete own work" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'artisan-work'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "admins manage artisan-work" on storage.objects;
create policy "admins manage artisan-work" on storage.objects
  for all to authenticated
  using (bucket_id = 'artisan-work' and public.is_portal_admin())
  with check (bucket_id = 'artisan-work' and public.is_portal_admin());

commit;
