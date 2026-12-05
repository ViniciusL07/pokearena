-- 1) Números dos status (editáveis em /admin/config)
insert into public.game_config (key, value, label, group_name) values
  ('status_sleep_min_turns', 1, 'Sono: mínimo de turnos dormindo', 'Status'),
  ('status_sleep_max_turns', 3, 'Sono: máximo de turnos dormindo', 'Status'),
  ('status_freeze_thaw_chance', 20, 'Congelamento: chance (%) de descongelar por turno', 'Status'),
  ('status_paralysis_skip_chance', 25, 'Paralisia: chance (%) de não conseguir atacar', 'Status'),
  ('status_paralysis_speed_multiplier', 0.5, 'Paralisia: multiplicador de Speed', 'Status'),
  ('status_burn_damage_percent', 6.25, 'Queimadura: dano por turno (% do HP máximo)', 'Status'),
  ('status_burn_attack_multiplier', 0.5, 'Queimadura: multiplicador do ataque físico', 'Status'),
  ('status_poison_damage_percent', 12.5, 'Veneno: dano por turno (% do HP máximo)', 'Status'),
  ('status_confusion_min_turns', 2, 'Confusão: mínimo de turnos', 'Status'),
  ('status_confusion_max_turns', 4, 'Confusão: máximo de turnos', 'Status'),
  ('status_confusion_self_hit_chance', 33, 'Confusão: chance (%) de se machucar', 'Status'),
  ('status_confusion_power', 40, 'Confusão: poder do golpe em si mesmo', 'Status')
on conflict (key) do nothing;

-- 2) HMs (101 = HM01 ... 107 = HM07) e Toxic (TM06) no catálogo de TMs.
--    Remove eventuais CHECKs antigos (ex.: tm_number entre 1 e 99).
do $$
declare r record;
begin
  for r in
    select conname, conrelid::regclass as tabela
    from pg_constraint
    where contype = 'c'
      and conrelid in ('public.tm_catalog'::regclass, 'public.user_tms'::regclass)
  loop
    execute format('alter table %s drop constraint %I', r.tabela, r.conname);
  end loop;
end $$;

insert into public.tm_catalog (tm_number, move_key, price) values
  (6, 'toxic', 2000),
  (101, 'cut', 2000),
  (102, 'fly', 2000),
  (103, 'surf', 2000),
  (104, 'strength', 2000),
  (106, 'rock-smash', 2000),
  (107, 'waterfall', 2000)
on conflict do nothing;

-- 3) Move Tutors
create table if not exists public.tutor_catalog (
  move_key text primary key,
  price integer not null default 5000 check (price >= 0),
  min_species integer not null default 0 check (min_species >= 0),
  min_badges integer not null default 0 check (min_badges >= 0),
  sort_order integer not null default 0
);

create table if not exists public.user_tutors (
  user_id uuid not null default auth.uid(),
  move_key text not null references public.tutor_catalog(move_key) on delete cascade,
  obtained_at timestamptz not null default now(),
  primary key (user_id, move_key)
);

alter table public.tutor_catalog enable row level security;
alter table public.user_tutors enable row level security;

drop policy if exists tutor_catalog_select on public.tutor_catalog;
drop policy if exists tutor_catalog_admin on public.tutor_catalog;
drop policy if exists user_tutors_own on public.user_tutors;

create policy tutor_catalog_select on public.tutor_catalog for select using (true);
create policy tutor_catalog_admin on public.tutor_catalog for all
  using (public.is_admin()) with check (public.is_admin());
create policy user_tutors_own on public.user_tutors for all
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

insert into public.tutor_catalog (move_key, price, min_species, min_badges, sort_order) values
  ('mega-punch', 3000, 20, 1, 1),
  ('thunder-wave', 3000, 20, 1, 2),
  ('mega-kick', 4000, 30, 2, 3),
  ('body-slam', 4000, 30, 2, 4),
  ('dream-eater', 5000, 50, 3, 5),
  ('double-edge', 6000, 60, 4, 6),
  ('rock-slide', 6000, 60, 4, 7),
  ('explosion', 8000, 80, 5, 8),
  ('frenzy-plant', 20000, 100, 8, 9),
  ('blast-burn', 20000, 100, 8, 10),
  ('hydro-cannon', 20000, 100, 8, 11)
on conflict (move_key) do nothing;