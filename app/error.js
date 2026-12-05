'use client'

import Link from 'next/link'
import { useEffect } from 'react'

export default function Erro({ error, reset }) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <section className="flex flex-col items-center gap-4 py-16 text-center">
      <h1 className="text-3xl font-extrabold text-red-600">Algo deu errado</h1>
      <p className="max-w-md text-slate-600">
        Não foi possível carregar esta página. Pode ser uma falha temporária da PokéAPI ou do
        banco de dados.
      </p>
      {error?.digest && <p className="text-xs text-slate-400">Código: {error.digest}</p>}
      <div className="flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="rounded-lg bg-red-600 px-5 py-3 font-bold text-white hover:bg-red-500"
        >
          Tentar de novo
        </button>
        <Link
          href="/"
          className="rounded-lg border border-slate-300 px-5 py-3 font-medium text-slate-700 hover:bg-slate-100"
        >
          Início
        </Link>
      </div>
    </section>
  )
}