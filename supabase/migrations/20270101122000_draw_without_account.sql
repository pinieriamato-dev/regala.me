-- Amigo invisible without an account: a guest joins with a name and what they'd like, and keeps a private link
-- where the result shows up. Only its hash is stored. Whoever organizes still needs an account. Safe to re-run.

alter table public.secret_santa_members alter column user_id drop not null;
alter table public.secret_santa_members add column if not exists token_hash text;
alter table public.secret_santa_members add column if not exists wish text;
create unique index if not exists secret_santa_members_token on public.secret_santa_members (token_hash);
alter table public.secret_santa_members drop constraint if exists secret_santa_members_wish_size;
alter table public.secret_santa_members add constraint secret_santa_members_wish_size check (char_length(wish) <= 500);

create or replace function public.sa_join_guest(p_invite_code text, p_display_name text, p_wish text, p_token text)
returns boolean
language plpgsql security definer set search_path = public
as $$
declare
  g public.secret_santa_groups;
  v_name text := btrim(p_display_name);
begin
  if char_length(p_token) < 32 then raise exception 'invalid_token'; end if;
  if char_length(v_name) < 2 or char_length(v_name) > 60 then raise exception 'invalid_name'; end if;

  select * into g from secret_santa_groups where invite_code = p_invite_code for update;
  if not found then raise exception 'group_not_found'; end if;
  if g.drawn_at is not null then raise exception 'already_drawn'; end if;
  if (select count(*) from secret_santa_members where group_id = g.id) >= 60 then raise exception 'group_full'; end if;
  -- The same person on another phone would play twice.
  if exists (select 1 from secret_santa_members where group_id = g.id and lower(display_name) = lower(v_name)) then
    raise exception 'name_taken';
  end if;

  insert into secret_santa_members (group_id, display_name, wish, token_hash)
  values (g.id, v_name, nullif(btrim(p_wish), ''), claim_token_hash(p_token));
  return true;
end
$$;

-- What a guest sees with their link: their own data and, after the draw, who they give to.
create or replace function public.sa_guest_view(p_token text)
returns jsonb
language sql stable security definer set search_path = public
as $$
  select jsonb_build_object(
    'group_name', g.name, 'invite_code', g.invite_code, 'drawn', g.drawn_at is not null,
    'name', me.display_name, 'wish', me.wish,
    'members', (select jsonb_agg(m.display_name order by m.created_at) from secret_santa_members m where m.group_id = g.id),
    'assignment', (
      select jsonb_build_object('display_name', a.display_name, 'username', p.username, 'slug', w.slug, 'wish', a.wish)
        from secret_santa_members a
        left join profiles p on p.id = a.user_id
        left join wishlists w on w.id = a.wishlist_id
       where a.id = me.assigned_to))
    from secret_santa_members me join secret_santa_groups g on g.id = me.group_id
   where me.token_hash = claim_token_hash(p_token)
$$;

create or replace function public.sa_guest_wish(p_token text, p_wish text)
returns boolean
language plpgsql security definer set search_path = public
as $$
declare n int;
begin
  update secret_santa_members set wish = nullif(btrim(p_wish), '') where token_hash = claim_token_hash(p_token);
  get diagnostics n = row_count;
  return n > 0;
end
$$;

-- Without an account nobody can leave by themselves, so the organizer can take someone out before the draw.
create or replace function public.sa_remove_member(p_member_id uuid)
returns boolean
language plpgsql security definer set search_path = public
as $$
declare n int;
begin
  delete from secret_santa_members m using secret_santa_groups g
   where m.id = p_member_id and g.id = m.group_id and g.owner_id = auth.uid() and g.drawn_at is null;
  get diagnostics n = row_count;
  return n > 0;
end
$$;

-- Same as before, now also for people without an account.
create or replace function public.sa_preview_invite(p_invite_code text)
returns jsonb
language plpgsql security definer set search_path = public
as $$
declare
  uid uuid := auth.uid();
  g public.secret_santa_groups;
begin
  select * into g from secret_santa_groups where invite_code = p_invite_code;
  if not found then raise exception 'group_not_found'; end if;
  return jsonb_build_object(
    'id', g.id, 'name', g.name, 'drawn', g.drawn_at is not null,
    'member_count', (select count(*) from secret_santa_members m where m.group_id = g.id),
    'is_member', exists (select 1 from secret_santa_members m where m.group_id = g.id and m.user_id = uid)
  );
end
$$;

-- Same as before, plus what guests wrote and, for the organizer, the ids to take someone out.
create or replace function public.sa_get_group(p_group_id uuid)
returns jsonb
language plpgsql security definer set search_path = public
as $$
declare
  uid uuid := auth.uid();
  g public.secret_santa_groups;
  me public.secret_santa_members;
  v_is_owner boolean;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  select * into g from secret_santa_groups where id = p_group_id;
  if not found then raise exception 'group_not_found'; end if;
  v_is_owner := g.owner_id = uid;
  select * into me from secret_santa_members m where m.group_id = g.id and m.user_id = uid;
  if not v_is_owner and not found then raise exception 'not_member'; end if;

  return jsonb_build_object(
    'id', g.id, 'name', g.name, 'invite_code', g.invite_code, 'drawn', g.drawn_at is not null,
    'is_owner', v_is_owner, 'is_member', me.id is not null,
    'members', coalesce((
      select jsonb_agg(jsonb_build_object('id', case when v_is_owner then m.id end, 'display_name', m.display_name,
                                          'has_list', m.wishlist_id is not null or m.wish is not null) order by m.created_at)
        from secret_santa_members m where m.group_id = g.id), '[]'::jsonb),
    'assignment', case when me.assigned_to is null then null else (
      select jsonb_build_object('display_name', a.display_name, 'username', p.username, 'slug', w.slug, 'wish', a.wish)
        from secret_santa_members a
        left join profiles p on p.id = a.user_id
        left join wishlists w on w.id = a.wishlist_id
       where a.id = me.assigned_to) end
  );
end
$$;

revoke all on function public.sa_join_guest(text, text, text, text) from public;
revoke all on function public.sa_guest_view(text) from public;
revoke all on function public.sa_guest_wish(text, text) from public;
revoke all on function public.sa_remove_member(uuid) from public, anon;
grant execute on function public.sa_join_guest(text, text, text, text) to anon, authenticated;
grant execute on function public.sa_guest_view(text) to anon, authenticated;
grant execute on function public.sa_guest_wish(text, text) to anon, authenticated;
grant execute on function public.sa_remove_member(uuid) to authenticated;
grant execute on function public.sa_preview_invite(text) to anon, authenticated;
