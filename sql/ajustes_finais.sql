insert into game_config (key, value, label, group_name)
select 'xp_level_gap_exponent', 2.5,
       'Expoente da diferença de nível no XP (0 = todos ganham igual)', group_name
from game_config where key = 'xp_per_enemy_level'
on conflict (key) do nothing;

update game_config
set label = 'XP base por nível de cada Pokémon inimigo derrotado'
where key = 'xp_per_enemy_level';