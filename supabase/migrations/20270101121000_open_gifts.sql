-- Once the day has passed, the owner of a list can open what they were given and see who gave it. Safe to re-run.
-- Before that day nothing changes: the owner gets no information about claims.
-- "The day" is the date of the list, or the birthday for "Mi lista". Changing it to a past one doesn't open
-- anything for a week, so nobody can peek by moving the date.
-- The app works before this is applied (there is nothing to open until then).

alter table public.items add column if not exists opened_at timestamptz;

-- People who chose a gift before this were told the owner would never know, so their names stay out.
alter table public.claims add column if not exists owner_may_know boolean not null default false;

create or replace function public.claim_owner_may_know()
returns trigger language plpgsql as $$
begin
  new.owner_may_know := true;
  return new;
end
$$;
drop trigger if exists claim_owner_may_know on public.claims;
create trigger claim_owner_may_know before insert on public.claims
  for each row execute function public.claim_owner_may_know();

-- When each date was last changed. Set by triggers only: whatever the API sends is ignored.
alter table public.wishlists add column if not exists date_set_on date;
alter table public.profiles add column if not exists birthday_set_on date;

create or replace function public.stamp_occasion_date()
returns trigger language plpgsql as $$
begin
  if tg_op = 'UPDATE' and new.occasion_date is not distinct from old.occasion_date then
    new.date_set_on := old.date_set_on;
  else
    new.date_set_on := (now() at time zone 'America/Argentina/Buenos_Aires')::date;
  end if;
  return new;
end
$$;
drop trigger if exists stamp_occasion_date on public.wishlists;
create trigger stamp_occasion_date before insert or update on public.wishlists
  for each row execute function public.stamp_occasion_date();

create or replace function public.stamp_birthday()
returns trigger language plpgsql as $$
begin
  if tg_op = 'UPDATE' and new.birthday is not distinct from old.birthday then
    new.birthday_set_on := old.birthday_set_on;
  else
    new.birthday_set_on := (now() at time zone 'America/Argentina/Buenos_Aires')::date;
  end if;
  return new;
end
$$;
drop trigger if exists stamp_birthday on public.profiles;
create trigger stamp_birthday before insert or update on public.profiles
  for each row execute function public.stamp_birthday();

-- The gifts of one of the caller's lists that can be opened, and who gave them. Nothing before the day.
-- In "Mi lista", which lasts all year, only what was chosen up to the last birthday.
create or replace function public.gifts_to_open(p_list uuid)
returns table (item_id uuid, names text[])
language plpgsql stable security definer set search_path = public
as $$
declare
  today date := (now() at time zone 'America/Argentina/Buenos_Aires')::date;
  w public.wishlists;
  p public.profiles;
  day date;
  set_on date;
  chosen_until date;
begin
  select * into w from wishlists where id = p_list and owner_id = auth.uid();
  if not found then return; end if;

  if w.is_default then
    select * into p from profiles where id = w.owner_id;
    if p.birthday is null then return; end if;
    day := (p.birthday + make_interval(years => (extract(year from today) - extract(year from p.birthday))::int))::date;
    if day >= today then
      day := (p.birthday + make_interval(years => (extract(year from today) - extract(year from p.birthday))::int - 1))::date;
    end if;
    set_on := p.birthday_set_on;
    chosen_until := day;
  else
    day := w.occasion_date;
    set_on := w.date_set_on;
    chosen_until := today;
  end if;
  if day is null or day >= today or set_on + 7 > today then return; end if;

  return query
    select c.item_id, array_agg(case when c.owner_may_know then c.claimer_name else 'Alguien' end order by c.created_at)
      from claims c join items i on i.id = c.item_id
     where i.wishlist_id = p_list
     group by c.item_id
    having bool_or(not coalesce(c.is_group_gift, false) or c.group_closed)
       and max((c.created_at at time zone 'America/Argentina/Buenos_Aires')::date) <= chosen_until;
end
$$;
revoke all on function public.gifts_to_open(uuid) from public, anon;
grant execute on function public.gifts_to_open(uuid) to authenticated;
revoke all on function public.claim_owner_may_know() from public, anon, authenticated;
revoke all on function public.stamp_occasion_date() from public, anon, authenticated;
revoke all on function public.stamp_birthday() from public, anon, authenticated;
