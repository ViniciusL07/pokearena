'use client'

import Image from 'next/image'
import Link from 'next/link'
import { memo, useCallback, useEffect, useRef, useState } from 'react'
import EtiquetaTipo from '@/components/EtiquetaTipo'
import { nomeBonito, urlSprite } from '@/lib/pokemon'
import { TIPOS } from '@/lib/tipos'

// Formulário isolado: só redesenha se suas props mudarem.
const FormularioBusca = memo(function FormularioBusca({ aoBuscar, isLoading }) {
  const [nome, setNome] = useState('')
  const [tipo, setTipo] = useState('')

  function enviar(evento) {
    evento.preventDefault()
    aoBuscar({ nome, tipo })
  }

  function limpar() {
    setNome('')
    setTipo('')
    aoBuscar({ nome: '', tipo: '' })
  }

  return (
    <form
      onSubmit={enviar}
      className="mb-6 flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-end"
    >
      <label className="flex flex-1 flex-col gap-1 text-sm font-medium text-slate-700">
        Nome ou número
        <input
          type="text"
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          placeholder="Ex.: pikachu ou 25"
          className="rounded-md border border-slate-300 px-3 py-2 text-base font-normal focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-200"
        />
      </label>

      <label className="flex flex-col gap-1 text-sm font-medium text-slate-700 sm:w-56">
        Tipo
        <select
          value={tipo}
          onChange={(e) => setTipo(e.target.value)}
          className="rounded-md border border-slate-300 px-3 py-2 text-base font-normal focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-200"
        >
          <option value="">Todos os tipos</option>
          {TIPOS.map((t) => (
            <option key={t.valor} value={t.valor}>
              {t.rotulo}
            </option>
          ))}
        </select>
      </label>

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={isLoading}
          className="rounded-lg bg-red-600 px-5 py-2.5 font-bold text-white hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isLoading ? 'Buscando...' : 'Buscar'}
        </button>
        <button
          type="button"
          onClick={limpar}
          disabled={isLoading}
          className="rounded-lg border border-slate-300 px-4 py-2.5 font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-60"
        >
          Limpar
        </button>
      </div>
    </form>
  )
})

function ItemResultado({ id, nome, tipos }) {
  return (
    <Link
      href={`/pokemon/${id}?de=buscar`}
      className="flex flex-col items-center gap-1 rounded-xl border border-slate-200 bg-white p-3 text-center shadow-sm transition hover:-translate-y-1 hover:border-red-400 hover:shadow-md"
    >
      <Image src={urlSprite(id)} alt={nomeBonito(nome)} width={96} height={96} />
      <span className="text-xs text-slate-400">#{String(id).padStart(3, '0')}</span>
      <span className="text-sm font-bold text-slate-800">{nomeBonito(nome)}</span>
      <div className="flex flex-wrap justify-center gap-1">
        {tipos.map((t) => (
          <EtiquetaTipo key={t} tipo={t} />
        ))}
      </div>
    </Link>
  )
}

export default function BuscadorPokemon() {
  const [resultados, setResultados] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [erro, setErro] = useState('')
  const controlador = useRef(null)

  const buscar = useCallback(async ({ nome, tipo }) => {
    // Cancela a busca anterior, se ainda estiver em andamento.
    controlador.current?.abort()
    const atual = new AbortController()
    controlador.current = atual

    setIsLoading(true)
    setErro('')

    try {
      const parametros = new URLSearchParams()
      if (nome.trim()) parametros.set('nome', nome.trim())
      if (tipo) parametros.set('tipo', tipo)

      const resp = await fetch(`/api/pokemon?${parametros.toString()}`, {
        signal: atual.signal,
      })
      const json = await resp.json()
      if (!resp.ok) throw new Error(json.erro ?? 'Erro na busca.')

      setResultados(json.pokemon)
      setIsLoading(false)
    } catch (e) {
      if (e.name === 'AbortError') return // uma busca mais nova assumiu
      setResultados([])
      setErro(e.message || 'Falha de conexão. Tente novamente.')
      setIsLoading(false)
    }
  }, [])

  // Carrega a lista completa ao abrir a página.
  useEffect(() => {
    buscar({ nome: '', tipo: '' })
    return () => controlador.current?.abort()
  }, [buscar])

  return (
    <div>
      <FormularioBusca aoBuscar={buscar} isLoading={isLoading} />

      {erro && (
        <p role="alert" className="mb-4 rounded-md bg-red-50 px-4 py-3 text-red-700">
          {erro}
        </p>
      )}

      {isLoading ? (
        <p className="py-10 text-center text-slate-500">Carregando Pokémon...</p>
      ) : (
        <>
          {!erro && (
            <p className="mb-4 text-sm text-slate-600">
              {resultados.length} Pokémon encontrados
            </p>
          )}
          {!erro && resultados.length === 0 ? (
            <p className="rounded-md bg-slate-100 px-4 py-6 text-center text-slate-600">
              Nenhum Pokémon encontrado com esses filtros.
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
              {resultados.map((p) => (
                <ItemResultado key={p.id} id={p.id} nome={p.nome} tipos={p.tipos} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}