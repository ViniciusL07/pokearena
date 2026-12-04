'use client'

import Link from 'next/link'
import { memo, useCallback, useState } from 'react'
import { comprarItem } from '@/app/actions/loja'

function descricao(item) {
  return item.tipo === 'ball'
    ? `Multiplicador de captura ×${item.valor.toLocaleString('pt-BR')}`
    : `+${item.valor.toLocaleString('pt-BR')}% de XP em toda a run`
}

const CartaoItem = memo(function CartaoItem({ item, quantidade, dinheiro, desabilitado, aoComprar }) {
  const [qtd, setQtd] = useState('1')
  const n = Number(qtd)
  const valida = Number.isInteger(n) && n >= 1
  const total = valida ? item.preco * n : 0
  const semDinheiro = valida && total > dinheiro

  return (
    <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="font-extrabold text-slate-800">{item.nome}</h3>
          <p className="text-xs text-slate-500">{descricao(item)}</p>
        </div>
        <span className="rounded-full bg-yellow-400 px-3 py-1 text-sm font-bold text-red-800">
          ₽ {item.preco.toLocaleString('pt-BR')}
        </span>
      </div>
      <p className="text-sm text-slate-600">
        Você tem: <strong>{quantidade}</strong>
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="number"
          min="1"
          step="1"
          value={qtd}
          onChange={(e) => setQtd(e.target.value)}
          className="w-20 rounded-md border border-slate-300 px-2 py-1.5 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-200"
        />
        <button
          type="button"
          disabled={desabilitado || !valida || semDinheiro}
          onClick={() => aoComprar(item.key, n)}
          className="rounded-lg bg-red-600 px-4 py-1.5 text-sm font-bold text-white hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Comprar{valida ? ` (₽ ${total.toLocaleString('pt-BR')})` : ''}
        </button>
      </div>
      {semDinheiro && <p className="text-xs text-red-700">Dinheiro insuficiente.</p>}
    </div>
  )
})

export default function Loja({ itens, dinheiroInicial, quantidadesIniciais, bloqueada }) {
  const [dinheiro, setDinheiro] = useState(dinheiroInicial)
  const [quantidades, setQuantidades] = useState(quantidadesIniciais)
  const [isLoading, setIsLoading] = useState(false)
  const [mensagem, setMensagem] = useState(null)

  const comprar = useCallback(async (chave, quantidade) => {
    setMensagem(null)
    setIsLoading(true)
    try {
      const r = await comprarItem(chave, quantidade)
      if (r?.erro) {
        setMensagem({ tipo: 'erro', texto: r.erro })
      } else {
        setDinheiro(r.dinheiro)
        setQuantidades((atual) => ({ ...atual, [chave]: r.quantidade }))
        setMensagem({ tipo: 'ok', texto: `Compra feita! Você gastou ₽ ${r.gasto.toLocaleString('pt-BR')}.` })
        window.dispatchEvent(new Event('pokearena:perfil'))
      }
    } catch {
      setMensagem({ tipo: 'erro', texto: 'Falha de conexão. Tente novamente.' })
    } finally {
      setIsLoading(false)
    }
  }, [])

  const secoes = [
    { titulo: 'Bolas', tipo: 'ball' },
    { titulo: 'Doces', tipo: 'candy' },
  ]

  return (
    <div className="flex flex-col gap-5">
      <p className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm text-slate-600 shadow-sm">
        Seu dinheiro: <strong>₽ {Number(dinheiro).toLocaleString('pt-BR')}</strong>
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

      {secoes.map((s) => (
        <section key={s.tipo}>
          <h2 className="mb-2 text-lg font-extrabold text-slate-800">{s.titulo}</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {itens
              .filter((i) => i.tipo === s.tipo)
              .map((i) => (
                <CartaoItem
                  key={i.key}
                  item={i}
                  quantidade={quantidades[i.key] ?? 0}
                  dinheiro={dinheiro}
                  desabilitado={isLoading || bloqueada}
                  aoComprar={comprar}
                />
              ))}
          </div>
        </section>
      ))}
    </div>
  )
}