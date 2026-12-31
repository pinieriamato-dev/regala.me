-- Today's price of a linked product, kept apart from items.price (what the owner typed, never overwritten).
-- Written by the server (service role) after someone opens the list. Safe to re-run.
-- The app also works before this is applied: it just keeps showing items.price.

alter table public.items
  add column if not exists live_price numeric,                 -- last price read from the store
  add column if not exists live_price_at timestamptz,          -- when that price was read
  add column if not exists live_price_checked_at timestamptz;  -- last attempt, successful or not

-- A new link is a new product: its old store price no longer applies.
create or replace function public.reset_item_live_price()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.url is distinct from old.url then
    new.live_price := null;
    new.live_price_at := null;
    new.live_price_checked_at := null;
  end if;
  return new;
end;
$$;

drop trigger if exists reset_item_live_price on public.items;
create trigger reset_item_live_price
  before update on public.items
  for each row execute function public.reset_item_live_price();
