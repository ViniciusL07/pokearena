-- Ranking: apenas contadores públicos por jogador (não expõe runs.state).
create or replace view public.ranking_jogadores as
select
  p.id as user_id,
  p.username,
  (select count(*) from public.runs r
     where r.user_id = p.id and r.kind = 'normal' and r.result = 'win')::int as vitorias,
  (select count(*) from public.runs r
     where r.user_id = p.id and r.kind = 'elite4' and r.result = 'win')::int as vitorias_elite,
  (select count(*) from public.user_badges b where b.user_id = p.id)::int as insignias,
  (select count(*) from public.pokedex_entries d where d.user_id = p.id)::int as especies
from public.profiles p;

revoke all on public.ranking_jogadores from anon;
grant select on public.ranking_jogadores to authenticated;