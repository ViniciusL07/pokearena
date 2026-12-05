import Image from 'next/image'
import Link from 'next/link'
import BotaoExcluirTime from '@/components/BotaoExcluirTime'
import FormularioNovoTime from '@/components/FormularioNovoTime'
import { exigirInicial } from '@/lib/jogo'
import { urlSprite } from '@/lib/pokemon'
import BarraSinergia from '@/components/BarraSinergia'
import { getConfig } from '@/lib/config'

export const metadata = { title: 'Times | PokéArena' }

function CartaoTime({ id, nome, membros, sinergia, sinergiaMax }) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-extrabold text-slate-800">{nome}</h2>
        <span className="text-sm text-slate-500">{membros.length}/6</span>
      </div>

      <div className="flex min-h-14 flex-wrap gap-1">
        {membros.length === 0 ? (
          <span className="text-sm text-slate-400">Time vazio</span>
        ) : (
          membros.map((m) => (
            <Image
              key={m.position}
              src={urlSprite(m.owned_pokemon?.pokemon_id ?? 0)}
              alt={`Posição ${m.position}`}
              width={56}
              height={56}
            />
          ))
        )}
      </div>

      <BarraSinergia valor={sinergia} maximo={sinergiaMax} />

      <div className="flex items-center justify-between">
        <Link
          href={`/times/${id}`}
          className="rounded-md bg-red-600 px-4 py-1.5 text-sm font-bold text-white hover:bg-red-500"
        >
          Editar
        </Link>
        <BotaoExcluirTime timeId={id} nome={nome} />
      </div>
    </div>
  )
}

export default async function PaginaTimes() {
  const { supabase, user } = await exigirInicial()

  const [{ data, error }, cfg] = await Promise.all([
    supabase
      .from('teams')
      .select('id, name, created_at, synergy_points, team_members(position, owned_pokemon(pokemon_id, level))')
      .eq('user_id', user.id)
      .order('created_at', { ascending: true }),
    getConfig(),
  ])

  return (
    <div>
      <h1 className="mb-4 text-3xl font-extrabold text-red-600">Times</h1>
      <p className="mb-4 text-sm text-slate-600">
        A sinergia sobe ao derrotar o chefe de uma run com 6 Pokémon e cai {cfg.synergy_loss_per_swap ?? 2} para cada Pokémon removido ou trocado do time.
      </p>
      <FormularioNovoTime />

      {error ? (
        <p className="rounded-md bg-red-50 px-4 py-3 text-red-700">
          Não foi possível carregar os times: {error.message}
        </p>
      ) : (data ?? []).length === 0 ? (
        <p className="rounded-md bg-slate-100 px-4 py-6 text-center text-slate-600">
          Você ainda não tem times. Crie o primeiro acima.
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((t) => (
            <CartaoTime
              key={t.id}
              id={t.id}
              nome={t.name}
              membros={[...(t.team_members ?? [])].sort((a, b) => a.position - b.position)}
              sinergia={t.synergy_points} sinergiaMax={cfg.synergy_max}
            />
          ))}
        </div>
      )}
    </div>
  )
}