import PainelGinasios from '@/components/ginasios/PainelGinasios'
import { getConfig } from '@/lib/config'
import { exigirInicial } from '@/lib/jogo'

export const metadata = { title: 'Ginásios | PokéArena' }

export default async function PaginaGinasios() {
  const { supabase, user } = await exigirInicial()

  const [{ data: ginasios, error }, { data: insignias }, { data: times }, { data: runs }, cfg] =
    await Promise.all([
      supabase
        .from('gyms')
        .select('id, name, type, badge_name, synergy_required, trainers')
        .eq('kind', 'gym')
        .order('id', { ascending: true }),
      supabase.from('user_badges').select('gym_id').eq('user_id', user.id),
      supabase
        .from('teams')
        .select('id, name, created_at, synergy_points, team_members(position, owned_pokemon(level))')
        .eq('user_id', user.id)
        .order('created_at', { ascending: true }),
      supabase
        .from('runs')
        .select('id')
        .eq('user_id', user.id)
        .in('status', ['active', 'capture'])
        .limit(1),
      getConfig(),
    ])

  if (error) {
    return <p className="rounded-md bg-red-50 px-4 py-3 text-red-700">Erro: {error.message}</p>
  }

  const conquistadas = new Set((insignias ?? []).map((b) => b.gym_id))

  const ordenados = ginasios ?? []
  const lista = ordenados.map((g, i) => {
    const anterior = i > 0 ? ordenados[i - 1] : null
    return {
      id: g.id,
      nome: g.name,
      tipo: g.type,
      insignia: g.badge_name || g.name,
      sinergia: g.synergy_required,
      conquistada: conquistadas.has(g.id),
      anterior: anterior
        ? { nome: anterior.badge_name || anterior.name, conquistada: conquistadas.has(anterior.id) }
        : null,
      treinadores: (g.trainers ?? []).map((t) => ({
        nome: t.name,
        lider: t.role === 'leader',
        pokemon: t.pokemon ?? [],
      })),
    }
  })

  const listaTimes = (times ?? []).map((t) => {
    const membros = t.team_members ?? []
    return {
      id: t.id,
      nome: t.name,
      quantidade: membros.length,
      maiorNivel: Math.max(0, ...membros.map((m) => m.owned_pokemon?.level ?? 0)),
      sinergia: t.synergy_points,
    }
  })

  return (
    <section>
      <h1 className="mb-1 text-3xl font-extrabold text-red-600">Ginásios</h1>
      <p className="mb-4 text-sm text-slate-600">
        Vença os treinadores em ordem; o líder vem por último e dá a insígnia. Cada ginásio exige
        uma sinergia mínima do time escolhido.
      </p>
      <PainelGinasios
        ginasios={lista}
        times={listaTimes}
        sinergiaMax={cfg.synergy_max}
        sinergiaPorRun={cfg.synergy_per_run}
        nivelOffset={cfg.gym_level_offset}
        runAtiva={Boolean(runs?.length)}
      />
    </section>
  )
}