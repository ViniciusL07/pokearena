import Link from 'next/link'
import { getUsuario } from '@/lib/auth'
import { TOTAL_POKEMON } from '@/lib/pokemon'

const PASSOS = [
  { titulo: '1. Escolha seu inicial', texto: 'Bulbasaur, Charmander ou Squirtle: os outros dois ficam bloqueados.' },
  { titulo: '2. Monte seu time', texto: 'Escolha e ordene seus Pokémon, personalize habilidade e golpes.' },
  { titulo: '3. Enfrente as runs', texto: 'Vença treinadores em sequência até o chefe, ganhe XP e dinheiro.' },
  { titulo: '4. Capture e evolua', texto: 'Use pokebolas nos derrotados, compre itens na loja e evolua o time.' },
  { titulo: '5. Conquiste tudo', texto: 'Ganhe sinergia, vença os ginásios, a Elite 4 e complete a Pokédex.' },
]

function CartaoPasso({ titulo, texto }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 text-left shadow-sm">
      <h2 className="font-extrabold text-slate-800">{titulo}</h2>
      <p className="text-sm text-slate-600">{texto}</p>
    </div>
  )
}

export default async function Home() {
  const { user } = await getUsuario()

  return (
    <section className="flex flex-col items-center gap-8 py-12 text-center">
      <div className="flex flex-col items-center gap-4">
        <h1 className="text-4xl font-extrabold text-red-600 sm:text-5xl">PokéArena</h1>
        <p className="max-w-xl text-lg text-slate-600">
          Jogo roguelike com os {TOTAL_POKEMON} Pokémon da primeira geração. Monte seu time,
          enfrente NPCs, capture Pokémon e conquiste todas as insígnias.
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
          {user && (
            <Link
              href="/ranking"
              className="rounded-lg border border-slate-300 px-5 py-3 font-bold text-slate-700 hover:bg-slate-100"
            >
              Ver o ranking
            </Link>
          )}
        </div>
      </div>

      <div className="grid w-full gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {PASSOS.map((p) => (
          <CartaoPasso key={p.titulo} titulo={p.titulo} texto={p.texto} />
        ))}
      </div>
    </section>
  )
}