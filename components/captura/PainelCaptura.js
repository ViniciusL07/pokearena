'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { memo, useCallback, useState } from 'react'
import { tentarCaptura } from '@/app/actions/captura'
import { finalizarRun } from '@/app/actions/run'
import { chanceCaptura, DIFICULDADES } from '@/lib/captura'
import { urlSprite } from '@/lib/pokemon'

function formatarChance(chance) {
  return `${(Math.round(chance * 10) / 10).toLocaleString('pt-BR')}%`
}

const CartaoCaptura = memo(function CartaoCaptura({
  pokemon,
  capturado,
  novo,
  bolas,
  quantidades,
  taxas,
  aoUsar,
  desabilitado,
}) {
  return (
    <div
      className={
        'flex flex-col gap-2 rounded-xl border p-3 shadow-sm ' +
        (capturado ? 'border-green-300 bg-green-50' : 'border-slate-200 bg-white')
      }
    >
      <div className="flex items-center gap-3">
        <Image src={urlSprite(pokemon.pokemonId)} alt={pokemon.nome} width={72} height={72} />
        <div className="flex flex-col items-start gap-1">
          <p className="font-extrabold text-slate-800">{pokemon.nome}</p>
          <span className="rounded-full bg-yellow-400 px-2 py-0.5 text-xs font-bold text-red-800">
            Nv. {pokemon.nivel}
          </span>
          {novo && !capturado && (
            <span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs font-bold text-blue-800">
              Nova espécie!
            </span>
          )}
          {!novo && !capturado && (
            <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-bold text-green-700">
              Já capturado
            </span>
          )}
        </div>
      </div>

      {capturado ? (
        <p className="text-sm font-bold text-green-700">Capturado!</p>
      ) : (
        <div className="grid gap-2 sm:grid-cols-2">
          {bolas.map((b) => {
            const qtd = quantidades[b.key] ?? 0
            const chance = chanceCaptura(taxas, pokemon.dificuldade, b.valor)
            return (
              <button
                key={b.key}
                type="button"
                disabled={desabilitado || qtd < 1}
                onClick={() => aoUsar(pokemon.indice, b.key)}
                className="rounded-lg border border-slate-300 px-2 py-2 text-left text-sm hover:border-red-400 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <span className="block font-bold text-slate-800">{b.nome}</span>
                <span className="text-xs text-slate-500">
                  Chance {formatarChance(chance)} · você tem {qtd}
                </span>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
})

export default function PainelCaptura({
  runId,
  resumo,
  derrotados,
  bolas,
  quantidadesIniciais,
  taxas,
}) {
  const router = useRouter()
  const [capturados, setCapturados] = useState(() => derrotados.map((d) => d.capturado))
  const [quantidades, setQuantidades] = useState(quantidadesIniciais)
  const [isLoading, setIsLoading] = useState(false)
  const [mensagem, setMensagem] = useState(null)

  const usar = useCallback(
    async (indice, chaveBola) => {
      setMensagem(null)
      setIsLoading(true)
      try {
        const r = await tentarCaptura(runId, indice, chaveBola)
        if (r?.capturados) setCapturados(r.capturados)
        if (r?.chave !== undefined) {
          setQuantidades((atual) => ({ ...atual, [r.chave]: r.quantidade }))
        }
        if (r?.erro) {
          setMensagem({ tipo: 'erro', texto: r.erro })
        } else if (r?.capturou) {
          setMensagem({ tipo: 'ok', texto: `Você capturou ${r.nome}!` })
        } else {
          setMensagem({
            tipo: 'info',
            texto: `${r.nome} escapou da bola (chance era de ${formatarChance(r.chance)}). Ele não fugiu: você pode tentar de novo.`,
          })
        }
      } catch {
        setMensagem({ tipo: 'erro', texto: 'Falha de conexão ou tempo esgotado. Tente novamente.' })
      } finally {
        setIsLoading(false)
      }
    },
    [runId]
  )

  async function finalizar() {
    const restantes = capturados.filter((c) => !c).length
    const texto =
      restantes > 0
        ? `Ainda há ${restantes} Pokémon sem captura. Finalizar a run mesmo assim?`
        : 'Finalizar a run?'
    if (!window.confirm(texto)) return

    setMensagem(null)
    setIsLoading(true)
    try {
      const r = await finalizarRun(runId)
      if (r?.erro) {
        setMensagem({ tipo: 'erro', texto: r.erro })
      } else {
        router.push(r.zerado ? '/jogo-zerado' : '/run')
        router.refresh()
      }
    } catch {
      setMensagem({ tipo: 'erro', texto: 'Falha de conexão. Tente novamente.' })
    } finally {
      setIsLoading(false)
    }
  }

  const totalBolas = bolas.reduce((soma, b) => soma + (quantidades[b.key] ?? 0), 0)
  const obtidasAgora = new Set(
    derrotados.filter((d) => capturados[d.indice]).map((d) => d.pokemonId)
  )
  const cores = {
    ok: 'bg-green-50 text-green-700',
    info: 'bg-blue-50 text-blue-800',
    erro: 'bg-red-50 text-red-700',
  }

  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm text-slate-600">
        {resumo.resultado === 'win' ? 'Run vencida!' : 'A run terminou.'} Você ganhou{' '}
        <strong>{resumo.xp} XP</strong> por Pokémon e <strong>₽ {resumo.dinheiro}</strong>. Use
        suas bolas nos Pokémon derrotados: cada uso é uma tentativa e eles não fogem.
      </p>

      {totalBolas === 0 && (
        <p className="rounded-md bg-yellow-50 px-3 py-2 text-sm text-yellow-900">
          Você não tem bolas. Compre na{' '}
          <Link href="/loja" className="font-bold underline">
            loja
          </Link>{' '}
          antes da próxima run (ela só abre fora de uma run).
        </p>
      )}

      {mensagem && (
        <p role="alert" className={'rounded-md px-3 py-2 text-sm ' + cores[mensagem.tipo]}>
          {mensagem.texto}
        </p>
      )}

      {derrotados.length === 0 && (
        <p className="rounded-md bg-slate-100 px-4 py-6 text-center text-slate-600">
          Nenhum Pokémon inimigo foi derrotado nesta run.
        </p>
      )}

      {DIFICULDADES.map((dif) => {
        const grupo = derrotados.filter((d) => d.dificuldade === dif.valor)
        if (grupo.length === 0) return null
        return (
          <section key={dif.valor}>
            <h2 className="mb-2 text-lg font-extrabold text-slate-800">
              {dif.rotulo}{' '}
              <span className="text-sm font-medium text-slate-500">
                (taxa base {formatarChance(taxas[dif.valor] ?? 0)})
              </span>
            </h2>
            <div className="grid gap-3 md:grid-cols-2">
              {grupo.map((d) => (
                <CartaoCaptura
                  key={d.indice}
                  pokemon={d}
                  capturado={capturados[d.indice]}
                  novo={d.novo && !obtidasAgora.has(d.pokemonId)}
                  bolas={bolas}
                  quantidades={quantidades}
                  taxas={taxas}
                  aoUsar={usar}
                  desabilitado={isLoading}
                />
              ))}
            </div>
          </section>
        )
      })}

      <div>
        <button
          type="button"
          onClick={finalizar}
          disabled={isLoading}
          className="rounded-lg bg-red-600 px-6 py-3 font-bold text-white hover:bg-red-500 disabled:opacity-60"
        >
          {isLoading ? 'Aguarde...' : 'Finalizar run'}
        </button>
      </div>
    </div>
  )
}