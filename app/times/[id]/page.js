import Link from 'next/link'
import { notFound } from 'next/navigation'
import EditorTime from '@/components/EditorTime'
import { exigirInicial } from '@/lib/jogo'
import { listarPokemon, nomeBonito } from '@/lib/pokemon'
import { getConfig } from '@/lib/config'

export const metadata = { title: 'Editar time | PokéArena' }

export default async function PaginaTime({ params }) {
  const { id } = await params
  const { supabase, user } = await exigirInicial()

  const { data: time } = await supabase
    .from('teams')
    .select('id, name, synergy_points')
    .eq('id', id)
    .eq('user_id', user.id)
    .maybeSingle()
  if (!time) notFound()

  const [{ data: membros }, { data: donos }, lista, cfg] = await Promise.all([
    supabase
      .from('team_members')
      .select('owned_pokemon_id, position')
      .eq('team_id', time.id)
      .order('position', { ascending: true }),
    supabase
      .from('owned_pokemon')
      .select('id, pokemon_id, nickname, level')
      .eq('user_id', user.id)
      .order('level', { ascending: false }),
    listarPokemon(),
    getConfig(),
  ])

  const nomes = Object.fromEntries(lista.map((p) => [p.id, p.nome]))
  const pokemon = (donos ?? []).map((p) => ({
    id: String(p.id),
    pokemonId: p.pokemon_id,
    nome: p.nickname || nomeBonito(nomes[p.pokemon_id] ?? '?'),
    nivel: p.level,
  }))

  return (
    <div>
      <Link href="/times" className="mb-4 inline-block text-sm font-bold text-red-600 hover:underline">
        ← Times
      </Link>
      <h1 className="mb-4 text-3xl font-extrabold text-red-600">Editar time</h1>
      <EditorTime
        timeId={time.id}
        nomeInicial={time.name}
        pokemon={pokemon}
        membrosIniciais={(membros ?? []).map((m) => String(m.owned_pokemon_id))}
        sinergiaInicial={time.synergy_points}
        perdaPorTroca={cfg.synergy_loss_per_swap ?? 2}
      />
    </div>
  )
}