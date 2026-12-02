'use client'

import { useState } from 'react'
import { excluirTime } from '@/app/actions/times'

export default function BotaoExcluirTime({ timeId, nome }) {
  const [isLoading, setIsLoading] = useState(false)
  const [erro, setErro] = useState('')

  async function excluir() {
    if (!window.confirm(`Excluir o time "${nome}"? Os Pokémon não serão apagados.`)) return
    setErro('')
    setIsLoading(true)
    try {
      const resultado = await excluirTime(timeId)
      if (resultado?.erro) setErro(resultado.erro)
    } catch {
      setErro('Falha de conexão. Tente novamente.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={excluir}
        disabled={isLoading}
        className="rounded-md border border-red-300 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-60"
      >
        {isLoading ? 'Excluindo...' : 'Excluir'}
      </button>
      {erro && <p className="mt-1 text-xs text-red-700">{erro}</p>}
    </div>
  )
}