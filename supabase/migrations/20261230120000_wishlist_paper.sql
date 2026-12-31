-- Wrapping paper of each list: covers its header and the gifts already taken. Null means "pick one for the occasion".
-- The app works before this is applied: it uses the paper of the occasion and can't save another one. Safe to re-run.

alter table public.wishlists add column if not exists paper text;

alter table public.wishlists drop constraint if exists wishlists_paper_check;
alter table public.wishlists add constraint wishlists_paper_check
  check (paper is null or paper in ('flores', 'confites', 'rayas', 'escamas', 'lunares', 'hojas', 'estrellas', 'cuadros'));
