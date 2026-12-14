-- Cellphone replaces email; dietary optional when not attending.

create or replace function public.normalize_wedding_phone(p_phone text)
returns text
language sql
immutable
as $$
  select nullif(regexp_replace(trim(coalesce(p_phone, '')), '[^0-9]', '', 'g'), '');
$$;

alter table public.wedding_rsvps
  add column if not exists cellphone text;

delete from public.wedding_rsvps
where lower(trim(email)) like '%@example.com';

update public.wedding_rsvps
set cellphone = coalesce(nullif(trim(cellphone), ''), email)
where cellphone is null or trim(cellphone) = '';

drop index if exists public.wedding_rsvps_email_key;

alter table public.wedding_rsvps
  drop column if exists email;

alter table public.wedding_rsvps
  alter column cellphone set not null;

alter table public.wedding_rsvps
  drop constraint if exists wedding_rsvps_email_check;

alter table public.wedding_rsvps
  add constraint wedding_rsvps_cellphone_check
  check (char_length(trim(cellphone)) between 7 and 320);

-- Non-partial index required for INSERT ... ON CONFLICT on the same expression.
create unique index wedding_rsvps_cellphone_key
  on public.wedding_rsvps (public.normalize_wedding_phone(cellphone));

drop function if exists public.save_wedding_rsvp(text, text, boolean, text, text, text, text);

create or replace function public.save_wedding_rsvp(
  p_full_name text,
  p_cellphone text,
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
  phone_key text := public.normalize_wedding_phone(p_cellphone);
  dietary_value text;
begin
  if phone_key is null or length(phone_key) < 8 then
    raise exception 'Enter a valid cellphone number.';
  end if;

  if p_attending then
    dietary_value := coalesce(trim(p_dietary), '');
    if dietary_value = '' then
      raise exception 'Enter your dietary requirements or type none.';
    end if;
  else
    dietary_value := '';
  end if;

  insert into public.wedding_rsvps (
    full_name, cellphone, attending, starter, mains, dietary, message, cancelled, updated_at
  )
  values (
    trim(p_full_name),
    trim(p_cellphone),
    p_attending,
    case when p_attending then nullif(trim(p_starter), '') end,
    case when p_attending then nullif(trim(p_mains), '') end,
    dietary_value,
    nullif(trim(coalesce(p_message, '')), ''),
    false,
    now()
  )
  on conflict ((public.normalize_wedding_phone(cellphone)))
  do update set
    full_name = excluded.full_name,
    cellphone = excluded.cellphone,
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

revoke all on function public.save_wedding_rsvp(text, text, boolean, text, text, text, text) from public, anon, authenticated;
grant execute on function public.save_wedding_rsvp(text, text, boolean, text, text, text, text) to service_role;