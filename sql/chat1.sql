-- TODO O SQL QUE O CHAT 1 MANDOU
-- =============================== PARTE 1 =================================================
-- TABELAS
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null,
  created_at timestamptz not null default now()
);

create table public.teams (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  created_at timestamptz not null default now()
);

create table public.team_members (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  pokemon_id int not null check (pokemon_id between 1 and 151),
  nickname text check (char_length(nickname) <= 20),
  position smallint not null check (position between 1 and 6),
  unique (team_id, position)
);

create table public.battles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  team_id uuid references public.teams(id) on delete set null,
  result text not null check (result in ('win', 'loss')),
  turns int not null default 0,
  created_at timestamptz not null default now()
);

-- PERFIL AUTOMÁTICO AO CADASTRAR
create function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, username)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1))
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- RLS
alter table public.profiles enable row level security;
alter table public.teams enable row level security;
alter table public.team_members enable row level security;
alter table public.battles enable row level security;

create policy "profiles_select" on public.profiles
  for select to authenticated using (true);
create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "teams_all_own" on public.teams
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "members_all_own" on public.team_members
  for all to authenticated
  using (exists (select 1 from public.teams t
                 where t.id = team_members.team_id and t.user_id = (select auth.uid())))
  with check (exists (select 1 from public.teams t
                      where t.id = team_members.team_id and t.user_id = (select auth.uid())));

create policy "battles_select_all" on public.battles
  for select to authenticated using (true);
create policy "battles_insert_own" on public.battles
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "battles_delete_own" on public.battles
  for delete to authenticated using (user_id = (select auth.uid()));


-- =============================== PARTE 2 ============================================================



-- ========== 1. REMOVE O QUE MUDA DE FORMATO ==========
drop table if exists public.team_members;

-- ========== 2. PERFIL: admin, dinheiro, sinergia ==========
alter table public.profiles
  add column is_admin boolean not null default false,
  add column money int not null default 0 check (money >= 0),
  add column synergy_points int not null default 0 check (synergy_points >= 0);

-- usuário comum NÃO pode alterar is_admin
revoke update on public.profiles from authenticated;
grant update (username, money, synergy_points) on public.profiles to authenticated;

create or replace function public.is_admin()
returns boolean
language sql stable
security definer set search_path = ''
as $$
  select coalesce((select p.is_admin from public.profiles p where p.id = (select auth.uid())), false);
$$;

-- ========== 3. CONFIGURAÇÕES EDITÁVEIS ==========
create table public.game_config (
  key text primary key,
  value numeric not null,
  label text not null,
  group_name text not null default 'geral'
);

insert into public.game_config (key, value, label, group_name) values
  ('npcs_per_run', 5, 'NPCs por run (o último é o chefe)', 'run'),
  ('npc_level_offset', 0, 'Nível dos NPCs em relação ao seu maior nível', 'run'),
  ('npc_team_size_offset', 0, 'Pokémon do NPC = tamanho do seu time + este valor', 'run'),
  ('boss_level_bonus', 5, 'Níveis extras do chefe final', 'run'),
  ('boss_xp_multiplier', 2, 'Multiplicador de XP do chefe', 'run'),
  ('boss_money_multiplier', 2, 'Multiplicador de dinheiro do chefe', 'run'),
  ('xp_per_enemy_level', 12, 'XP ganho = nível do inimigo x este valor', 'xp'),
  ('xp_curve_base', 4, 'XP p/ próximo nível = base x nível^expoente (base)', 'xp'),
  ('xp_curve_exponent', 1.6, 'XP p/ próximo nível (expoente)', 'xp'),
  ('max_level', 100, 'Nível máximo', 'xp'),
  ('starter_level', 5, 'Nível inicial do Pokémon inicial', 'xp'),
  ('evolution_fallback_level', 36, 'Nível de evolução p/ pedra/troca', 'xp'),
  ('money_per_npc_level', 20, 'Dinheiro por NPC = nível do NPC x este valor', 'dinheiro'),
  ('catch_rate_easy', 70, 'Chance base de captura: fácil (%)', 'captura'),
  ('catch_rate_medium', 45, 'Chance base de captura: médio (%)', 'captura'),
  ('catch_rate_hard', 20, 'Chance base de captura: difícil (%)', 'captura'),
  ('catch_rate_legendary', 5, 'Chance base de captura: lendário (%)', 'captura'),
  ('rare_unlock_captured', 10, 'Espécies obtidas p/ NPCs usarem raros', 'raridade'),
  ('super_rare_unlock_captured', 40, 'Espécies obtidas p/ NPCs usarem super raros', 'raridade'),
  ('synergy_per_run', 1, 'Pontos de sinergia por run com time de 6', 'sinergia'),
  ('synergy_max', 10, 'Sinergia máxima', 'sinergia'),
  ('gym_level_offset', 3, 'Nível dos ginásios em relação ao seu maior nível', 'ginasio'),
  ('elite4_level_offset', 0, 'Nível da Elite 4 em relação ao seu maior nível', 'elite4'),
  ('elite4_legendary_bonus', 15, 'Níveis extras da Elite 4 se você levar um lendário', 'elite4'),
  ('legendary_event_chance', 25, 'Chance (%) do chefe final trazer lendário', 'elite4');

