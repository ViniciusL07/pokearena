import { notFound, redirect } from 'next/navigation'
import PainelCaptura from '@/components/captura/PainelCaptura'
import { taxasDe } from '@/lib/captura'
import { getConfig, getItens } from '@/lib/config'
import { exigirInicial } from '@/lib/jogo'
import { listarPokemon, nomeBonito } from '@/lib/pokemon'

export const metadata = { title: 'Captura | PokéArena' }

export default async function PaginaCaptura({ params }) {
  const { runId } = await params
  const { supabase, user } = await exigirInicial()

  const { data: run } = await supabase
    .from('runs')
    .select('id, kind, status, result, xp_earned, money_earned, defeated')
    .eq('id', runId)
    .eq('user_id', user.id)
    .maybeSingle()
  if (!run) notFound()
  if (run.status !== 'capture' || run.kind !== 'normal') redirect('/run')

  const lista = run.defeated ?? []
  const ids = [...new Set(lista.map((d) => d.pokemonId))]

  const [{ data: catalogo }, { data: dex }, { data: inventario }, itens, cfg, nomesLista] =
    await Promise.all([
      ids.length > 0
        ? supabase.from('pokemon_catalog').select('pokemon_id, catch_difficulty').in('pokemon_id', ids)
        : { data: [] },
      supabase.from('pokedex_entries').select('pokemon_id').eq('user_id', user.id),
      supabase.from('inventory').select('item_key, quantity').eq('user_id', user.id),
      getItens(),
      getConfig(),
      listarPokemon(),
    ])

  const nomes = Object.fromEntries(nomesLista.map((p) => [p.id, p.nome]))
  const dificuldades = Object.fromEntries(
    (catalogo ?? []).map((c) => [c.pokemon_id, c.catch_difficulty])
  )
  const obtidos = new Set((dex ?? []).map((d) => d.pokemon_id))
  const quantidades = Object.fromEntries((inventario ?? []).map((i) => [i.item_key, i.quantity]))

  const derrotados = lista.map((d, indice) => ({
    indice,
    pokemonId: d.pokemonId,
    nome: nomeBonito(nomes[d.pokemonId] ?? '?'),
    nivel: d.nivel,
    capturado: Boolean(d.capturado),
    dificuldade: dificuldades[d.pokemonId] ?? 'easy',
    novo: !obtidos.has(d.pokemonId),
  }))

  const bolas = itens
    .filter((i) => i.kind === 'ball')
    .map((i) => ({ key: i.key, nome: i.name, valor: Number(i.value) }))

  return (
    <section>
      <h1 className="mb-1 text-3xl font-extrabold text-red-600">Captura</h1>
      <PainelCaptura
        runId={run.id}
        resumo={{ resultado: run.result, xp: run.xp_earned, dinheiro: run.money_earned }}
        derrotados={derrotados}
        bolas={bolas}
        quantidadesIniciais={quantidades}
        taxas={taxasDe(cfg)}
      />
    </section>
  )
}