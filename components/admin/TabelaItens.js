'use client'

import { useState } from 'react'
import { salvarItem } from '@/app/actions/admin'
import MensagemAdmin from '@/components/admin/MensagemAdmin'

const DESCRICAO_VALOR = {
  ball: 'Multiplicador de captura',
  candy: '% extra de XP',
}

function LinhaItem({ item }) {
  const [preco, setPreco] = useState(String(item.price))
  const [valor, setValor] = useState(String(item.value))
  const [isLoading, setIsLoading] = useState(false)
  const [mensagem, setMensagem] = useState(null)

  async function salvar() {
    setMensagem(null)
    setIsLoading(true)
    try {
      const resultado = await salvarItem(item.key, preco, valor)
      setMensagem(
        resultado?.erro
          ? { tipo: 'erro', texto: resultado.erro }
          : { tipo: 'ok', texto: 'Salvo!' }
      )
    } catch {
      setMensagem({ tipo: 'erro', texto: 'Falha de conexão.' })
    } finally {
      setIsLoading(false)
    }
  }

  const classeInput =
    'w-28 rounded-md border border-slate-300 px-2 py-1.5 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-200'

  return (
    <tr className="border-b border-slate-100 align-top">
      <td className="py-3 pr-3">
        <p className="font-bold text-slate-800">{item.name}</p>
        <code className="text-xs text-slate-400">{item.key}</code>
      </td>
      <td className="py-3 pr-3">
        <input
          type="number"
          min="0"
          step="1"
          value={preco}
          onChange={(e) => setPreco(e.target.value)}
          className={classeInput}
        />
      </td>
      <td className="py-3 pr-3">
        <input
          type="number"
          step="any"
          value={valor}
          onChange={(e) => setValor(e.target.value)}
          className={classeInput}
        />
        <p className="mt-1 text-xs text-slate-500">{DESCRICAO_VALOR[item.kind] ?? 'Valor'}</p>
      </td>
      <td className="py-3">
        <button
          type="button"
          onClick={salvar}
          disabled={isLoading}
          className="rounded-md bg-red-600 px-3 py-1.5 text-sm font-bold text-white hover:bg-red-500 disabled:opacity-60"
        >
          {isLoading ? '...' : 'Salvar'}
        </button>
        <div className="mt-2">
          <MensagemAdmin mensagem={mensagem} />
        </div>
      </td>
    </tr>
  )
}

export default function TabelaItens({ itens }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-slate-500">
            <th className="py-2 pr-3">Item</th>
            <th className="py-2 pr-3">Preço (₽)</th>
            <th className="py-2 pr-3">Valor</th>
            <th className="py-2" />
          </tr>
        </thead>
        <tbody>
          {itens.map((item) => (
            <LinhaItem key={item.key} item={item} />
          ))}
        </tbody>
      </table>
    </div>
  )
}