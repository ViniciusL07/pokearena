'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { memo, useCallback, useState } from 'react'
import { iniciarEliteQuatro } from '@/app/actions/ginasios'
import BarraSinergia from '@/components/BarraSinergia'
import { urlSprite } from '@/lib/pokemon'

const ListaTreinadores = memo(function ListaTreinadores({ treinadores }) {
  return (
    <ol className="flex flex-col gap-2">
      {treinadores.map((t, i) => (
        <li key={`${t.nome}-${i}`} className="rounded-lg bg-slate-50 p-2">
          <span className="font-bold text-slate-800">
            {i + 1}. {t.nome}
          </span>
          {t.lider && <span className="ml-1 text-xs font-bold text-red-600">(Campeão)</span>}
          <div className="flex flex-wrap">
            {t.pokemon.map((id, j) => (
              <Image key={`${id}-${j}`} src={urlSprite(id)} alt="" width={40} height={40} />
            ))}
          </div>
        </li>
      ))}
    </ol>
  )
})

export default function PainelElite({
  elite,
  insignias,
  times,
  sinergiaMax,
  bonusLendario,
  vitorias,
  runAtiva,
}) {
  const router = useRouter()
  const disponiveis = times.filter((t) => t.quantidade > 0)
  const [timeId, setTimeId] = useState(disponiveis[0] ? String(disponiveis[0].id) : '')
  const [isLoading, setIsLoading] = useState(false)
  const [erro, setErro] = useState('')

  const desafiar = useCallback(async () => {
    setErro('')
    setIsLoading(true)
    try {
      const r = await iniciarEliteQuatro(timeId)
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
  }, [timeId, router])

  const time = disponiveis.find((t) => String(t.id) === timeId)
  const insigniasOk = insignias.total > 0 && insignias.conquistadas >= insignias.total
  const sinergiaOk = (time?.sinergia ?? 0) >= elite.sinergia
  const liberado = insigniasOk && sinergiaOk
  const podeDesafiar = liberado && !runAtiva && !isLoading && Boolean(time)

  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="mb-2 text-sm font-bold text-slate-700">Requisitos</p>
          <ul className="text-sm">
            <li className={insigniasOk ? 'text-green-700' : 'text-red-700'}>
              {insigniasOk ? '✓' : '✗'} Insígnias: {insignias.conquistadas}/{insignias.total}
            </li>
            <li className={sinergiaOk ? 'text-green-700' : 'text-red-700'}>
              {sinergiaOk ? '✓' : '✗'} Sinergia do time: {elite.sinergia} (o time escolhido tem{' '}
              {time?.sinergia ?? 0})
            </li>
          </ul>
          <div className="mt-3">
            <BarraSinergia valor={time?.sinergia ?? 0} maximo={sinergiaMax} />
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-sm font-bold text-slate-700">Vitórias na Elite 4: {vitorias}</p>
          {time && (
            <p className="mt-1 text-sm text-slate-600">
              Nível dos adversários para este time: <strong>{time.nivelAdversarios}</strong>
              {time.temLendario && (
                <span className="ml-1 text-xs font-bold text-purple-700">
                  (inclui +{bonusLendario} por ter um lendário no time)
                </span>
              )}
            </p>
          )}
          <p className="mt-1 text-xs text-slate-500">
            Sem captura nem loja durante o desafio. A cura entre as lutas é total.
          </p>
        </div>
      </div>

      {runAtiva && (
        <p className="rounded-md bg-yellow-50 px-3 py-2 text-sm text-yellow-900">
          Você tem uma run em andamento. Termine-a em{' '}
          <Link href="/run" className="font-bold underline">
            /run
          </Link>{' '}
          antes de desafiar a Elite 4.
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

      <div>
        <button
          type="button"
          onClick={desafiar}
          disabled={!podeDesafiar}
          className="rounded-lg bg-red-600 px-6 py-3 font-bold text-white hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isLoading ? 'Preparando o desafio...' : liberado ? 'Desafiar a Elite 4' : 'Bloqueada'}
        </button>
      </div>

      <section>
        <h2 className="mb-2 text-lg font-extrabold text-slate-800">{elite.nome}</h2>
        <ListaTreinadores treinadores={elite.treinadores} />
      </section>
    </div>
  )
}