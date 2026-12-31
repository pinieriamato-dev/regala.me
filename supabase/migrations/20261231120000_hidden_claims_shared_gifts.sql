-- Two things about gifts somebody already chose:
-- 1. The owner of a list can't find out what they're getting, from the app or from the API.
-- 2. A gift can be shared: someone starts, others join, and it closes when
--    they are as many as the first one said, or earlier if any of them says so.
-- The app works before this is applied (gifts can't be shared until then). Safe to re-run.

alter table public.claims add column if not exists group_closed boolean not null default false;
-- How many people share the gift, the same in every row of the group. Null (groups from before this) means no limit.
alter table public.claims add column if not exists group_size integer;

-- 1. Nobody reads claims rows through the API: names only leave through the functions below.
do $$
declare
  p record;
begin
  for p in select policyname from pg_policies where schemaname = 'public' and tablename = 'claims' and cmd in ('SELECT', 'ALL', 'UPDATE', 'DELETE')
  loop
    execute format('drop policy %I on public.claims', p.policyname);
  end loop;
end
$$;

revoke select, update, delete on public.claims from anon, authenticated;

-- Anyone can choose a gift without an account. An ALL policy dropped above may have been the one allowing it.
drop policy if exists "anyone_can_claim" on public.claims;
create policy "anyone_can_claim" on public.claims for insert to anon, authenticated with check (true);
grant insert on public.claims to anon, authenticated;

-- Realtime tells the open gifter pages to refresh, and only sends rows the role can read. It connects signed out,
-- so only anon gets it, and only which gift changed. `items` RLS limits it to lists anyone can open.
grant select (id, item_id) on public.claims to anon;
drop policy if exists "anon_sees_which_gift" on public.claims;
create policy "anon_sees_which_gift" on public.claims for select to anon
  using (exists (select 1 from public.items i where i.id = item_id));

-- It told the owner whether a gift was taken, and undid it.
drop function if exists public.release_claim_as_owner(uuid);

-- Replaced by gift_states. Kept for pages of the previous version that are still open.
create or replace function public.gifter_claimed_items(p_item_ids uuid[])
returns table (item_id uuid, is_group_gift boolean, contribution_amount numeric)
language sql stable security definer set search_path = public
as $$
  select c.item_id, c.is_group_gift, c.contribution_amount
    from claims c
    join items i on i.id = c.item_id
    join wishlists w on w.id = i.wishlist_id
   where c.item_id = any(p_item_ids)
     and w.owner_id is distinct from auth.uid()
$$;

-- What a gifter's page needs: is it taken (never by whom), and who is looking for someone to share it with.
-- Nothing for the owner. Whoever pledged an amount before this didn't know their name would show, so it doesn't.
create or replace function public.gift_states(p_item_ids uuid[])
returns table (item_id uuid, taken boolean, names text[], size integer)
language sql stable security definer set search_path = public
as $$
  select c.item_id,
         bool_or(not c.is_group_gift or c.group_closed),
         case when bool_or(not c.is_group_gift or c.group_closed) then '{}'::text[]
              else array_agg(case when c.contribution_amount is null then c.claimer_name else 'Alguien' end order by c.created_at)
         end,
         max(c.group_size)
    from claims c
    join items i on i.id = c.item_id
    join wishlists w on w.id = i.wishlist_id
   where c.item_id = any(p_item_ids)
     and w.owner_id is distinct from auth.uid()
   group by c.item_id
$$;

-- 2. Rules for every new claim. They live here because the app can't read the rows, and the lock stops two people
-- from taking the same gift in different ways at the same time.
create or replace function public.check_claim()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  v_list uuid;
  v_owner uuid;
  v_count int;
  v_size int;
begin
  select i.wishlist_id into v_list from items i where i.id = new.item_id for update;
  select w.owner_id into v_owner from wishlists w where w.id = v_list;

  new.group_closed := false;
  if v_owner = auth.uid() then
    raise exception 'own_gift';
  end if;
  if (select count(*) from claims c join items i on i.id = c.item_id
       where i.wishlist_id = v_list and c.created_at > now() - interval '1 minute') >= 10 then
    raise exception 'too_many';
  end if;
  if exists (select 1 from claims c where c.item_id = new.item_id and (not c.is_group_gift or c.group_closed)) then
    raise exception 'gift_taken';
  end if;
  if not coalesce(new.is_group_gift, false) and exists (select 1 from claims c where c.item_id = new.item_id) then
    raise exception 'gift_shared';
  end if;
  if coalesce(new.is_group_gift, false) then
    select count(*), max(c.group_size) into v_count, v_size from claims c where c.item_id = new.item_id;
    -- Whoever starts it sets the size; the rest take the group's.
    new.group_size := case when v_count = 0 then least(greatest(coalesce(new.group_size, 2), 2), 20) else v_size end;
    if v_count > 0 and v_count + 1 >= v_size then
      new.group_closed := true;
      update claims set group_closed = true where item_id = new.item_id;
    end if;
  else
    new.group_size := null;
  end if;
  return new;
end
$$;

drop trigger if exists check_claim on public.claims;
create trigger check_claim before insert on public.claims
  for each row execute function public.check_claim();

-- The token each gifter keeps in their browser proves they are in the group. Only its hash is stored.
create or replace function public.claim_token_hash(p_token text)
returns text
language sql immutable set search_path = public
as $$ select encode(sha256(convert_to(p_token, 'UTF8')), 'hex') $$;

-- Who is sharing a gift, also once it's complete. Only for someone in the group.
create or replace function public.gift_group(p_item_id uuid, p_token text)
returns table (name text, me boolean)
language sql stable security definer set search_path = public
as $$
  select c.claimer_name, c.release_token_hash is not distinct from claim_token_hash(p_token)
    from claims c
   where c.item_id = p_item_id and c.is_group_gift
     and exists (select 1 from claims m where m.item_id = p_item_id and m.is_group_gift
                    and m.release_token_hash = claim_token_hash(p_token))
   order by c.created_at
$$;

-- "Ya estamos todos" (the gift gets wrapped) and its undo, which makes room for one more if the group was full.
-- Any member can do it.
create or replace function public.set_gift_group_closed(p_item_id uuid, p_token text, p_closed boolean)
returns boolean
language plpgsql security definer set search_path = public
as $$
begin
  perform 1 from items where id = p_item_id for update;
  if not exists (select 1 from claims where item_id = p_item_id and is_group_gift
                    and release_token_hash = claim_token_hash(p_token)) then
    return false;
  end if;
  update claims
     set group_closed = p_closed,
         group_size = case when p_closed or group_size is null then group_size
                           else greatest(group_size, (select count(*) + 1 from claims n where n.item_id = p_item_id)) end
   where item_id = p_item_id and is_group_gift;
  return true;
end
$$;

-- Same as before, and when someone leaves a group it opens again: they need another person.
create or replace function public.release_claim(p_item_id uuid, p_token text)
returns boolean
language plpgsql security definer set search_path = public
as $$
declare
  n int;
begin
  perform 1 from items where id = p_item_id for update;
  delete from claims where item_id = p_item_id and release_token_hash = claim_token_hash(p_token);
  get diagnostics n = row_count;
  if n > 0 then
    update claims set group_closed = false where item_id = p_item_id and group_closed;
  end if;
  return n > 0;
end
$$;

revoke all on function public.gift_states(uuid[]) from public;
revoke all on function public.gift_group(uuid, text) from public;
revoke all on function public.set_gift_group_closed(uuid, text, boolean) from public;
revoke all on function public.check_claim() from public, anon, authenticated;
grant execute on function public.gift_states(uuid[]) to anon, authenticated;
grant execute on function public.gift_group(uuid, text) to anon, authenticated;
grant execute on function public.set_gift_group_closed(uuid, text, boolean) to anon, authenticated;
