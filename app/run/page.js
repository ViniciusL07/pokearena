import IniciarRun from '@/components/run/IniciarRun'
import TelaBatalha from '@/components/run/TelaBatalha'
import { getConfig, getItens } from '@/lib/config'
import { exigirInicial } from '@/lib/jogo'
import { resumoRun } from '@/lib/runs'
import Link from 'next/link'

export const metadata = { title: 'Run | PokéArena' }

export default async function PaginaRun() {
  const { supabase, user } = await exigirInicial()

  const { data: run } = await supabase
    .from('runs')
    .select('*')
    .eq('user_id', user.id)
    .in('status', ['active', 'capture'])
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (run) {
    return <TelaBatalha runId={run.id} estadoInicial={run.state} runInicial={resumoRun(run)} />
  }

  const [{ data: times }, itens, { data: inventario }, cfg] = await Promise.all([
    supabase
      .from('teams')
      .select('id, name, created_at, synergy_points, team_members(position, owned_pokemon(pokemon_id, level))')
      .eq('user_id', user.id)
      .order('created_at', { ascending: true }),
    getItens(),
    supabase.from('inventory').select('item_key, quantity').eq('user_id', user.id),
    getConfig(),
  ])

  const quantidades = Object.fromEntries((inventario ?? []).map((i) => [i.item_key, i.quantity]))
  const doces = itens
    .filter((i) => i.kind === 'candy' && (quantidades[i.key] ?? 0) > 0)
    .map((i) => ({
      key: i.key,
      nome: i.name,
      valor: Number(i.value),
      quantidade: quantidades[i.key],
    }))

  const listaTimes = (times ?? []).map((t) => ({
    id: t.id,
    nome: t.name,
    sinergia: t.synergy_points,
    membros: [...(t.team_members ?? [])]
      .sort((a, b) => a.position - b.position)
      .map((m) => ({
        position: m.position,
        pokemonId: m.owned_pokemon?.pokemon_id ?? 0,
        nivel: m.owned_pokemon?.level ?? 0,
      })),
  }))

  return (
    <section>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold text-red-600">Nova run</h1>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/times"
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-100"
          >
            Alterar time
          </Link>
          <Link
            href="/meus-pokemon"
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-100"
          >
            Ver meus Pokémon
          </Link>
        </div>
      </div>
      <IniciarRun
        times={listaTimes}
        doces={doces}
        totalNpcs={Math.round(cfg.npcs_per_run)}
        sinergiaMax={cfg.synergy_max}
      />
    </section>
  )
}