-- Profile gallery table and storage bucket for user profile images

-- Create public storage bucket for profile gallery
insert into storage.buckets (id, name, public)
values ('profile-gallery', 'profile-gallery', true)
on conflict (id) do nothing;

-- Storage policies for profile-gallery
create policy if not exists "Public read for profile-gallery"
  on storage.objects for select
  using (bucket_id = 'profile-gallery');

create policy if not exists "Users can upload to profile-gallery"
  on storage.objects for insert
  with check (
    bucket_id = 'profile-gallery'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy if not exists "Users can update their profile-gallery objects"
  on storage.objects for update
  using (
    bucket_id = 'profile-gallery'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy if not exists "Users can delete their profile-gallery objects"
  on storage.objects for delete
  using (
    bucket_id = 'profile-gallery'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

-- Create profile_gallery table
create table if not exists public.profile_gallery (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  image_url text not null,
  caption text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profile_gallery enable row level security;

create index if not exists idx_profile_gallery_user on public.profile_gallery(user_id);

create policy if not exists "Gallery is viewable by everyone"
  on public.profile_gallery for select
  using (true);

create policy if not exists "Users can insert their gallery items"
  on public.profile_gallery for insert
  with check (auth.uid() = user_id);

create policy if not exists "Users can update their gallery items"
  on public.profile_gallery for update
  using (auth.uid() = user_id);

create policy if not exists "Users can delete their gallery items"
  on public.profile_gallery for delete
  using (auth.uid() = user_id);

create trigger if not exists update_profile_gallery_updated_at
  before update on public.profile_gallery
  for each row execute function public.update_updated_at_column();

-- Follow tables for hosts and venues
create table if not exists public.user_follow_hosts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  host_id uuid not null,
  created_at timestamptz not null default now(),
  unique (user_id, host_id)
);

alter table public.user_follow_hosts enable row level security;

create policy if not exists "Users can manage their host follows"
  on public.user_follow_hosts for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy if not exists "Anyone can view host follows"
  on public.user_follow_hosts for select
  using (true);

create index if not exists idx_user_follow_hosts_user on public.user_follow_hosts(user_id);
create index if not exists idx_user_follow_hosts_host on public.user_follow_hosts(host_id);

create table if not exists public.user_follow_venues (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  venue_id uuid not null,
  created_at timestamptz not null default now(),
  unique (user_id, venue_id)
);

alter table public.user_follow_venues enable row level security;

create policy if not exists "Users can manage their venue follows"
  on public.user_follow_venues for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy if not exists "Anyone can view venue follows"
  on public.user_follow_venues for select
  using (true);

create index if not exists idx_user_follow_venues_user on public.user_follow_venues(user_id);
create index if not exists idx_user_follow_venues_venue on public.user_follow_venues(venue_id);