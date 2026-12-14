alter table public.wedding_rsvps
  add column if not exists cancelled boolean not null default false;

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
    full_name, email, attending, starter, mains, dietary, message, cancelled, updated_at
  )
  values (
    trim(p_full_name),
    lower(trim(p_email)),
    p_attending,
    case when p_attending then nullif(trim(p_starter), '') end,
    case when p_attending then nullif(trim(p_mains), '') end,
    coalesce(trim(p_dietary), ''),
    nullif(trim(coalesce(p_message, '')), ''),
    false,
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
    cancelled = false,
    updated_at = now()
  returning id into new_id;

  return new_id;
end;
$$;

create or replace function public.set_wedding_rsvp_cancelled(p_id uuid, p_cancelled boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.wedding_rsvps
  set cancelled = p_cancelled, updated_at = now()
  where id = p_id;
  if not found then
    raise exception 'RSVP not found';
  end if;
end;
$$;

revoke all on function public.set_wedding_rsvp_cancelled(uuid, boolean) from public, anon, authenticated;
grant execute on function public.set_wedding_rsvp_cancelled(uuid, boolean) to service_role;