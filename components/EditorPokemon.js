'use client'

import { useState } from 'react'
import EtiquetaTipo from '@/components/EtiquetaTipo'
import { salvarPersonalizacao } from '@/app/actions/pokemon'
import { efeitosDoGolpe, rotuloTm } from '@/lib/golpes'

const MAX_GOLPES = 4

export default function EditorPokemon({
  ownedId,
  habilidades,
  habilidadeAtual,
  golpes,
  golpesAtuais,
}) {
  const [habilidade, setHabilidade] = useState(
    habilidades.some((h) => h.nome === habilidadeAtual)
      ? habilidadeAtual
      : (habilidades[0]?.nome ?? '')
  )
  const [escolhidos, setEscolhidos] = useState(() =>
    golpesAtuais.filter((chave) => golpes.some((g) => g.chave === chave))
  )
  const [isLoading, setIsLoading] = useState(false)
  const [mensagem, setMensagem] = useState(null)

  function alternar(chave) {
    setMensagem(null)
    setEscolhidos((atual) =>
      atual.includes(chave)
        ? atual.filter((c) => c !== chave)
        : atual.length < MAX_GOLPES
          ? [...atual, chave]
          : atual
    )
  }

  async function salvar() {
    setMensagem(null)
    setIsLoading(true)
    try {
      const resultado = await salvarPersonalizacao(ownedId, habilidade, escolhidos)
      setMensagem(
        resultado?.erro
          ? { tipo: 'erro', texto: resultado.erro }
          : { tipo: 'ok', texto: 'Alterações salvas!' }
      )
    } catch {
      setMensagem({ tipo: 'erro', texto: 'Falha de conexão. Tente novamente.' })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <h2 className="mb-3 text-xl font-extrabold text-slate-800">Personalizar</h2>

      <h3 className="mb-2 text-sm font-bold text-slate-600">
        Habilidade (apenas informativa, sem efeito em batalha)
      </h3>
      <div className="mb-5 flex flex-col gap-2">
        {habilidades.map((h) => (
          <label
            key={h.nome}
            className="flex cursor-pointer items-start gap-2 rounded-lg bg-slate-50 p-2"
          >
            <input
              type="radio"
              name="habilidade"
              checked={habilidade === h.nome}
              onChange={() => setHabilidade(h.nome)}
              className="mt-1"
            />
            <span className="text-sm">
              <strong>{h.nome}</strong>
              {h.oculta && <span className="ml-2 text-xs text-slate-500">(oculta)</span>}
            </span>
          </label>
        ))}
      </div>

      <h3 className="mb-2 text-sm font-bold text-slate-600">
        Golpes ({escolhidos.length}/{MAX_GOLPES})
      </h3>
      {golpes.length === 0 ? (
        <p className="mb-4 text-sm text-slate-500">
          Este Pokémon ainda não aprendeu golpes de dano no nível atual.
        </p>
      ) : (
        <div className="mb-4 grid gap-2 sm:grid-cols-2">
          {golpes.map((g) => {
            const marcado = escolhidos.includes(g.chave)
            const bloqueado = !marcado && escolhidos.length >= MAX_GOLPES
            return (
              <label
                key={g.chave}
                className={
                  'flex items-center gap-2 rounded-lg border p-2 text-sm ' +
                  (marcado ? 'border-red-400 bg-red-50' : 'border-slate-200') +
                  (bloqueado ? ' opacity-50' : ' cursor-pointer')
                }
              >
                <input
                  type="checkbox"
                  checked={marcado}
                  disabled={bloqueado}
                  onChange={() => alternar(g.chave)}
                />
                <span className="flex-1 font-medium">
                  {g.nome}
                  {(g.tm || g.tutor) && (
                    <span className="ml-1 rounded bg-slate-200 px-1 text-xs">
                      {g.tm ? rotuloTm(g.tm) : 'Tutor'}
                    </span>
                  )}
                  {efeitosDoGolpe(g) && (
                    <span className="block text-xs font-normal text-slate-500">
                      {efeitosDoGolpe(g)}
                    </span>
                  )}
                </span>
                <EtiquetaTipo tipo={g.tipo} />
                <span className="w-14 text-right text-xs text-slate-500">{g.poder != null ? `Poder ${g.poder}` : 'Status'}</span>
              </label>
            )
          })}
        </div>
      )}

      {mensagem && (
        <p
          role="alert"
          className={
            'mb-3 rounded-md px-3 py-2 text-sm ' +
            (mensagem.tipo === 'ok' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700')
          }
        >
          {mensagem.texto}
        </p>
      )}

      <button
        type="button"
        onClick={salvar}
        disabled={isLoading}
        className="rounded-lg bg-red-600 px-5 py-2.5 font-bold text-white hover:bg-red-500 disabled:opacity-60"
      >
        {isLoading ? 'Salvando...' : 'Salvar alterações'}
      </button>
    </div>
  )
}