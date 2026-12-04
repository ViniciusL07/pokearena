'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'
import { iniciarRun } from '@/app/actions/run'
import { urlSprite } from '@/lib/pokemon'
import { useRouter } from 'next/navigation'
import BarraSinergia from '@/components/BarraSinergia'

export default function IniciarRun({ times, doces, totalNpcs, sinergiaMax }) {
  const router = useRouter()
  const disponiveis = times.filter((t) => t.membros.length > 0)
  const [timeId, setTimeId] = useState(disponiveis[0] ? String(disponiveis[0].id) : '')
  const [doce, setDoce] = useState('')
  const [erro, setErro] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  async function iniciar() {
    setErro('')
    setIsLoading(true)
    try {
      const resultado = await iniciarRun(timeId, doce || null)
      if (resultado?.erro) {
        setErro(resultado.erro)
        setIsLoading(false)
        return
      }
      router.push('/run')
      router.refresh()
    } catch {
      setErro('Falha de conexão ou tempo esgotado. Tente novamente.')
      setIsLoading(false)
    }
  }

  if (disponiveis.length === 0) {
    return (
      <p className="rounded-md bg-slate-100 px-4 py-6 text-center text-slate-600">
        Você precisa de um time com pelo menos 1 Pokémon.{' '}
        <Link href="/times" className="font-bold text-red-600 hover:underline">
          Ir para Times
        </Link>
      </p>
    )
  }

  return (
    <div className="flex flex-col gap-5">
      <p className="text-slate-600">
        Você enfrentará <strong>{totalNpcs}</strong> treinadores em sequência; o último é o
        chefe. Se perder, a run termina, mas você mantém o XP e o dinheiro já ganhos.
      </p>

      <section>
        <h2 className="mb-2 text-lg font-extrabold text-slate-800">1. Escolha o time</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {disponiveis.map((t) => (
            <label
              key={t.id}
              className={
                'flex cursor-pointer flex-col gap-2 rounded-xl border-2 bg-white p-3 shadow-sm ' +
                (timeId === String(t.id) ? 'border-red-500 ring-2 ring-red-200' : 'border-slate-200')
              }
            >
              <span className="flex items-center gap-2">
                <input
                  type="radio"
                  name="time"
                  checked={timeId === String(t.id)}
                  onChange={() => setTimeId(String(t.id))}
                />
                <span className="font-bold text-slate-800">{t.nome}</span>
                <span className="ml-auto text-sm text-slate-500">{t.membros.length}/6</span>
              </span>
              <span className="flex flex-wrap gap-1">
                {t.membros.map((m) => (
                  <span key={m.position} className="flex flex-col items-center">
                    <Image src={urlSprite(m.pokemonId)} alt="" width={48} height={48} />
                    <span className="text-xs text-slate-500">Nv. {m.nivel}</span>
                  </span>
                ))}
              </span>
              <BarraSinergia valor={t.sinergia} maximo={sinergiaMax} />
            </label>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-2 text-lg font-extrabold text-slate-800">2. Doce (opcional)</h2>
        {doces.length === 0 ? (
          <p className="text-sm text-slate-500">
            Você não tem doces. Eles aumentam o XP da run e serão vendidos na loja.
          </p>
        ) : (
          <select
            value={doce}
            onChange={(e) => setDoce(e.target.value)}
            className="rounded-md border border-slate-300 px-3 py-2 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-200"
          >
            <option value="">Nenhum</option>
            {doces.map((d) => (
              <option key={d.key} value={d.key}>
                {d.nome} (+{d.valor}% de XP) — você tem {d.quantidade}
              </option>
            ))}
          </select>
        )}
      </section>

      {erro && (
        <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {erro}
        </p>
      )}

      <div>
        <button
          type="button"
          onClick={iniciar}
          disabled={isLoading || !timeId}
          className="rounded-lg bg-red-600 px-6 py-3 font-bold text-white hover:bg-red-500 disabled:opacity-60"
        >
          {isLoading ? 'Preparando a run...' : 'Iniciar run'}
        </button>
        {isLoading && (
          <p className="mt-2 text-sm text-slate-500">
            Na primeira vez, buscar os dados dos adversários na PokéAPI pode levar alguns segundos.
          </p>
        )}
      </div>
    </div>
  )
}