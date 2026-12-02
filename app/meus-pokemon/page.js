import Image from 'next/image'
import Link from 'next/link'
import BarraXp from '@/components/BarraXp'
import { getConfig } from '@/lib/config'
import { exigirInicial } from '@/lib/jogo'
import { xpParaProximoNivel } from '@/lib/jogoRegras'
import { listarPokemon, nomeBonito, urlSprite } from '@/lib/pokemon'

export const metadata = { title: 'Meus Pokémon | PokéArena' }

function CartaoMeuPokemon({ id, pokemonId, nome, nivel, xp, necessario, maximo }) {
  return (
    <Link
      href={`/meus-pokemon/${id}`}
      className="flex flex-col items-center gap-1 rounded-xl border border-slate-200 bg-white p-3 text-center shadow-sm transition hover:-translate-y-1 hover:border-red-400 hover:shadow-md"
    >
      <Image src={urlSprite(pokemonId)} alt={nome} width={96} height={96} />
      <span className="text-sm font-bold text-slate-800">{nome}</span>
      <span className="rounded-full bg-yellow-400 px-2 py-0.5 text-xs font-bold text-red-800">
        Nv. {nivel}
      </span>
      <BarraXp xp={xp} necessario={necessario} maximo={maximo} />
    </Link>
  )
}

export default async function PaginaMeusPokemon() {
  const { supabase, user } = await exigirInicial()

  const [{ data, error }, cfg, lista] = await Promise.all([
    supabase
      .from('owned_pokemon')
      .select('id, pokemon_id, nickname, level, xp')
      .eq('user_id', user.id)
      .order('level', { ascending: false })
      .order('created_at', { ascending: true }),
    getConfig(),
    listarPokemon(),
  ])

  if (error) {
    return (
      <p className="rounded-md bg-red-50 px-4 py-3 text-red-700">
        Não foi possível carregar seus Pokémon: {error.message}
      </p>
    )
  }

  const nomes = Object.fromEntries(lista.map((p) => [p.id, p.nome]))
  const pokemon = data ?? []
  const especies = new Set(pokemon.map((p) => p.pokemon_id)).size

  return (
    <div>
      <h1 className="mb-1 text-3xl font-extrabold text-red-600">Meus Pokémon</h1>
      <p className="mb-4 text-sm text-slate-600">
        {pokemon.length} Pokémon ({especies} espécies). Clique em um para escolher
        habilidade e golpes.
      </p>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {pokemon.map((p) => (
          <CartaoMeuPokemon
            key={p.id}
            id={p.id}
            pokemonId={p.pokemon_id}
            nome={p.nickname || nomeBonito(nomes[p.pokemon_id] ?? '?')}
            nivel={p.level}
            xp={p.xp}
            necessario={xpParaProximoNivel(p.level, cfg)}
            maximo={p.level >= cfg.max_level}
          />
        ))}
      </div>
    </div>
  )
}