import Link from 'next/link'
import { getUsuario } from '@/lib/auth'

export default async function Home() {
  const { user } = await getUsuario()

  return (
    <section className="flex flex-col items-center gap-6 py-16 text-center">
      <h1 className="text-4xl font-extrabold text-red-600 sm:text-5xl">
        PokéArena
      </h1>
      <p className="max-w-xl text-lg text-slate-600">
        Monte seu time, enfrente NPCs, capture Pokémon e conquiste todas as
        insígnias da primeira geração.
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <Link
          href="/pokedex"
          className="rounded-lg bg-red-600 px-5 py-3 font-bold text-white hover:bg-red-500"
        >
          Ver a Pokédex
        </Link>
        <Link
          href={user ? '/run' : '/cadastro'}
          className="rounded-lg bg-yellow-400 px-5 py-3 font-bold text-red-800 hover:bg-yellow-300"
        >
          Começar a jogar
        </Link>
      </div>
    </section>
  )
}