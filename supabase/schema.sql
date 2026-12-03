-- T.E.M.U invitation schema and customization migration
create extension if not exists pgcrypto;

create table if not exists public.invitations (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  deceased_name text not null,
  host_name text not null default '',
  event_type text not null,
  event_date date not null,
  event_time time,
  venue_name text not null,
  address text not null default '',
  template_id text not null default 'classic',
  status text not null default 'published',
  created_at timestamptz not null default now()
);

alter table public.invitations add column if not exists maps_url text not null default '';
alter table public.invitations add column if not exists layout_id text not null default 'classic';
alter table public.invitations add column if not exists primary_color text not null default '#173E33';
alter table public.invitations add column if not exists accent_color text not null default '#B89A62';
alter table public.invitations add column if not exists opening_text text not null default '';
alter table public.invitations add column if not exists invitation_text text not null default '';
alter table public.invitations add column if not exists quote_text text not null default '';
alter table public.invitations add column if not exists closing_text text not null default '';
alter table public.invitations add column if not exists cover_image_url text not null default '';
alter table public.invitations add column if not exists gallery_urls jsonb not null default '[]'::jsonb;

create index if not exists invitations_slug_idx on public.invitations (slug);
create index if not exists invitations_status_created_at_idx on public.invitations (status, created_at desc);
alter table public.invitations enable row level security;

drop policy if exists "Anyone can read published invitations" on public.invitations;
create policy "Anyone can read published invitations"
on public.invitations for select to anon, authenticated
using (status = 'published');

-- Public image bucket; uploads are performed server-side with the service-role key.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('invitation-media', 'invitation-media', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = true, file_size_limit = 5242880, allowed_mime_types = array['image/jpeg','image/png','image/webp'];

alter table public.invitations add column if not exists edit_token text;

-- Cover photo is optional; invitations without uploaded photos must still publish.
alter table public.invitations alter column cover_image_url drop not null;

-- Optional editable eyebrow label shown above the event title.
alter table public.invitations add column if not exists moment_label text default 'Momen spesial';

-- Account ownership for invitation dashboard.
alter table public.invitations add column if not exists owner_id uuid references auth.users(id) on delete set null;
create index if not exists invitations_owner_created_idx on public.invitations (owner_id, created_at desc);
