'use client'

import Image from 'next/image'
import { useState } from 'react'
import { classificarAutomaticamente, salvarCatalogo } from '@/app/actions/admin'
import MensagemAdmin from '@/components/admin/MensagemAdmin'
import { nomeBonito, urlSprite } from '@/lib/pokemon'

const RARIDADES = [
  { valor: 'very_common', rotulo: 'Muito comum' },
  { valor: 'common', rotulo: 'Comum' },
  { valor: 'rare', rotulo: 'Raro' },
  { valor: 'super_rare', rotulo: 'Super raro' },
  { valor: 'legendary', rotulo: 'Lendário' },
]

const DIFICULDADES = [
  { valor: 'easy', rotulo: 'Fácil' },
  { valor: 'medium', rotulo: 'Médio' },
  { valor: 'hard', rotulo: 'Difícil' },
  { valor: 'legendary', rotulo: 'Lendário' },
]

function mapaOriginal(linhas) {
  return Object.fromEntries(
    linhas.map((l) => [l.id, { rarity: l.rarity, difficulty: l.difficulty }])
  )
}

export default function EditorCatalogo({ linhasIniciais }) {
  const [linhas, setLinhas] = useState(linhasIniciais)
  const [original, setOriginal] = useState(() => mapaOriginal(linhasIniciais))
  const [filtro, setFiltro] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [mensagem, setMensagem] = useState(null)

  const alteradas = linhas.filter(
    (l) =>
      l.rarity !== original[l.id]?.rarity || l.difficulty !== original[l.id]?.difficulty
  )
  const termo = filtro.trim().toLowerCase()
  const visiveis = termo
    ? linhas.filter((l) => l.nome.includes(termo) || String(l.id) === termo)
    : linhas

  const contagem = RARIDADES.map((r) => ({
    ...r,
    total: linhas.filter((l) => l.rarity === r.valor).length,
  }))

  function mudar(id, campo, valor) {
    setMensagem(null)
    setLinhas((atual) => atual.map((l) => (l.id === id ? { ...l, [campo]: valor } : l)))
  }

  async function salvar() {
    setMensagem(null)
    setIsLoading(true)
    try {
      const resultado = await salvarCatalogo(
        alteradas.map((l) => ({
          pokemon_id: l.id,
          rarity: l.rarity,
          catch_difficulty: l.difficulty,
        }))
      )
      if (resultado?.erro) {
        setMensagem({ tipo: 'erro', texto: resultado.erro })
      } else {
        setOriginal(mapaOriginal(linhas))
        setMensagem({ tipo: 'ok', texto: `${alteradas.length} Pokémon salvos!` })
      }
    } catch {
      setMensagem({ tipo: 'erro', texto: 'Falha de conexão. Tente novamente.' })
    } finally {
      setIsLoading(false)
    }
  }

  async function classificar() {
    if (
      !window.confirm(
        'Classificar automaticamente? Isso sobrescreve raridade e dificuldade (lendários são mantidos).'
      )
    )
      return
    setMensagem(null)
    setIsLoading(true)
    try {
      const resultado = await classificarAutomaticamente()
      if (resultado?.erro) {
        setMensagem({ tipo: 'erro', texto: resultado.erro })
      } else {
        const porId = Object.fromEntries(resultado.linhas.map((l) => [l.id, l]))
        const novas = linhas.map((l) => ({
          ...l,
          rarity: porId[l.id]?.rarity ?? l.rarity,
          difficulty: porId[l.id]?.difficulty ?? l.difficulty,
        }))
        setLinhas(novas)
        setOriginal(mapaOriginal(novas))
        setMensagem({ tipo: 'ok', texto: 'Classificação automática aplicada e salva!' })
      }
    } catch {
      setMensagem({ tipo: 'erro', texto: 'Falha de conexão ou tempo esgotado. Tente novamente.' })
    } finally {
      setIsLoading(false)
    }
  }

  const classeSelect =
    'rounded-md border border-slate-300 px-2 py-1 text-sm focus:border-red-500 focus:outline-none'

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm lg:flex-row lg:items-end lg:justify-between">
        <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
          Filtrar por nome ou número
          <input
            type="text"
            value={filtro}
            onChange={(e) => setFiltro(e.target.value)}
            placeholder="Ex.: char ou 25"
            className="rounded-md border border-slate-300 px-3 py-2 text-base font-normal focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-200"
          />
        </label>

        <div className="flex flex-wrap gap-2 text-xs">
          {contagem.map((c) => (
            <span key={c.valor} className="rounded-full bg-slate-100 px-3 py-1 font-bold text-slate-600">
              {c.rotulo}: {c.total}
            </span>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={classificar}
            disabled={isLoading}
            className="rounded-lg border border-slate-300 px-4 py-2.5 font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-60"
          >
            {isLoading ? 'Aguarde...' : 'Classificar automaticamente'}
          </button>
          <button
            type="button"
            onClick={salvar}
            disabled={isLoading || alteradas.length === 0}
            className="rounded-lg bg-red-600 px-5 py-2.5 font-bold text-white hover:bg-red-500 disabled:opacity-50"
          >
            Salvar alterações ({alteradas.length})
          </button>
        </div>
      </div>

      <MensagemAdmin mensagem={mensagem} />

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500">
              <th className="py-2 pr-3">Pokémon</th>
              <th className="py-2 pr-3">Raridade</th>
              <th className="py-2">Dificuldade de captura</th>
            </tr>
          </thead>
          <tbody>
            {visiveis.map((l) => {
              const mudou =
                l.rarity !== original[l.id]?.rarity ||
                l.difficulty !== original[l.id]?.difficulty
              return (
                <tr key={l.id} className={'border-b border-slate-100 ' + (mudou ? 'bg-yellow-50' : '')}>
                  <td className="py-1 pr-3">
                    <div className="flex items-center gap-2">
                      <Image src={urlSprite(l.id)} alt={nomeBonito(l.nome)} width={40} height={40} />
                      <span className="font-bold">{nomeBonito(l.nome)}</span>
                      <span className="text-xs text-slate-400">#{String(l.id).padStart(3, '0')}</span>
                    </div>
                  </td>
                  <td className="py-1 pr-3">
                    <select
                      value={l.rarity}
                      onChange={(e) => mudar(l.id, 'rarity', e.target.value)}
                      className={classeSelect}
                    >
                      {RARIDADES.map((r) => (
                        <option key={r.valor} value={r.valor}>
                          {r.rotulo}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-1">
                    <select
                      value={l.difficulty}
                      onChange={(e) => mudar(l.id, 'difficulty', e.target.value)}
                      className={classeSelect}
                    >
                      {DIFICULDADES.map((d) => (
                        <option key={d.valor} value={d.valor}>
                          {d.rotulo}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}