-- ========== 4. ITENS (bolas e doces) ==========
create table public.items (
  key text primary key,
  name text not null,
  kind text not null check (kind in ('ball', 'candy')),
  price int not null check (price >= 0),
  value numeric not null,   -- bola: multiplicador de captura | doce: % extra de XP
  sort_order int not null default 0
);

insert into public.items (key, name, kind, price, value, sort_order) values
  ('ball_normal', 'Poké Bola', 'ball', 100, 1, 1),
  ('ball_great', 'Great Ball', 'ball', 250, 1.5, 2),
  ('ball_ultra', 'Ultra Ball', 'ball', 500, 2, 3),
  ('ball_master', 'Master Ball', 'ball', 5000, 100, 4),
  ('candy_normal', 'Doce Normal', 'candy', 200, 10, 5),
  ('candy_medium', 'Doce Médio', 'candy', 450, 20, 6),
  ('candy_large', 'Doce Grande', 'candy', 900, 35, 7);

-- ========== 5. CATÁLOGO (raridade e dificuldade de captura) ==========
create table public.pokemon_catalog (
  pokemon_id int primary key check (pokemon_id between 1 and 151),
  rarity text not null default 'common'
    check (rarity in ('common', 'rare', 'super_rare', 'legendary')),
  catch_difficulty text not null default 'easy'
    check (catch_difficulty in ('easy', 'medium', 'hard', 'legendary'))
);

insert into public.pokemon_catalog (pokemon_id)
select g from generate_series(1, 151) g;

update public.pokemon_catalog
set rarity = 'legendary', catch_difficulty = 'legendary'
where pokemon_id in (144, 145, 146, 150, 151);

-- ========== 6. GINÁSIOS E ELITE 4 (times escolhidos por você) ==========
create table public.gyms (
  id smallint primary key,
  kind text not null default 'gym' check (kind in ('gym', 'elite4')),
  name text not null,
  type text,
  badge_name text,
  synergy_required int not null default 0,
  trainers jsonb not null default '[]'
);

insert into public.gyms (id, kind, name, type, badge_name, synergy_required, trainers) values
 (1,'gym','Ginásio de Pewter','rock','Insígnia Pedra',1,
  '[{"name":"Jovem Explorador","pokemon":[74]},{"name":"Montanhista","pokemon":[74,27]},{"name":"Campista","pokemon":[95]},{"name":"Brock","role":"leader","pokemon":[74,138,95]}]'),
 (2,'gym','Ginásio de Cerulean','water','Insígnia Cascata',2,
  '[{"name":"Nadador","pokemon":[7]},{"name":"Pescador","pokemon":[118,60]},{"name":"Surfista","pokemon":[116]},{"name":"Misty","role":"leader","pokemon":[120,54,121]}]'),
 (3,'gym','Ginásio de Vermilion','electric','Insígnia Trovão',3,
  '[{"name":"Engenheiro","pokemon":[81]},{"name":"Marinheiro","pokemon":[100,25]},{"name":"Eletricista","pokemon":[82]},{"name":"Lt. Surge","role":"leader","pokemon":[26,101,125]}]'),
 (4,'gym','Ginásio de Celadon','grass','Insígnia Arco-Íris',4,
  '[{"name":"Jardineira","pokemon":[43]},{"name":"Colegial","pokemon":[69,46]},{"name":"Perfumista","pokemon":[44]},{"name":"Erika","role":"leader","pokemon":[71,114,45]}]'),
 (5,'gym','Ginásio de Fuchsia','poison','Insígnia Alma',5,
  '[{"name":"Ninja","pokemon":[23]},{"name":"Acrobata","pokemon":[88,109]},{"name":"Discípulo","pokemon":[48,41]},{"name":"Koga","role":"leader","pokemon":[109,49,110,89]}]'),
 (6,'gym','Ginásio de Saffron','psychic','Insígnia Pântano',6,
  '[{"name":"Médium","pokemon":[63]},{"name":"Vidente","pokemon":[96,79]},{"name":"Telepata","pokemon":[64]},{"name":"Sabrina","role":"leader","pokemon":[64,122,49,65]}]'),
 (7,'gym','Ginásio de Cinnabar','fire','Insígnia Vulcão',7,
  '[{"name":"Cientista","pokemon":[58]},{"name":"Queimador","pokemon":[37,77]},{"name":"Vulcanologista","pokemon":[5]},{"name":"Blaine","role":"leader","pokemon":[58,77,78,59]}]'),
 (8,'gym','Ginásio de Viridian','ground','Insígnia Terra',8,
  '[{"name":"Escavador","pokemon":[50]},{"name":"Mineiro","pokemon":[27,104]},{"name":"Capanga","pokemon":[111]},{"name":"Giovanni","role":"leader","pokemon":[111,51,31,112]}]'),
 (9,'elite4','Desafio da Elite 4','mixed','Campeão',0,
  '[{"name":"Lorelei","pokemon":[87,91,80,124,131]},{"name":"Bruno","pokemon":[95,107,106,95,68]},{"name":"Agatha","pokemon":[94,42,93,24,94]},{"name":"Lance","pokemon":[130,148,148,142,149]},{"name":"Blue","role":"leader","pokemon":[18,65,112,130,59,103]}]');

