import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import AbasPokemon from '@/components/AbasPokemon'
import BarraXp from '@/components/BarraXp'
import EditorPokemon from '@/components/EditorPokemon'
import EtiquetaTipo from '@/components/EtiquetaTipo'
import { getConfig } from '@/lib/config'
import { proximasEvolucoes } from '@/lib/evolucao'
import { golpesDeDano } from '@/lib/golpes'
import { exigirInicial } from '@/lib/jogo'
import { xpParaProximoNivel } from '@/lib/jogoRegras'
import { obterPokemonCompleto } from '@/lib/pokemonDetalhe'
import { golpesDeTmPossuidos, tmsDoJogador } from '@/lib/tms'

export const metadata = { title: 'Meu Pokémon | PokéArena' }

export default async function PaginaMeuPokemon({ params }) {
  const { id } = await params
  const { supabase, user } = await exigirInicial()

  const { data: dono } = await supabase
    .from('owned_pokemon')
    .select('id, pokemon_id, nickname, level, xp, ability, moves')
    .eq('id', id)
    .eq('user_id', user.id)
    .maybeSingle()
  if (!dono) notFound()

  const [dados, cfg] = await Promise.all([obterPokemonCompleto(dono.pokemon_id), getConfig()])
  if (!dados) notFound()

  const evolucoes = proximasEvolucoes(dados.evolucao, dados.id, cfg.evolution_fallback_level)
  const possuidos = await tmsDoJogador(supabase, user.id)
  const disponiveis = golpesDeDano(
    dados.golpes,
    dono.level,
    golpesDeTmPossuidos(dados.tms, possuidos)
  )
  const arte = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${dados.id}.png`

  return (
    <article className="flex flex-col gap-6">
      <Link href="/meus-pokemon" className="text-sm font-bold text-red-600 hover:underline">
        ← Meus Pokémon
      </Link>

      <header className="flex flex-col items-center gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row">
        <Image
          src={arte}
          alt={dados.nome}
          width={200}
          height={200}
          priority
          className="h-48 w-48 object-contain"
        />
        <div className="flex w-full flex-col gap-2">
          <h1 className="text-3xl font-extrabold text-red-600">
            {dono.nickname || dados.nome}
            <span className="ml-3 rounded-full bg-yellow-400 px-3 py-1 align-middle text-base text-red-800">
              Nv. {dono.level}
            </span>
          </h1>
          <div className="flex gap-2">
            {dados.tipos.map((t) => (
              <EtiquetaTipo key={t} tipo={t} />
            ))}
          </div>
          <div className="max-w-sm">
            <BarraXp
              xp={dono.xp}
              necessario={xpParaProximoNivel(dono.level, cfg)}
              maximo={dono.level >= cfg.max_level}
            />
          </div>
          <p className="text-sm text-slate-600">
            {evolucoes.length === 0
              ? 'Não evolui na primeira geração.'
              : 'Evolui para: ' +
                evolucoes
                  .map(
                    (e) =>
                      `${e.nome} no nível ${e.nivel}` +
                      (e.porNivel ? '' : ` (${e.requisito}: nível padrão do jogo)`)
                  )
                  .join(' ou ')}
          </p>
        </div>
      </header>

      <EditorPokemon
        ownedId={dono.id}
        habilidades={dados.habilidades.map((h) => ({ nome: h.nome, oculta: h.oculta }))}
        habilidadeAtual={dono.ability}
        golpes={disponiveis}
        golpesAtuais={dono.moves ?? []}
      />

      <AbasPokemon
        atualId={dados.id}
        descricao={dados.descricao}
        habilidades={dados.habilidades}
        golpes={dados.golpes}
        stats={dados.stats}
        total={dados.total}
        evolucao={dados.evolucao}
        tms={dados.tms}
        tmsPossuidos={[...possuidos]}
      />
    </article>
  )
}