'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { memo, useCallback, useState } from 'react'
import { iniciarGinasio } from '@/app/actions/ginasios'
import BarraSinergia from '@/components/BarraSinergia'
import EtiquetaTipo from '@/components/EtiquetaTipo'
import { urlSprite } from '@/lib/pokemon'

const CartaoGinasio = memo(function CartaoGinasio({ ginasio, sinergiaAtual, podeDesafiar, aoDesafiar }) {
  const sinergiaOk = sinergiaAtual >= ginasio.sinergia
  const insigniaOk = !ginasio.anterior || ginasio.anterior.conquistada
  const liberado = sinergiaOk && insigniaOk

  return (
    <div
      className={
        'flex flex-col gap-3 rounded-xl border p-4 shadow-sm ' +
        (ginasio.conquistada ? 'border-yellow-300 bg-yellow-50' : 'border-slate-200 bg-white')
      }
    >
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-lg font-extrabold text-slate-800">
          {ginasio.id}. {ginasio.nome}
        </h2>
        {ginasio.tipo && <EtiquetaTipo tipo={ginasio.tipo} />}
        {ginasio.conquistada && (
          <span className="rounded-full bg-yellow-400 px-2 py-0.5 text-xs font-bold text-red-800">
            ★ {ginasio.insignia}
          </span>
        )}
      </div>

      <ul className="text-sm text-slate-600">
        <li className={sinergiaOk ? 'text-green-700' : 'text-red-700'}>
          {sinergiaOk ? '✓' : '✗'} Sinergia do time: {ginasio.sinergia} (o time escolhido tem{' '}
          {sinergiaAtual})
        </li>
        {ginasio.anterior && (
          <li className={insigniaOk ? 'text-green-700' : 'text-red-700'}>
            {insigniaOk ? '✓' : '✗'} Insígnia anterior: {ginasio.anterior.nome}
          </li>
        )}
      </ul>

      <details className="rounded-lg bg-slate-50 p-2 text-sm">
        <summary className="cursor-pointer font-medium text-slate-700">
          Treinadores ({ginasio.treinadores.length})
        </summary>
        <ol className="mt-2 flex flex-col gap-2">
          {ginasio.treinadores.map((t, i) => (
            <li key={`${t.nome}-${i}`}>
              <span className="font-bold text-slate-800">
                {i + 1}. {t.nome}
              </span>
              {t.lider && <span className="ml-1 text-xs font-bold text-red-600">(líder)</span>}
              <div className="flex flex-wrap">
                {t.pokemon.map((id, j) => (
                  <Image key={`${id}-${j}`} src={urlSprite(id)} alt="" width={40} height={40} />
                ))}
              </div>
            </li>
          ))}
        </ol>
      </details>

      <button
        type="button"
        disabled={!liberado || !podeDesafiar}
        onClick={() => aoDesafiar(ginasio.id)}
        className="rounded-lg bg-red-600 px-4 py-2 font-bold text-white hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {!liberado ? 'Bloqueado' : ginasio.conquistada ? 'Desafiar de novo' : 'Desafiar'}
      </button>
    </div>
  )
})

export default function PainelGinasios({
  ginasios,
  times,
  sinergiaMax,
  sinergiaPorRun,
  nivelOffset,
  runAtiva,
}) {
  const router = useRouter()
  const disponiveis = times.filter((t) => t.quantidade > 0)
  const [timeId, setTimeId] = useState(disponiveis[0] ? String(disponiveis[0].id) : '')
  const [isLoading, setIsLoading] = useState(false)
  const [erro, setErro] = useState('')

  const desafiar = useCallback(
    async (gymId) => {
      setErro('')
      setIsLoading(true)
      try {
        const r = await iniciarGinasio(gymId, timeId)
        if (r?.erro) {
          setErro(r.erro)
          setIsLoading(false)
          return
        }
        router.push('/run')
        router.refresh()
      } catch {
        setErro('Falha de conexão ou tempo esgotado. Tente novamente.')
        setIsLoading(false)
      }
    },
    [timeId, router]
  )

  const timeAtual = disponiveis.find((t) => String(t.id) === timeId)
  const sinergia = timeAtual?.sinergia ?? 0
  const insignias = ginasios.filter((g) => g.conquistada).length
  const podeDesafiar = !isLoading && !runAtiva && Boolean(timeId)
  const sinal = nivelOffset >= 0 ? '+' : '−'

  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="mb-2 text-sm font-bold text-slate-700">
            Sinergia do time escolhido
          </p>
          <BarraSinergia valor={sinergia} maximo={sinergiaMax} />
          <p className="mt-2 text-xs text-slate-500">
            Derrotar o chefe de uma run com time de 6 dá +{sinergiaPorRun}. Remover ou trocar um Pokémon do 
            time reduz a sinergia. Ela não é gasta: é só o requisito do ginásio.
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-sm font-bold text-slate-700">
            Insígnias: {insignias}/{ginasios.length}
          </p>
          <p className="text-xs text-slate-500">
            Adversários: nível do seu Pokémon mais forte {sinal} {Math.abs(nivelOffset)}.
          </p>
        </div>
      </div>

      {runAtiva && (
        <p className="rounded-md bg-yellow-50 px-3 py-2 text-sm text-yellow-900">
          Você tem uma run em andamento. Termine-a em{' '}
          <Link href="/run" className="font-bold underline">
            /run
          </Link>{' '}
          antes de desafiar um ginásio.
        </p>
      )}

      {disponiveis.length === 0 ? (
        <p className="rounded-md bg-slate-100 px-4 py-4 text-center text-slate-600">
          Você precisa de um time com pelo menos 1 Pokémon.{' '}
          <Link href="/times" className="font-bold text-red-600 hover:underline">
            Ir para Times
          </Link>
        </p>
      ) : (
        <label className="flex max-w-sm flex-col gap-1 text-sm font-medium text-slate-700">
          Time para o desafio
          <select
            value={timeId}
            onChange={(e) => setTimeId(e.target.value)}
            className="rounded-md border border-slate-300 px-3 py-2 text-base font-normal focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-200"
          >
            {disponiveis.map((t) => (
              <option key={t.id} value={t.id}>
                {t.nome} ({t.quantidade}/6, Nv. máx. {t.maiorNivel}, sinergia {t.sinergia})
              </option>
            ))}
          </select>
        </label>
      )}

      {erro && (
        <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {erro}
        </p>
      )}
      {isLoading && (
        <p className="text-sm text-slate-500">
          Preparando o desafio (os dados dos treinadores vêm da PokéAPI)...
        </p>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {ginasios.map((g) => (
          <CartaoGinasio
            key={g.id}
            ginasio={g}
            sinergiaAtual={sinergia}
            podeDesafiar={podeDesafiar}
            aoDesafiar={desafiar}
          />
        ))}
      </div>
    </div>
  )
}