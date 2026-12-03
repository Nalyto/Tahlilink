-- Tahlilink MVP schema
-- Run this file in Supabase SQL Editor.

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
  template_id text not null default 'classic'
    check (template_id in ('classic', 'ivory', 'traditional')),
  status text not null default 'published'
    check (status in ('draft', 'published')),
  created_at timestamptz not null default now()
);

create index if not exists invitations_slug_idx on public.invitations (slug);
create index if not exists invitations_status_created_at_idx on public.invitations (status, created_at desc);

alter table public.invitations enable row level security;

-- Public visitors can read published invitations only.
create policy "Anyone can read published invitations"
on public.invitations
for select
to anon, authenticated
using (status = 'published');

-- Inserts are performed by the server with the service-role key.
-- Never expose SUPABASE_SERVICE_ROLE_KEY in client-side code.
