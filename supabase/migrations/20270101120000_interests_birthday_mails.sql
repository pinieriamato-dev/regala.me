-- What each person likes (to suggest gifts) and the mails about friends' birthdays. Safe to re-run.
-- The app works before this is applied: interests aren't saved and no mail goes out.

alter table public.profiles add column if not exists interests text[] not null default '{}';
alter table public.profiles drop constraint if exists profiles_interests_size;
alter table public.profiles add constraint profiles_interests_size check (cardinality(interests) <= 20);

-- Private, so it lives with the phone. No row means yes.
alter table public.profile_contacts add column if not exists birthday_mails boolean not null default true;

-- One mail per person, friend and birthday. Only the server reads or writes it.
create table if not exists public.birthday_mails_sent (
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  friend_id    uuid not null references public.profiles(id) on delete cascade,
  birthday     date not null,
  sent_at      timestamptz not null default now(),
  primary key (recipient_id, friend_id, birthday)
);
alter table public.birthday_mails_sent enable row level security;
revoke all on public.birthday_mails_sent from anon, authenticated;
grant all on public.birthday_mails_sent to service_role;
grant select, insert, update on public.profile_contacts to service_role;

-- Friends who turn a year older in the next 10 days and have something on their list, still to be told.
create or replace function public.birthday_mails_due()
returns table (recipient_id uuid, friend_id uuid, friend_name text, friend_username text, birthday date)
language sql stable security definer set search_path = public
as $$
  with today as (select (now() at time zone 'America/Argentina/Buenos_Aires')::date as d),
  this_year as (
    select p.*, (p.birthday + make_interval(years => (extract(year from t.d) - extract(year from p.birthday))::int))::date as bday, t.d
      from profiles p, today t where p.birthday is not null
  ),
  soon as (
    select n.*, case when n.bday >= n.d then n.bday
                     else (n.birthday + make_interval(years => (extract(year from n.d) - extract(year from n.birthday))::int + 1))::date end as next_bday
      from this_year n
  ),
  pairs as (
    select requester_id as recipient, addressee_id as friend from friendships where status = 'accepted'
    union
    select addressee_id, requester_id from friendships where status = 'accepted'
  )
  select x.recipient, s.id, coalesce(s.display_name, s.username), s.username, s.next_bday
    from pairs x
    join soon s on s.id = x.friend and s.next_bday - s.d <= 10
   where exists (select 1 from items i join wishlists w on w.id = i.wishlist_id
                  where w.owner_id = s.id and w.privacy_level in ('public', 'friends'))
     and not exists (select 1 from profile_contacts c where c.id = x.recipient and not c.birthday_mails)
     and not exists (select 1 from birthday_mails_sent m
                      where m.recipient_id = x.recipient and m.friend_id = s.id and m.birthday = s.next_bday)
   order by x.recipient, s.next_bday
$$;
revoke all on function public.birthday_mails_due() from public, anon, authenticated;
grant execute on function public.birthday_mails_due() to service_role;
