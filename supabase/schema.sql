-- Saved showings and the weather cache.
-- Run this in the Supabase SQL editor.
-- The app uses the service role key on the server only.
-- Row level security is on, and there are no policies for the public anon key,
-- so the browser cannot read or write these tables.

create table if not exists weather_cache (
  city_slug text primary key check (
    city_slug in ('brampton', 'mississauga', 'toronto', 'vaughan', 'oakville', 'milton')
  ),
  payload jsonb not null,
  fetched_at timestamptz not null default now()
);

create table if not exists showings (
  id uuid primary key default gen_random_uuid(),
  property_address text not null check (char_length(btrim(property_address)) between 3 and 200),
  city_slug text not null check (
    city_slug in ('brampton', 'mississauga', 'toronto', 'vaughan', 'oakville', 'milton')
  ),
  showing_date date not null,
  time_slot text not null check (time_slot in ('10-12', '12-14', '14-16', '16-18')),
  agent_name text not null check (char_length(btrim(agent_name)) between 2 and 80),
  booked_score integer not null check (booked_score between 0 and 100),
  booked_summary text not null check (char_length(booked_summary) between 1 and 300),
  created_at timestamptz not null default now()
);

create index if not exists showings_upcoming_idx on showings (showing_date, time_slot);

alter table weather_cache enable row level security;
alter table showings enable row level security;

grant usage on schema public to service_role;
grant all privileges on table public.weather_cache, public.showings to service_role;
