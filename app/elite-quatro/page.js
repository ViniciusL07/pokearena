import PainelElite from '@/components/elite/PainelElite'
import { getConfig } from '@/lib/config'
import { contarInsignias, idsLendarios, nivelElite } from '@/lib/elite'
import { exigirInicial } from '@/lib/jogo'

export const metadata = { title: 'Elite 4 | PokéArena' }

export default async function PaginaEliteQuatro() {
  const { supabase, user } = await exigirInicial()

  const [
    { data: elite },
    { data: times },
    { data: runs },
    { count: vitorias },
    insignias,
    lendarios,
    cfg,
  ] = await Promise.all([
    supabase
      .from('gyms')
      .select('id, name, synergy_required, trainers')
      .eq('kind', 'elite4')
      .order('id', { ascending: true })
      .limit(1)
      .maybeSingle(),
    supabase
      .from('teams')
      .select('id, name, created_at, synergy_points, team_members(position, owned_pokemon(pokemon_id, level))')
      .eq('user_id', user.id)
      .order('created_at', { ascending: true }),
    supabase
      .from('runs')
      .select('id')
      .eq('user_id', user.id)
      .in('status', ['active', 'capture'])
      .limit(1),
    supabase
      .from('runs')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('kind', 'elite4')
      .eq('result', 'win'),
    contarInsignias(supabase, user.id),
    idsLendarios(supabase),
    getConfig(),
  ])

  if (!elite) {
    return (
      <p className="rounded-md bg-red-50 px-4 py-3 text-red-700">
        A Elite 4 não está cadastrada no banco (gyms, kind &quot;elite4&quot;).
      </p>
    )
  }

  const ehLendario = new Set(lendarios)
  const listaTimes = (times ?? []).map((t) => {
    const membros = t.team_members ?? []
    const maior = Math.max(0, ...membros.map((m) => m.owned_pokemon?.level ?? 0))
    const comLendario = membros.some((m) => ehLendario.has(m.owned_pokemon?.pokemon_id))
    return {
      id: t.id,
      nome: t.name,
      quantidade: membros.length,
      maiorNivel: maior,
      sinergia: t.synergy_points,
      temLendario: comLendario,
      nivelAdversarios: nivelElite(maior, cfg, comLendario),
    }
  })

  return (
    <section>
      <h1 className="mb-1 text-3xl font-extrabold text-red-600">Elite 4</h1>
      <p className="mb-4 text-sm text-slate-600">
        Enfrente os quatro da Elite e o Campeão em sequência. É preciso ter todas as insígnias e a
        sinergia exigida no time escolhido.
      </p>
      <PainelElite
        elite={{
          nome: elite.name,
          sinergia: elite.synergy_required,
          treinadores: (elite.trainers ?? []).map((t) => ({
            nome: t.name,
            lider: t.role === 'leader',
            pokemon: t.pokemon ?? [],
          })),
        }}
        insignias={insignias}
        times={listaTimes}
        sinergiaMax={cfg.synergy_max}
        bonusLendario={cfg.elite4_legendary_bonus}
        vitorias={vitorias ?? 0}
        runAtiva={Boolean(runs?.length)}
      />
    </section>
  )
}