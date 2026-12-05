'use client'

import Link from 'next/link'
import { memo, useCallback, useState } from 'react'
import { comprarTutor } from '@/app/actions/loja'
import EtiquetaTipo from '@/components/EtiquetaTipo'
import { efeitosDoGolpe } from '@/lib/golpes'

const CATEGORIAS = { physical: 'Físico', special: 'Especial', status: 'Status' }

const CartaoTutor = memo(function CartaoTutor({
  tutor,
  possui,
  dinheiro,
  especies,
  insignias,
  desabilitado,
  aoComprar,
}) {
  const faltaEspecies = especies < tutor.minEspecies
  const faltaInsignias = insignias < tutor.minInsignias
  const bloqueado = faltaEspecies || faltaInsignias
  const semDinheiro = tutor.preco > dinheiro
  const efeitos = efeitosDoGolpe(tutor)

  return (
    <div
      className={
        'flex flex-col gap-2 rounded-xl border p-4 shadow-sm ' +
        (possui ? 'border-green-300 bg-green-50' : 'border-slate-200 bg-white')
      }
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-extrabold text-slate-800">{tutor.nome}</h3>
        <EtiquetaTipo tipo={tutor.tipo} />
      </div>
      <p className="text-sm text-slate-600">
        {CATEGORIAS[tutor.categoria] ?? tutor.categoria} ·{' '}
        {tutor.poder != null ? `Poder ${tutor.poder}` : 'Status'}
        {efeitos && <span className="block text-xs text-slate-500">{efeitos}</span>}
      </p>
      <ul className="text-xs">
        <li className={faltaEspecies ? 'text-red-700' : 'text-green-700'}>
          {faltaEspecies ? '✗' : '✓'} {tutor.minEspecies} espécies na Pokédex (você tem {especies})
        </li>
        <li className={faltaInsignias ? 'text-red-700' : 'text-green-700'}>
          {faltaInsignias ? '✗' : '✓'} {tutor.minInsignias} insígnias (você tem {insignias})
        </li>
      </ul>
      {possui ? (
        <p className="text-sm font-bold text-green-700">✓ Você já tem este golpe</p>
      ) : (
        <>
          <button
            type="button"
            disabled={desabilitado || bloqueado || semDinheiro}
            onClick={() => aoComprar(tutor.chave)}
            className="rounded-lg bg-red-600 px-4 py-1.5 text-sm font-bold text-white hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {bloqueado ? 'Bloqueado' : `Comprar (₽ ${tutor.preco.toLocaleString('pt-BR')})`}
          </button>
          {!bloqueado && semDinheiro && <p className="text-xs text-red-700">Dinheiro insuficiente.</p>}
        </>
      )}
    </div>
  )
})

export default function LojaTutores({
  tutores,
  dinheiroInicial,
  possuidosIniciais,
  especies,
  insignias,
  bloqueada,
}) {
  const [dinheiro, setDinheiro] = useState(dinheiroInicial)
  const [possuidos, setPossuidos] = useState(() => new Set(possuidosIniciais))
  const [isLoading, setIsLoading] = useState(false)
  const [mensagem, setMensagem] = useState(null)

  const comprar = useCallback(async (chave) => {
    setMensagem(null)
    setIsLoading(true)
    try {
      const r = await comprarTutor(chave)
      if (r?.erro) {
        setMensagem({ tipo: 'erro', texto: r.erro })
      } else {
        setDinheiro(r.dinheiro)
        setPossuidos((atual) => new Set(atual).add(chave))
        setMensagem({ tipo: 'ok', texto: `Golpe aprendido! Você gastou ₽ ${r.gasto.toLocaleString('pt-BR')}.` })
        window.dispatchEvent(new Event('pokearena:perfil'))
      }
    } catch {
      setMensagem({ tipo: 'erro', texto: 'Falha de conexão. Tente novamente.' })
    } finally {
      setIsLoading(false)
    }
  }, [])

  return (
    <div className="flex flex-col gap-4">
      <p className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm text-slate-600 shadow-sm">
        Seu dinheiro: <strong>₽ {Number(dinheiro).toLocaleString('pt-BR')}</strong> · Golpes:{' '}
        <strong>
          {possuidos.size}/{tutores.length}
        </strong>
      </p>

      {bloqueada && (
        <p className="rounded-md bg-yellow-50 px-3 py-2 text-sm text-yellow-900">
          A loja só abre fora de uma run. Termine a run atual em{' '}
          <Link href="/run" className="font-bold underline">
            /run
          </Link>
          .
        </p>
      )}

      {mensagem && (
        <p
          role="alert"
          className={
            'rounded-md px-3 py-2 text-sm ' +
            (mensagem.tipo === 'ok' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700')
          }
        >
          {mensagem.texto}
        </p>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {tutores.map((t) => (
          <CartaoTutor
            key={t.chave}
            tutor={t}
            possui={possuidos.has(t.chave)}
            dinheiro={dinheiro}
            especies={especies}
            insignias={insignias}
            desabilitado={isLoading || bloqueada}
            aoComprar={comprar}
          />
        ))}
      </div>
    </div>
  )
}