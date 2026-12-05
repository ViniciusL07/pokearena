'use client'

import Image from 'next/image'
import { useState } from 'react'
import { definirMembros, renomearTime } from '@/app/actions/times'
import { urlSprite } from '@/lib/pokemon'

const MAX_MEMBROS = 6

export default function EditorTime({
  timeId,
  nomeInicial,
  pokemon,
  membrosIniciais,
  sinergiaInicial = 0,
  perdaPorTroca = 0,
}) {
  const [nome, setNome] = useState(nomeInicial)
  const [membros, setMembros] = useState(membrosIniciais)
  const [salvos, setSalvos] = useState(membrosIniciais)
  const [sinergia, setSinergia] = useState(sinergiaInicial)
  const [isLoading, setIsLoading] = useState(false)
  const [mensagem, setMensagem] = useState(null)

  const porId = Object.fromEntries(pokemon.map((p) => [p.id, p]))
  const disponiveis = pokemon.filter((p) => !membros.includes(p.id))
  const cheio = membros.length >= MAX_MEMBROS

  // Pokémon do último time salvo que saíram da formação (reordenar ou só adicionar não custa nada).
  const removidos = salvos.filter((m) => !membros.includes(m)).length
  const perda = Math.min(sinergia, removidos * perdaPorTroca)
  const vaiPerder = perda > 0
  const sinergiaDepois = Math.round((sinergia - perda) * 100) / 100

  function adicionar(id) {
    setMensagem(null)
    if (!cheio) setMembros((atual) => [...atual, id])
  }

  function remover(id) {
    setMensagem(null)
    setMembros((atual) => atual.filter((m) => m !== id))
  }

  function mover(indice, delta) {
    setMensagem(null)
    setMembros((atual) => {
      const destino = indice + delta
      if (destino < 0 || destino >= atual.length) return atual
      const copia = [...atual]
      ;[copia[indice], copia[destino]] = [copia[destino], copia[indice]]
      return copia
    })
  }

  async function executar(acao, textoOk) {
    setMensagem(null)
    setIsLoading(true)
    try {
      const resultado = await acao()
      setMensagem(
        resultado?.erro
          ? { tipo: 'erro', texto: resultado.erro }
          : { tipo: 'ok', texto: textoOk }
      )
    } catch {
      setMensagem({ tipo: 'erro', texto: 'Falha de conexão. Tente novamente.' })
    } finally {
      setIsLoading(false)
    }
  }

  async function salvarTime() {
    if (
      vaiPerder &&
      !window.confirm(
        `Este time tem ${sinergia} de sinergia. Salvando assim ela cai ${perda} e fica em ${sinergiaDepois}. Salvar mesmo assim?`
      )
    ) {
      return
    }

    setMensagem(null)
    setIsLoading(true)
    try {
      const r = await definirMembros(timeId, membros)
      if (r?.erro) {
        setMensagem({ tipo: 'erro', texto: r.erro })
      } else {
        setSalvos(membros)
        if (typeof r.sinergia === 'number') setSinergia(r.sinergia)
        setMensagem({
          tipo: 'ok',
          texto:
            r.perdeu > 0
              ? `Time salvo! A sinergia caiu ${r.perdeu} e agora é ${r.sinergia}.`
              : 'Time salvo!',
        })
      }
    } catch {
      setMensagem({ tipo: 'erro', texto: 'Falha de conexão. Tente novamente.' })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-end">
        <label className="flex flex-1 flex-col gap-1 text-sm font-medium text-slate-700">
          Nome do time
          <input
            type="text"
            value={nome}
            maxLength={40}
            onChange={(e) => setNome(e.target.value)}
            className="rounded-md border border-slate-300 px-3 py-2 text-base font-normal focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-200"
          />
        </label>
        <button
          type="button"
          disabled={isLoading}
          onClick={() => executar(() => renomearTime(timeId, nome), 'Nome atualizado!')}
          className="rounded-lg border border-slate-300 px-4 py-2.5 font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-60"
        >
          Renomear
        </button>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="mb-3 text-lg font-extrabold text-slate-800">
          Formação ({membros.length}/{MAX_MEMBROS})
        </h2>

        {sinergia > 0 && (
          <p
            className={
              'mb-3 rounded-md px-3 py-2 text-sm ' +
              (vaiPerder ? 'bg-yellow-50 text-yellow-900' : 'bg-pink-50 text-pink-800')
            }
          >
            {vaiPerder
              ? `Atenção: este time tem ${sinergia} de sinergia. Com esta formação ela cai ${perda} e fica em ${sinergiaDepois} (−${perdaPorTroca} por Pokémon removido ou trocado).`
              : `Sinergia do time: ${sinergia}. Cada Pokémon removido ou trocado tira ${perdaPorTroca} (reordenar e só adicionar não custam nada).`}
          </p>
        )}

        {membros.length === 0 ? (
          <p className="text-sm text-slate-500">Adicione Pokémon da lista abaixo.</p>
        ) : (
          <ol className="flex flex-col gap-2">
            {membros.map((id, i) => {
              const p = porId[id]
              if (!p) return null
              return (
                <li key={id} className="flex items-center gap-3 rounded-lg bg-slate-50 p-2">
                  <span className="w-5 text-center text-sm font-bold text-slate-400">{i + 1}</span>
                  <Image src={urlSprite(p.pokemonId)} alt={p.nome} width={48} height={48} />
                  <span className="flex-1 text-sm font-bold">
                    {p.nome} <span className="font-normal text-slate-500">Nv. {p.nivel}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => mover(i, -1)}
                    disabled={i === 0}
                    aria-label="Mover para cima"
                    className="rounded px-2 py-1 text-slate-600 hover:bg-slate-200 disabled:opacity-30"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    onClick={() => mover(i, 1)}
                    disabled={i === membros.length - 1}
                    aria-label="Mover para baixo"
                    className="rounded px-2 py-1 text-slate-600 hover:bg-slate-200 disabled:opacity-30"
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    onClick={() => remover(id)}
                    aria-label="Remover do time"
                    className="rounded px-2 py-1 text-red-600 hover:bg-red-100"
                  >
                    ✕
                  </button>
                </li>
              )
            })}
          </ol>
        )}

        {mensagem && (
          <p
            role="alert"
            className={
              'mt-3 rounded-md px-3 py-2 text-sm ' +
              (mensagem.tipo === 'ok' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700')
            }
          >
            {mensagem.texto}
          </p>
        )}

        <button
          type="button"
          disabled={isLoading}
          onClick={salvarTime}
          className="mt-4 rounded-lg bg-red-600 px-5 py-2.5 font-bold text-white hover:bg-red-500 disabled:opacity-60"
        >
          {isLoading ? 'Salvando...' : 'Salvar time'}
        </button>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="mb-3 text-lg font-extrabold text-slate-800">Seus Pokémon</h2>
        {disponiveis.length === 0 ? (
          <p className="text-sm text-slate-500">Todos os seus Pokémon já estão neste time.</p>
        ) : (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
            {disponiveis.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => adicionar(p.id)}
                disabled={cheio}
                className="flex flex-col items-center rounded-lg border border-slate-200 p-2 text-center transition hover:border-red-400 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Image src={urlSprite(p.pokemonId)} alt={p.nome} width={64} height={64} />
                <span className="text-xs font-bold">{p.nome}</span>
                <span className="text-xs text-slate-500">Nv. {p.nivel}</span>
                <span className="mt-1 text-xs font-bold text-red-600">＋ Adicionar</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}