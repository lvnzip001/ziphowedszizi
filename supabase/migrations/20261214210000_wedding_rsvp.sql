-- Wedding site RSVPs (Zipho & Zizi). Isolated from other apps in the same project.

create table public.wedding_rsvps (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text not null,
  attending boolean not null,
  starter text,
  mains text,
  dietary text not null default '',
  message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint wedding_rsvps_full_name_check check (char_length(trim(full_name)) between 1 and 200),
  constraint wedding_rsvps_email_check check (char_length(trim(email)) between 3 and 320),
  constraint wedding_rsvps_dietary_check check (char_length(dietary) <= 2000),
  constraint wedding_rsvps_message_check check (message is null or char_length(message) <= 4000)
);

create unique index wedding_rsvps_email_key on public.wedding_rsvps (lower(trim(email)));

alter table public.wedding_rsvps enable row level security;

create or replace function public.save_wedding_rsvp(
  p_full_name text,
  p_email text,
  p_attending boolean,
  p_starter text,
  p_mains text,
  p_dietary text,
  p_message text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  new_id uuid;
begin
  insert into public.wedding_rsvps (
    full_name, email, attending, starter, mains, dietary, message, updated_at
  )
  values (
    trim(p_full_name),
    lower(trim(p_email)),
    p_attending,
    case when p_attending then nullif(trim(p_starter), '') end,
    case when p_attending then nullif(trim(p_mains), '') end,
    coalesce(trim(p_dietary), ''),
    nullif(trim(coalesce(p_message, '')), ''),
    now()
  )
  on conflict (lower(trim(email)))
  do update set
    full_name = excluded.full_name,
    attending = excluded.attending,
    starter = excluded.starter,
    mains = excluded.mains,
    dietary = excluded.dietary,
    message = excluded.message,
    updated_at = now()
  returning id into new_id;

  return new_id;
end;
$$;

revoke all on function public.save_wedding_rsvp(text, text, boolean, text, text, text, text) from public, anon, authenticated;
grant execute on function public.save_wedding_rsvp(text, text, boolean, text, text, text, text) to service_role;

revoke all on table public.wedding_rsvps from anon, authenticated;