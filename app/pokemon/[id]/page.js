import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import AbasPokemon from '@/components/AbasPokemon'
import EtiquetaTipo from '@/components/EtiquetaTipo'
import { TOTAL_POKEMON } from '@/lib/pokemon'
import { obterPokemonCompleto } from '@/lib/pokemonDetalhe'

export const dynamicParams = false

export async function generateStaticParams() {
  return Array.from({ length: TOTAL_POKEMON }, (_, i) => ({ id: String(i + 1) }))
}

function validarId(id) {
  const numero = Number(id)
  if (!Number.isInteger(numero) || numero < 1 || numero > TOTAL_POKEMON) return null
  return numero
}

export async function generateMetadata({ params }) {
  const { id } = await params
  const numero = validarId(id)
  if (!numero) return { title: 'Pokémon não encontrado | PokéArena' }
  const pokemon = await obterPokemonCompleto(numero)
  return { title: `${pokemon?.nome ?? 'Pokémon'} | PokéArena` }
}

export default async function PaginaPokemon({ params }) {
  const { id } = await params
  const numero = validarId(id)
  if (!numero) notFound()

  const pokemon = await obterPokemonCompleto(numero)
  if (!pokemon) notFound()

  const arte = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${numero}.png`

  return (
    <article className="flex flex-col gap-6">
      <div className="flex items-center justify-between text-sm">
        <Link href="/pokedex" className="font-bold text-red-600 hover:underline">
          ← Pokédex
        </Link>
        <div className="flex gap-4">
          {numero > 1 && (
            <Link href={`/pokemon/${numero - 1}`} className="text-slate-600 hover:underline">
              ‹ Anterior
            </Link>
          )}
          {numero < TOTAL_POKEMON && (
            <Link href={`/pokemon/${numero + 1}`} className="text-slate-600 hover:underline">
              Próximo ›
            </Link>
          )}
        </div>
      </div>

      <header className="flex flex-col items-center gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row">
        <Image
          src={arte}
          alt={pokemon.nome}
          width={224}
          height={224}
          priority
          className="h-56 w-56 object-contain"
        />
        <div className="flex flex-col items-center gap-2 sm:items-start">
          <span className="text-sm text-slate-400">
            #{String(pokemon.id).padStart(3, '0')}
          </span>
          <h1 className="text-4xl font-extrabold text-red-600">{pokemon.nome}</h1>
          {pokemon.categoria && (
            <p className="text-slate-500">{pokemon.categoria}</p>
          )}
          <div className="flex gap-2">
            {pokemon.tipos.map((t) => (
              <EtiquetaTipo key={t} tipo={t} />
            ))}
          </div>
          <p className="text-sm text-slate-600">
            Altura: {pokemon.altura.toLocaleString('pt-BR')} m · Peso:{' '}
            {pokemon.peso.toLocaleString('pt-BR')} kg
          </p>
        </div>
      </header>

      <AbasPokemon
        atualId={pokemon.id}
        descricao={pokemon.descricao}
        habilidades={pokemon.habilidades}
        golpes={pokemon.golpes}
        stats={pokemon.stats}
        total={pokemon.total}
        evolucao={pokemon.evolucao}
      />
    </article>
  )
}