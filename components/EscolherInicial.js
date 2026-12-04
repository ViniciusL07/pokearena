'use client'

import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { useState } from 'react'
import EtiquetaTipo from '@/components/EtiquetaTipo'
import { escolherInicial } from '@/app/actions/pokemon'

const INICIAIS = [
  { id: 1, nome: 'Bulbasaur', tipos: ['grass', 'poison'] },
  { id: 4, nome: 'Charmander', tipos: ['fire'] },
  { id: 7, nome: 'Squirtle', tipos: ['water'] },
]

function arte(id) {
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`
}

export default function EscolherInicial({ nivelInicial }) {
  const router = useRouter()
  const [selecionado, setSelecionado] = useState(null)
  const [erro, setErro] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  async function confirmar() {
    if (!selecionado) return
    setErro('')
    setIsLoading(true)
    try {
      const resultado = await escolherInicial(selecionado.id)
      if (resultado?.erro) {
        setErro(resultado.erro)
        setIsLoading(false)
        return
      }
      // Sucesso: o botão continua desabilitado enquanto navega.
      router.push('/meus-pokemon')
      router.refresh()
    } catch {
      setErro('Falha de conexão. Tente novamente.')
      setIsLoading(false)
    }
  }

  return (
    <section className="flex flex-col items-center gap-6 text-center">
      <div>
        <h1 className="text-3xl font-extrabold text-red-600">Escolha seu inicial</h1>
        <p className="mt-1 text-slate-600">
          Ele começa no nível {nivelInicial}. Os outros dois ficam bloqueados até você
          capturá-los.
        </p>
      </div>

      <div className="grid w-full gap-4 sm:grid-cols-3">
        {INICIAIS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setSelecionado(p)}
            disabled={isLoading}
            className={
              'flex flex-col items-center gap-2 rounded-xl border-2 bg-white p-4 shadow-sm transition hover:-translate-y-1 ' +
              (selecionado?.id === p.id
                ? 'border-red-500 ring-2 ring-red-200'
                : 'border-slate-200')
            }
          >
            <Image src={arte(p.id)} alt={p.nome} width={160} height={160} priority />
            <span className="text-xl font-extrabold">{p.nome}</span>
            <div className="flex gap-1">
              {p.tipos.map((t) => (
                <EtiquetaTipo key={t} tipo={t} />
              ))}
            </div>
          </button>
        ))}
      </div>

      {erro && (
        <p role="alert" className="rounded-md bg-red-50 px-4 py-2 text-sm text-red-700">
          {erro}
        </p>
      )}

      <button
        type="button"
        onClick={confirmar}
        disabled={!selecionado || isLoading}
        className="rounded-lg bg-red-600 px-6 py-3 font-bold text-white hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isLoading
          ? 'Criando...'
          : selecionado
            ? `Escolher ${selecionado.nome}`
            : 'Selecione um Pokémon'}
      </button>
    </section>
  )
}