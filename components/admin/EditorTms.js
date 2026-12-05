'use client'

import { useState } from 'react'
import { salvarPrecosTms } from '@/app/actions/admin'
import MensagemAdmin from '@/components/admin/MensagemAdmin'

const rotuloTm = (n) => 'TM' + String(n).padStart(2, '0')

function mapaOriginal(linhas) {
  return Object.fromEntries(linhas.map((l) => [l.tm, String(l.preco)]))
}

export default function EditorTms({ linhasIniciais }) {
  const [linhas, setLinhas] = useState(() =>
    linhasIniciais.map((l) => ({ ...l, preco: String(l.preco) }))
  )
  const [original, setOriginal] = useState(() => mapaOriginal(linhasIniciais))
  const [filtro, setFiltro] = useState('')
  const [precoTodos, setPrecoTodos] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [mensagem, setMensagem] = useState(null)

  const alteradas = linhas.filter((l) => l.preco !== original[l.tm])
  const termo = filtro.trim().toLowerCase()
  const visiveis = termo
    ? linhas.filter(
        (l) =>
          l.nome.toLowerCase().includes(termo) ||
          rotuloTm(l.tm).toLowerCase() === termo ||
          String(l.tm) === termo
      )
    : linhas

  function mudar(tm, valor) {
    setMensagem(null)
    setLinhas((atual) => atual.map((l) => (l.tm === tm ? { ...l, preco: valor } : l)))
  }

  function aplicarATodos() {
    setMensagem(null)
    const idsVisiveis = new Set(visiveis.map((l) => l.tm))
    setLinhas((atual) =>
      atual.map((l) => (idsVisiveis.has(l.tm) ? { ...l, preco: precoTodos } : l))
    )
  }

  async function salvar() {
    setMensagem(null)
    setIsLoading(true)
    try {
      const resultado = await salvarPrecosTms(
        alteradas.map((l) => ({ tm_number: l.tm, price: l.preco }))
      )
      if (resultado?.erro) {
        setMensagem({ tipo: 'erro', texto: resultado.erro })
      } else {
        setOriginal(Object.fromEntries(linhas.map((l) => [l.tm, l.preco])))
        setMensagem({ tipo: 'ok', texto: `${alteradas.length} preço(s) salvo(s)!` })
      }
    } catch {
      setMensagem({ tipo: 'erro', texto: 'Falha de conexão. Tente novamente.' })
    } finally {
      setIsLoading(false)
    }
  }

  const classeInput =
    'rounded-md border border-slate-300 px-3 py-2 text-base font-normal focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-200'

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm lg:flex-row lg:items-end lg:justify-between">
        <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
          Filtrar por nome ou número
          <input
            type="text"
            value={filtro}
            onChange={(e) => setFiltro(e.target.value)}
            placeholder="Ex.: beam ou 24"
            className={classeInput}
          />
        </label>

        <div className="flex flex-wrap items-end gap-2">
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
            Mesmo preço para os {visiveis.length} visíveis
            <input
              type="number"
              min="0"
              step="1"
              value={precoTodos}
              onChange={(e) => setPrecoTodos(e.target.value)}
              className={classeInput + ' w-40'}
            />
          </label>
          <button
            type="button"
            onClick={aplicarATodos}
            disabled={precoTodos === '' || visiveis.length === 0}
            className="rounded-lg border border-slate-300 px-4 py-2.5 font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
          >
            Aplicar
          </button>
          <button
            type="button"
            onClick={salvar}
            disabled={isLoading || alteradas.length === 0}
            className="rounded-lg bg-red-600 px-5 py-2.5 font-bold text-white hover:bg-red-500 disabled:opacity-50"
          >
            {isLoading ? 'Salvando...' : `Salvar alterações (${alteradas.length})`}
          </button>
        </div>
      </div>

      <MensagemAdmin mensagem={mensagem} />

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500">
              <th className="py-2 pr-3">TM</th>
              <th className="py-2 pr-3">Golpe</th>
              <th className="py-2">Preço (₽)</th>
            </tr>
          </thead>
          <tbody>
            {visiveis.map((l) => (
              <tr
                key={l.tm}
                className={'border-b border-slate-100 ' + (l.preco !== original[l.tm] ? 'bg-yellow-50' : '')}
              >
                <td className="py-1.5 pr-3 font-bold">{rotuloTm(l.tm)}</td>
                <td className="py-1.5 pr-3">{l.nome}</td>
                <td className="py-1.5">
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={l.preco}
                    onChange={(e) => mudar(l.tm, e.target.value)}
                    className={classeInput + ' w-32 py-1'}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}