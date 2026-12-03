'use client'

import { useState } from 'react'
import { salvarConfig } from '@/app/actions/admin'
import MensagemAdmin from '@/components/admin/MensagemAdmin'

export default function FormularioConfig({ grupos }) {
  const [valores, setValores] = useState(() =>
    Object.fromEntries(grupos.flatMap((g) => g.itens.map((i) => [i.key, String(i.value)])))
  )
  const [isLoading, setIsLoading] = useState(false)
  const [mensagem, setMensagem] = useState(null)

  function mudar(chave, valor) {
    setMensagem(null)
    setValores((atual) => ({ ...atual, [chave]: valor }))
  }

  async function salvar() {
    setMensagem(null)
    setIsLoading(true)
    try {
      const resultado = await salvarConfig(valores)
      setMensagem(
        resultado?.erro
          ? { tipo: 'erro', texto: resultado.erro }
          : { tipo: 'ok', texto: 'Configurações salvas!' }
      )
    } catch {
      setMensagem({ tipo: 'erro', texto: 'Falha de conexão. Tente novamente.' })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {grupos.map((grupo) => (
        <fieldset
          key={grupo.nome}
          className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
        >
          <legend className="px-2 text-lg font-extrabold text-red-600">{grupo.nome}</legend>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {grupo.itens.map((item) => (
              <label key={item.key} className="flex flex-col gap-1 text-sm font-medium text-slate-700">
                {item.label}
                <input
                  type="number"
                  step="any"
                  value={valores[item.key]}
                  onChange={(e) => mudar(item.key, e.target.value)}
                  className="rounded-md border border-slate-300 px-3 py-2 text-base font-normal focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-200"
                />
                <code className="text-xs font-normal text-slate-400">{item.key}</code>
              </label>
            ))}
          </div>
        </fieldset>
      ))}

      <MensagemAdmin mensagem={mensagem} />

      <div>
        <button
          type="button"
          onClick={salvar}
          disabled={isLoading}
          className="rounded-lg bg-red-600 px-6 py-3 font-bold text-white hover:bg-red-500 disabled:opacity-60"
        >
          {isLoading ? 'Salvando...' : 'Salvar configurações'}
        </button>
      </div>
    </div>
  )
}