-- ========== 7. DADOS DO JOGADOR ==========
create table public.owned_pokemon (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  pokemon_id int not null check (pokemon_id between 1 and 151),
  nickname text check (char_length(nickname) <= 20),
  level int not null default 5 check (level between 1 and 100),
  xp int not null default 0 check (xp >= 0),
  ability text,
  moves text[] not null default '{}' check (cardinality(moves) <= 4),
  created_at timestamptz not null default now()
);
create index on public.owned_pokemon (user_id);

create table public.pokedex_entries (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  pokemon_id int not null check (pokemon_id between 1 and 151),
  obtained_at timestamptz not null default now(),
  primary key (user_id, pokemon_id)
);

create table public.inventory (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  item_key text not null references public.items(key) on delete cascade,
  quantity int not null default 0 check (quantity >= 0),
  primary key (user_id, item_key)
);

create table public.user_badges (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  gym_id smallint not null references public.gyms(id) on delete cascade,
  obtained_at timestamptz not null default now(),
  primary key (user_id, gym_id)
);

create table public.team_members (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  owned_pokemon_id uuid not null references public.owned_pokemon(id) on delete cascade,
  position smallint not null check (position between 1 and 6),
  unique (team_id, position),
  unique (team_id, owned_pokemon_id)
);

create table public.runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  team_id uuid references public.teams(id) on delete set null,
  kind text not null default 'normal' check (kind in ('normal', 'gym', 'elite4')),
  gym_id smallint references public.gyms(id),
  status text not null default 'active' check (status in ('active', 'capture', 'finished')),
  result text check (result in ('win', 'loss')),
  npc_index int not null default 1,
  total_npcs int not null,
  base_level int not null,
  candy_key text references public.items(key),
  legendary_event boolean not null default false,
  xp_earned int not null default 0,
  money_earned int not null default 0,
  defeated jsonb not null default '[]',
  state jsonb not null default '{}',
  created_at timestamptz not null default now(),
  finished_at timestamptz
);

alter table public.battles
  add column run_id uuid references public.runs(id) on delete set null,
  add column npc_index int;

-- ========== 8. RLS ==========
alter table public.game_config enable row level security;
alter table public.items enable row level security;
alter table public.pokemon_catalog enable row level security;
alter table public.gyms enable row level security;
alter table public.owned_pokemon enable row level security;
alter table public.pokedex_entries enable row level security;
alter table public.inventory enable row level security;
alter table public.user_badges enable row level security;
alter table public.team_members enable row level security;
alter table public.runs enable row level security;

-- tabelas de configuração: todos logados leem, só admin escreve
create policy "config_select" on public.game_config for select to authenticated using (true);
create policy "config_admin" on public.game_config for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "items_select" on public.items for select to authenticated using (true);
create policy "items_admin" on public.items for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "catalog_select" on public.pokemon_catalog for select to authenticated using (true);
create policy "catalog_admin" on public.pokemon_catalog for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "gyms_select" on public.gyms for select to authenticated using (true);
create policy "gyms_admin" on public.gyms for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- dados do jogador: só o dono
create policy "owned_own" on public.owned_pokemon for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "inventory_own" on public.inventory for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "runs_own" on public.runs for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- coleção e insígnias: todos leem (ranking), só o dono escreve/apaga
create policy "pokedex_select" on public.pokedex_entries for select to authenticated using (true);
create policy "pokedex_insert_own" on public.pokedex_entries for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "pokedex_delete_own" on public.pokedex_entries for delete to authenticated
  using (user_id = (select auth.uid()));

create policy "badges_select" on public.user_badges for select to authenticated using (true);
create policy "badges_insert_own" on public.user_badges for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "badges_delete_own" on public.user_badges for delete to authenticated
  using (user_id = (select auth.uid()));

-- membros do time: o time e o Pokémon precisam ser do usuário
create policy "members_all_own" on public.team_members for all to authenticated
  using (exists (select 1 from public.teams t
                 where t.id = team_members.team_id and t.user_id = (select auth.uid())))
  with check (
    exists (select 1 from public.teams t
            where t.id = team_members.team_id and t.user_id = (select auth.uid()))
    and exists (select 1 from public.owned_pokemon o
                where o.id = team_members.owned_pokemon_id and o.user_id = (select auth.uid()))
  );