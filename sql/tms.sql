create table if not exists public.tm_catalog (
  tm_number smallint primary key check (tm_number between 1 and 99),
  move_key  text not null,
  price     integer not null default 2000 check (price >= 0)
);

alter table public.tm_catalog enable row level security;

create policy tm_catalog_select on public.tm_catalog
  for select to authenticated using (true);

create policy tm_catalog_admin on public.tm_catalog
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create table if not exists public.user_tms (
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  tm_number   smallint not null references public.tm_catalog(tm_number) on delete cascade,
  obtained_at timestamptz not null default now(),
  primary key (user_id, tm_number)
);

alter table public.user_tms enable row level security;

create policy user_tms_own on public.user_tms
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Preços iniciais (o admin ajusta depois em /admin/tms).
insert into public.tm_catalog (tm_number, move_key, price) values
  (2,  'dragon-claw',  2500),
  (3,  'water-pulse',  1500),
  (9,  'bullet-seed',  2500),
  (13, 'ice-beam',     3500),
  (14, 'blizzard',     4500),
  (19, 'giga-drain',   2500),
  (23, 'iron-tail',    4500),
  (24, 'thunderbolt',  3500),
  (25, 'thunder',      4500),
  (26, 'earthquake',   4500),
  (29, 'psychic',      3500),
  (30, 'shadow-ball',  2500),
  (31, 'brick-break',  2500),
  (34, 'shock-wave',   1500),
  (35, 'flamethrower', 3500),
  (36, 'sludge-bomb',  3500),
  (38, 'fire-blast',   4500),
  (39, 'rock-tomb',    1500),
  (40, 'aerial-ace',   1500),
  (42, 'facade',       2500),
  (43, 'secret-power', 2500),
  (46, 'thief',        1500),
  (47, 'steel-wing',   2500),
  (50, 'overheat',     5000)
on conflict (tm_number) do nothing;