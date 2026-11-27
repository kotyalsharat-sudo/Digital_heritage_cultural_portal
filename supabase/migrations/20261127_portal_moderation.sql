begin;

update public.heritage_places
set district = 'Bagalkot'
where district = 'Bagalkote';

create table if not exists public.artisan_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 2 and 120),
  district text not null,
  craft text not null,
  description text not null check (char_length(trim(description)) between 20 and 3000),
  contact text,
  image_url text,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  rejection_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.artisan_products (
  id uuid primary key default gen_random_uuid(),
  artisan_id uuid not null references public.artisan_profiles(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 2 and 160),
  description text not null check (char_length(trim(description)) between 10 and 3000),
  craft_category text not null,
  price numeric(12,2) check (price is null or price >= 0),
  image_url text,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  rejection_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.cultural_entries (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  name_kn text,
  district text,
  description text,
  description_kn text,
  significance text,
  type text,
  image_url text,
  source_url text,
  status text not null default 'approved' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);

create table if not exists public.craft_entries (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  name_kn text,
  district text,
  description text,
  description_kn text,
  history text,
  techniques text,
  image_url text,
  source_url text,
  status text not null default 'approved' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create unique index if not exists cultural_entries_name_key on public.cultural_entries(name);
create unique index if not exists craft_entries_name_key on public.craft_entries(name);

insert into public.cultural_entries (name,name_kn,district,description,significance,type,image_url,source_url,status)
values
('Mysore Dasara','ಮೈಸೂರು ದಸರಾ','Mysuru','A major ten-day royal and public festival in Mysuru, traditionally associated with Navratri.','Preserves royal, religious and civic traditions of Mysuru.','Festival',null,'https://mysoredasara.gov.in/','approved'),
('Ugadi','ಯುಗಾದಿ','Bengaluru Urban','The Kannada New Year is celebrated with rituals and the traditional bevu-bella mixture.','Marks the beginning of the lunar New Year in Karnataka.','Festival',null,'https://karnatakatourism.org/','approved'),
('Karaga','ಕರಗ','Bengaluru Urban','A major festival of Bengaluru in which the Karaga procession is central.','An important community celebration in the city.','Festival',null,'https://www.karnatakatourism.org/','approved'),
('Yakshagana','ಯಕ್ಷಗಾನ','Udupi','A traditional theatre form combining dance, music, dialogue and elaborate costumes.','A major form of coastal Karnataka performance culture.','Folk performance',null,'https://www.indiaculture.gov.in/','approved'),
('Dollu Kunitha','ದೊಳ್ಳು ಕುಣಿತ','Ramanagara','A traditional drum-dance from Karnataka performed with a strong rhythmic ensemble.','Represents a well-known Karnataka folk tradition.','Folk performance',null,'https://www.indiaculture.gov.in/','approved'),
('Kambala','ಕಂಬಳ','Dakshina Kannada','A traditional buffalo race conducted on slushy tracks in coastal Karnataka.','An important rural sporting tradition of coastal districts.','Traditional practice',null,'https://karnatakatourism.org/','approved')
on conflict (name) do nothing;

insert into public.craft_entries (name,name_kn,district,description,history,techniques,image_url,source_url,status)
values
('Mysore Painting','ಮೈಸೂರು ಚಿತ್ರಕಲೆ','Mysuru','A classical South Indian painting tradition known for fine detail and gold leaf work.','Developed as a royal court tradition in Mysuru.','Natural pigments, fine brushwork and gold foil.',null,'https://indianculture.gov.in/','approved'),
('Channapatna Toys','ಚನ್ನಪಟ್ಟಣ ಬೊಂಬೆಗಳು','Ramanagara','Colourful wooden toys and decorative objects made in Channapatna.','Associated with the artisan cluster of Channapatna.','Lathe turning and traditional lacquer colouring.',null,'https://ipindia.gov.in/','approved'),
('Bidriware','ಬಿದ್ರಿ ಕಲಾ','Kalaburagi','Metal craft from Bidar using a darkened alloy decorated with inlay.','A distinctive Deccan craft associated with Bidar.','Casting, engraving and silver or zinc inlay.',null,'https://indianculture.gov.in/','approved'),
('Kasuti embroidery','ಕಸೂತಿ ಕಸಬು','Dharwad','A traditional Karnataka embroidery style worked with counted-thread patterns.','Closely associated with Karnataka textile traditions.','Geometric and figurative stitching on cloth.',null,'https://handlooms.nic.in/','approved'),
('Ilkal sarees','ಇಳಕಲ್ ಸೀರೆ','Bagalkot','Traditional handloom sarees woven in the Ilkal region.','An established textile tradition of northern Karnataka.','Handloom weaving with distinctive borders and pallus.',null,'https://textiles.karnataka.gov.in/','approved'),
('Sandur Lambani embroidery','ಸಂಡೂರ ಲಂಬಾಣಿ ಕಸೂತಿ','Ballari','Textile embroidery practiced by Lambani communities associated with the Sandur region.','A distinctive community textile tradition.','Mirror work, appliqué and colourful hand embroidery.',null,'https://indianculture.gov.in/','approved')
on conflict (name) do nothing;

alter table public.artisan_profiles enable row level security;
alter table public.artisan_products enable row level security;
alter table public.cultural_entries enable row level security;
alter table public.craft_entries enable row level security;
alter table public.admin_users enable row level security;

create or replace function public.is_portal_admin()
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select
    exists(select 1 from public.admin_users a where a.user_id = auth.uid())
    or coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false)
$$;

drop policy if exists "public approved artisan profiles" on public.artisan_profiles;
create policy "public approved artisan profiles" on public.artisan_profiles
  for select using (status = 'approved');

drop policy if exists "artisans read own profile" on public.artisan_profiles;
create policy "artisans read own profile" on public.artisan_profiles
  for select using (auth.uid() = user_id);

drop policy if exists "artisans insert own profile" on public.artisan_profiles;
create policy "artisans insert own profile" on public.artisan_profiles
  for insert to authenticated
  with check (auth.uid() = user_id and status = 'pending');

drop policy if exists "artisans update own profile" on public.artisan_profiles;
create policy "artisans update own profile" on public.artisan_profiles
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "admins manage artisan profiles" on public.artisan_profiles;
create policy "admins manage artisan profiles" on public.artisan_profiles
  for all to authenticated
  using (public.is_portal_admin())
  with check (public.is_portal_admin());

drop policy if exists "public approved artisan products" on public.artisan_products;
create policy "public approved artisan products" on public.artisan_products
  for select using (status = 'approved');

drop policy if exists "artisans read own products" on public.artisan_products;
create policy "artisans read own products" on public.artisan_products
  for select using (auth.uid() = user_id);

drop policy if exists "artisans insert own products" on public.artisan_products;
create policy "artisans insert own products" on public.artisan_products
  for insert to authenticated
  with check (auth.uid() = user_id and status = 'pending');

drop policy if exists "artisans update own products" on public.artisan_products;
create policy "artisans update own products" on public.artisan_products
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "admins manage artisan products" on public.artisan_products;
create policy "admins manage artisan products" on public.artisan_products
  for all to authenticated
  using (public.is_portal_admin())
  with check (public.is_portal_admin());

drop policy if exists "public read approved culture" on public.cultural_entries;
create policy "public read approved culture" on public.cultural_entries
  for select using (status = 'approved');

drop policy if exists "admins manage culture" on public.cultural_entries;
create policy "admins manage culture" on public.cultural_entries
  for all to authenticated
  using (public.is_portal_admin())
  with check (public.is_portal_admin());

drop policy if exists "public read approved crafts" on public.craft_entries;
create policy "public read approved crafts" on public.craft_entries
  for select using (status = 'approved');

drop policy if exists "admins manage crafts" on public.craft_entries;
create policy "admins manage crafts" on public.craft_entries
  for all to authenticated
  using (public.is_portal_admin())
  with check (public.is_portal_admin());

drop policy if exists "admin users visible to admins" on public.admin_users;
create policy "admin users visible to admins" on public.admin_users
  for select to authenticated
  using (public.is_portal_admin());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('artisan-work', 'artisan-work', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set
  public = true,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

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
