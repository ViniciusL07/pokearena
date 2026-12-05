import Image from 'next/image'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { contarInsignias } from '@/lib/elite'
import { exigirInicial } from '@/lib/jogo'
import { TOTAL_POKEMON, urlSprite } from '@/lib/pokemon'

export const metadata = { title: 'Jogo zerado | PokéArena' }

export default async function PaginaJogoZerado() {
  const { supabase, user } = await exigirInicial()

  const [
    { count: especies },
    { data: perfil },
    { count: vitoriasElite },
    { count: runsVencidas },
    insignias,
  ] = await Promise.all([
    supabase
      .from('pokedex_entries')
      .select('pokemon_id', { count: 'exact', head: true })
      .eq('user_id', user.id),
    supabase.from('profiles').select('username').eq('id', user.id).single(),
    supabase
      .from('runs')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('kind', 'elite4')
      .eq('result', 'win'),
    supabase
      .from('runs')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('kind', 'normal')
      .eq('result', 'win'),
    contarInsignias(supabase, user.id),
  ])

  if ((especies ?? 0) < TOTAL_POKEMON) redirect('/run')

  const ids = Array.from({ length: TOTAL_POKEMON }, (_, i) => i + 1)

  return (
    <section className="flex flex-col items-center gap-6 py-6 text-center">
      <h1 className="text-4xl font-extrabold text-red-600 sm:text-5xl">Jogo zerado!</h1>
      <p className="max-w-xl text-lg text-slate-600">
        Parabéns, <strong>{perfil?.username ?? 'treinador'}</strong>! Você completou a Pokédex com
        todos os {TOTAL_POKEMON} Pokémon da primeira geração.
      </p>

      <div className="flex flex-wrap justify-center gap-3 text-sm font-bold">
        <span className="rounded-full bg-yellow-400 px-4 py-1 text-red-800">
          {especies}/{TOTAL_POKEMON} espécies
        </span>
        <span className="rounded-full bg-yellow-400 px-4 py-1 text-red-800">
          {insignias.conquistadas}/{insignias.total} insígnias
        </span>
        <span className="rounded-full bg-yellow-400 px-4 py-1 text-red-800">
          Elite 4 vencida {vitoriasElite ?? 0}x
        </span>
        <span className="rounded-full bg-yellow-400 px-4 py-1 text-red-800">
          {runsVencidas ?? 0} runs vencidas
        </span>
      </div>

      <div className="flex flex-wrap justify-center rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
        {ids.map((id) => (
          <Image key={id} src={urlSprite(id)} alt={`Pokémon ${id}`} width={48} height={48} />
        ))}
      </div>

      <div className="flex flex-wrap justify-center gap-3">
        <Link
          href="/run"
          className="rounded-lg bg-red-600 px-5 py-3 font-bold text-white hover:bg-red-500"
        >
          Continuar jogando
        </Link>
        <Link
          href="/pokedex"
          className="rounded-lg border border-slate-300 px-5 py-3 font-medium text-slate-700 hover:bg-slate-100"
        >
          Ver a Pokédex
        </Link>
      </div>
    </section>
  )
}