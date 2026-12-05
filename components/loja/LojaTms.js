'use client'

import Link from 'next/link'
import { memo, useCallback, useMemo, useState } from 'react'
import { comprarTm } from '@/app/actions/loja'
import EtiquetaTipo from '@/components/EtiquetaTipo'
import { efeitosDoGolpe } from '@/lib/golpes'
import { TIPOS } from '@/lib/tipos'

const CATEGORIAS = { physical: 'Físico', special: 'Especial', status: 'Status' }
const rotuloTm = (n) => 'TM' + String(n).padStart(2, '0')

const CartaoTm = memo(function CartaoTm({ tm, possui, dinheiro, desabilitado, aoComprar }) {
  const semDinheiro = tm.preco > dinheiro
  const efeitos = efeitosDoGolpe(tm)

  return (
    <div
      className={
        'flex flex-col gap-2 rounded-xl border p-4 shadow-sm ' +
        (possui ? 'border-green-300 bg-green-50' : 'border-slate-200 bg-white')
      }
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs font-bold text-slate-400">{rotuloTm(tm.tm)}</p>
          <h3 className="font-extrabold text-slate-800">{tm.nome}</h3>
        </div>
        <EtiquetaTipo tipo={tm.tipo} />
      </div>
      <p className="text-sm text-slate-600">
        {CATEGORIAS[tm.categoria] ?? tm.categoria} · Poder {tm.poder}
        {efeitos && <span className="block text-xs text-slate-500">{efeitos}</span>}
      </p>
      {possui ? (
        <p className="text-sm font-bold text-green-700">✓ Você já tem esta TM</p>
      ) : (
        <>
          <button
            type="button"
            disabled={desabilitado || semDinheiro}
            onClick={() => aoComprar(tm.tm)}
            className="rounded-lg bg-red-600 px-4 py-1.5 text-sm font-bold text-white hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Comprar (₽ {tm.preco.toLocaleString('pt-BR')})
          </button>
          {semDinheiro && <p className="text-xs text-red-700">Dinheiro insuficiente.</p>}
        </>
      )}
    </div>
  )
})

export default function LojaTms({ tms, dinheiroInicial, possuidasIniciais, bloqueada }) {
  const [dinheiro, setDinheiro] = useState(dinheiroInicial)
  const [possuidas, setPossuidas] = useState(() => new Set(possuidasIniciais))
  const [busca, setBusca] = useState('')
  const [tipo, setTipo] = useState('')
  const [ocultar, setOcultar] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [mensagem, setMensagem] = useState(null)

  const comprar = useCallback(async (numero) => {
    setMensagem(null)
    setIsLoading(true)
    try {
      const r = await comprarTm(numero)
      if (r?.erro) {
        setMensagem({ tipo: 'erro', texto: r.erro })
      } else {
        setDinheiro(r.dinheiro)
        setPossuidas((atual) => new Set(atual).add(numero))
        setMensagem({
          tipo: 'ok',
          texto: `${rotuloTm(numero)} comprada! Você gastou ₽ ${r.gasto.toLocaleString('pt-BR')}.`,
        })
        window.dispatchEvent(new Event('pokearena:perfil'))
      }
    } catch {
      setMensagem({ tipo: 'erro', texto: 'Falha de conexão. Tente novamente.' })
    } finally {
      setIsLoading(false)
    }
  }, [])

  const termo = busca.trim().toLowerCase()
  const visiveis = useMemo(
    () =>
      tms.filter((t) => {
        if (tipo && t.tipo !== tipo) return false
        if (ocultar && possuidas.has(t.tm)) return false
        if (!termo) return true
        return (
          t.nome.toLowerCase().includes(termo) ||
          rotuloTm(t.tm).toLowerCase() === termo ||
          String(t.tm) === termo
        )
      }),
    [tms, tipo, ocultar, termo, possuidas]
  )

  const classeCampo =
    'rounded-md border border-slate-300 px-3 py-2 text-base font-normal focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-200'

  return (
    <div className="flex flex-col gap-4">
      <p className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm text-slate-600 shadow-sm">
        Seu dinheiro: <strong>₽ {Number(dinheiro).toLocaleString('pt-BR')}</strong> · TMs:{' '}
        <strong>
          {possuidas.size}/{tms.length}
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

      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-end">
        <label className="flex flex-1 flex-col gap-1 text-sm font-medium text-slate-700">
          Buscar (nome ou número)
          <input
            type="text"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Ex.: thunder ou 24"
            className={classeCampo}
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium text-slate-700 sm:w-48">
          Tipo
          <select value={tipo} onChange={(e) => setTipo(e.target.value)} className={classeCampo}>
            <option value="">Todos</option>
            {TIPOS.map((t) => (
              <option key={t.valor} value={t.valor}>
                {t.rotulo}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-2 pb-2 text-sm text-slate-700">
          <input type="checkbox" checked={ocultar} onChange={(e) => setOcultar(e.target.checked)} />
          Ocultar já compradas
        </label>
      </div>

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

      {visiveis.length === 0 ? (
        <p className="rounded-md bg-slate-100 px-4 py-6 text-center text-slate-600">
          Nenhuma TM encontrada com esses filtros.
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {visiveis.map((t) => (
            <CartaoTm
              key={t.tm}
              tm={t}
              possui={possuidas.has(t.tm)}
              dinheiro={dinheiro}
              desabilitado={isLoading || bloqueada}
              aoComprar={comprar}
            />
          ))}
        </div>
      )}
    </div>
  )
}