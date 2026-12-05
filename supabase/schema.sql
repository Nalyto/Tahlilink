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

-- T.E.M.U guest management and RSVP
create table if not exists public.invitation_guests (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations(id) on delete cascade,
  guest_name text not null,
  phone text not null default '',
  group_name text not null default 'Umum',
  guest_token text not null unique default encode(gen_random_bytes(16), 'hex'),
  delivery_status text not null default 'not_sent' check (delivery_status in ('not_sent','sent')),
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists invitation_guests_invitation_idx on public.invitation_guests(invitation_id, created_at desc);
create table if not exists public.guest_rsvps (
  id uuid primary key default gen_random_uuid(),
  guest_id uuid not null unique references public.invitation_guests(id) on delete cascade,
  response text not null check (response in ('attending','not_attending')),
  guest_count integer not null default 1 check (guest_count between 0 and 20),
  message text not null default '',
  source text not null default 'guest' check (source in ('guest','owner')),
  arrived_at timestamptz,
  updated_at timestamptz not null default now()
);
create index if not exists guest_rsvps_response_idx on public.guest_rsvps(response);
alter table public.invitation_guests enable row level security;
alter table public.guest_rsvps enable row level security;
-- All reads/writes are performed by server routes after owner/token validation.

-- Optional editable wording shown above each invited guest name.
alter table public.invitations add column if not exists guest_label text not null default 'Undangan khusus untuk';


-- T.E.M.U. Customization Studio: theme, reorderable sections, and owner-uploaded music.
alter table public.invitations add column if not exists theme_id text not null default 'minimalist';
alter table public.invitations add column if not exists design_config jsonb not null default '{"order":["cover","opening","guest","title","details","quote","gallery","music","rsvp","footer"],"visible":{"cover":true,"opening":true,"guest":true,"title":true,"details":true,"quote":true,"gallery":true,"music":true,"rsvp":true,"footer":true}}'::jsonb;
alter table public.invitations add column if not exists music_url text not null default '';
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('invitation-audio', 'invitation-audio', true, 10485760, array['audio/mpeg','audio/mp4','audio/aac','audio/ogg','audio/wav','audio/x-wav'])
on conflict (id) do update set public = true, file_size_limit = 10485760, allowed_mime_types = array['audio/mpeg','audio/mp4','audio/aac','audio/ogg','audio/wav','audio/x-wav'];
