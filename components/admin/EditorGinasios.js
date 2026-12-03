'use client'

import { useState } from 'react'
import { salvarGinasio } from '@/app/actions/admin'
import MensagemAdmin from '@/components/admin/MensagemAdmin'

function CartaoGinasio({ ginasio, sinergiaMaxima }) {
  const [nome, setNome] = useState(ginasio.name ?? '')
  const [tipo, setTipo] = useState(ginasio.type ?? '')
  const [insignia, setInsignia] = useState(ginasio.badge_name ?? '')
  const [sinergia, setSinergia] = useState(String(ginasio.synergy_required ?? 0))
  const [json, setJson] = useState(JSON.stringify(ginasio.trainers ?? [], null, 2))
  const [isLoading, setIsLoading] = useState(false)
  const [mensagem, setMensagem] = useState(null)

  async function salvar() {
    setMensagem(null)
    setIsLoading(true)
    try {
      const resultado = await salvarGinasio(ginasio.id, {
        name: nome,
        type: tipo,
        badge_name: insignia,
        synergy_required: sinergia,
        trainersJson: json,
      })
      setMensagem(
        resultado?.erro
          ? { tipo: 'erro', texto: resultado.erro }
          : { tipo: 'ok', texto: 'Ginásio salvo!' }
      )
    } catch {
      setMensagem({ tipo: 'erro', texto: 'Falha de conexão. Tente novamente.' })
    } finally {
      setIsLoading(false)
    }
  }

  const classeInput =
    'rounded-md border border-slate-300 px-3 py-2 text-base font-normal focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-200'

  return (
    <details className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <summary className="cursor-pointer px-4 py-3 font-extrabold text-slate-800">
        {ginasio.id}. {ginasio.name}{' '}
        <span className="text-sm font-medium text-slate-500">
          ({ginasio.kind === 'elite4' ? 'Elite 4' : 'Ginásio'})
        </span>
      </summary>

      <div className="flex flex-col gap-3 border-t border-slate-200 p-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
            Nome
            <input value={nome} onChange={(e) => setNome(e.target.value)} className={classeInput} />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
            Tipo (ex.: rock, water)
            <input value={tipo} onChange={(e) => setTipo(e.target.value)} className={classeInput} />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
            Nome da insígnia
            <input value={insignia} onChange={(e) => setInsignia(e.target.value)} className={classeInput} />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
            Sinergia exigida (0 a {sinergiaMaxima})
            <input
              type="number"
              min="0"
              max={sinergiaMaxima}
              step="1"
              value={sinergia}
              onChange={(e) => setSinergia(e.target.value)}
              className={classeInput}
            />
          </label>
        </div>

        <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
          Treinadores (JSON: lista de {'{ "name", "pokemon": [ids] }'}; o último deve ter
          &quot;role&quot;: &quot;leader&quot;)
          <textarea
            value={json}
            onChange={(e) => setJson(e.target.value)}
            rows={14}
            spellCheck={false}
            className={classeInput + ' font-mono text-sm'}
          />
        </label>

        <MensagemAdmin mensagem={mensagem} />

        <div>
          <button
            type="button"
            onClick={salvar}
            disabled={isLoading}
            className="rounded-lg bg-red-600 px-5 py-2.5 font-bold text-white hover:bg-red-500 disabled:opacity-60"
          >
            {isLoading ? 'Salvando...' : 'Salvar ginásio'}
          </button>
        </div>
      </div>
    </details>
  )
}

export default function EditorGinasios({ ginasios, sinergiaMaxima }) {
  return (
    <div className="flex flex-col gap-3">
      {ginasios.map((g) => (
        <CartaoGinasio key={g.id} ginasio={g} sinergiaMaxima={sinergiaMaxima} />
      ))}
    </div>
  )
}