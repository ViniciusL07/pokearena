-- SQL QUE O P1 MANDOU
insert into game_config (key, value, label, group_name)
values ('npc_best_move_chance', 80, 'Chance do NPC escolher o golpe de maior dano (%)', 'run')
on conflict (key) do nothing;