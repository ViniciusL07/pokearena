-- TODO O SQL QUE O P3 MANDOU
-- Sinergia passa a aceitar decimais (0,5 por run etc.)
alter table public.teams
  alter column synergy_points type numeric(6,2) using synergy_points::numeric;

-- Novos números do jogo (editáveis em /admin/config)
insert into public.game_config (key, value, label, group_name)
select 'synergy_loss_per_swap', 2, 'Sinergia perdida por Pokémon trocado ou removido do time',
       coalesce((select group_name from public.game_config where key = 'synergy_per_run'), 'Sinergia')
on conflict (key) do nothing;

insert into public.game_config (key, value, label, group_name)
select 'struggle_power', 10, 'Poder do Struggle (quando ninguém causa dano)',
       coalesce((select group_name from public.game_config where key = 'npc_best_move_chance'), 'Batalha')
on conflict (key) do nothing;