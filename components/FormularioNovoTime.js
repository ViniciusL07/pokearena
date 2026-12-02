'use client'

import { useState } from 'react'
import { criarTime } from '@/app/actions/times'

export default function FormularioNovoTime() {
  const [nome, setNome] = useState('')
  const [erro, setErro] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  async function enviar(formData) {
    setErro('')
    setIsLoading(true)
    try {
      // Em caso de sucesso a action redireciona para /times/[id].
      const resultado = await criarTime(formData)
      if (resultado?.erro) setErro(resultado.erro)
    } catch {
      setErro('Falha de conexão. Tente novamente.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <form
      action={enviar}
      className="mb-6 flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-end"
    >
      <label className="flex flex-1 flex-col gap-1 text-sm font-medium text-slate-700">
        Novo time
        <input
          name="nome"
          type="text"
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          maxLength={40}
          required
          placeholder="Nome do time (até 40 caracteres)"
          className="rounded-md border border-slate-300 px-3 py-2 text-base font-normal focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-200"
        />
      </label>
      <button
        type="submit"
        disabled={isLoading}
        className="rounded-lg bg-red-600 px-5 py-2.5 font-bold text-white hover:bg-red-500 disabled:opacity-60"
      >
        {isLoading ? 'Criando...' : 'Criar time'}
      </button>
      {erro && (
        <p role="alert" className="text-sm text-red-700 sm:basis-full">
          {erro}
        </p>
      )}
    </form>
  )
}