-- TODO O SQL QUE O P2 MANDOU
-- =============================== PARTE 1 ============================================
alter table public.teams
  add column synergy_points integer not null default 0 check (synergy_points >= 0);

-- =============================== PARTE 2 ============================================
-- 1) Aceitar o novo tier em pokemon_catalog.rarity
do $$
declare c text;
begin
  for c in
    select conname from pg_constraint
    where conrelid = 'public.pokemon_catalog'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%rarity%'
  loop
    execute format('alter table public.pokemon_catalog drop constraint %I', c);
  end loop;
end $$;

alter table public.pokemon_catalog
  add constraint pokemon_catalog_rarity_check
  check (rarity in ('very_common','common','rare','super_rare','legendary'));

-- 2) Configurações novas (só insere se a chave ainda não existir)
insert into public.game_config (key, value, label, group_name)
select v.key, v.value, v.label, v.grp
from (values
  ('common_unlock_captured',      0, 'Comum: espécies na Pokédex para aparecer', 'Raridade dos NPCs'),
  ('common_unlock_level',         0, 'Comum: nível mínimo do seu Pokémon mais forte', 'Raridade dos NPCs'),
  ('rare_unlock_level',          15, 'Raro: nível mínimo do seu Pokémon mais forte', 'Raridade dos NPCs'),
  ('super_rare_unlock_level',    30, 'Super raro: nível mínimo do seu Pokémon mais forte', 'Raridade dos NPCs'),
  ('tier_weight_very_common',    50, 'Peso (chance relativa) do tier Muito comum', 'Raridade dos NPCs'),
  ('tier_weight_common',         35, 'Peso (chance relativa) do tier Comum', 'Raridade dos NPCs'),
  ('tier_weight_rare',           12, 'Peso (chance relativa) do tier Raro', 'Raridade dos NPCs'),
  ('tier_weight_super_rare',      3, 'Peso (chance relativa) do tier Super raro', 'Raridade dos NPCs')
) as v(key, value, label, grp)
where not exists (select 1 from public.game_config g where g.key = v.key);

-- 3) As duas chaves antigas passam para o mesmo grupo
update public.game_config
set group_name = 'Raridade dos NPCs',
    label = 'Raro: espécies na Pokédex para aparecer'
where key = 'rare_unlock_captured';

update public.game_config
set group_name = 'Raridade dos NPCs',
    label = 'Super raro: espécies na Pokédex para aparecer'
where key = 'super_rare_unlock_captured';