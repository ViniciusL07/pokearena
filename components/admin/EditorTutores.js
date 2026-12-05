'use client'

import { useState } from 'react'
import { salvarTutores } from '@/app/actions/admin'
import MensagemAdmin from '@/components/admin/MensagemAdmin'

const CAMPOS = [
  { chave: 'price', rotulo: 'Preço (₽)' },
  { chave: 'min_species', rotulo: 'Espécies na Pokédex (mín.)' },
  { chave: 'min_badges', rotulo: 'Insígnias (mín.)' },
]

const paraTexto = (l) => ({
  move_key: l.move_key,
  nome: l.nome,
  price: String(l.price),
  min_species: String(l.min_species),
  min_badges: String(l.min_badges),
})

export default function EditorTutores({ linhasIniciais }) {
  const [linhas, setLinhas] = useState(() => linhasIniciais.map(paraTexto))
  const [original, setOriginal] = useState(() =>
    Object.fromEntries(linhasIniciais.map((l) => [l.move_key, paraTexto(l)]))
  )
  const [isLoading, setIsLoading] = useState(false)
  const [mensagem, setMensagem] = useState(null)

  const mudou = (l) => CAMPOS.some((c) => l[c.chave] !== original[l.move_key][c.chave])
  const alteradas = linhas.filter(mudou)

  function mudar(chaveGolpe, campo, valor) {
    setMensagem(null)
    setLinhas((atual) =>
      atual.map((l) => (l.move_key === chaveGolpe ? { ...l, [campo]: valor } : l))
    )
  }

  async function salvar() {
    setMensagem(null)
    setIsLoading(true)
    try {
      const r = await salvarTutores(
        alteradas.map((l) => ({
          move_key: l.move_key,
          price: l.price,
          min_species: l.min_species,
          min_badges: l.min_badges,
        }))
      )
      if (r?.erro) {
        setMensagem({ tipo: 'erro', texto: r.erro })
      } else {
        setOriginal(Object.fromEntries(linhas.map((l) => [l.move_key, { ...l }])))
        setMensagem({ tipo: 'ok', texto: `${alteradas.length} golpe(s) salvo(s)!` })
      }
    } catch {
      setMensagem({ tipo: 'erro', texto: 'Falha de conexão. Tente novamente.' })
    } finally {
      setIsLoading(false)
    }
  }

  const classeInput =
    'w-32 rounded-md border border-slate-300 px-2 py-1 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-200'

  return (
    <div className="flex flex-col gap-4">
      <MensagemAdmin mensagem={mensagem} />
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500">
              <th className="py-2 pr-3">Golpe</th>
              {CAMPOS.map((c) => (
                <th key={c.chave} className="py-2 pr-3">
                  {c.rotulo}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {linhas.map((l) => (
              <tr key={l.move_key} className={'border-b border-slate-100 ' + (mudou(l) ? 'bg-yellow-50' : '')}>
                <td className="py-1.5 pr-3 font-bold">{l.nome}</td>
                {CAMPOS.map((c) => (
                  <td key={c.chave} className="py-1.5 pr-3">
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={l[c.chave]}
                      onChange={(e) => mudar(l.move_key, c.chave, e.target.value)}
                      className={classeInput}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div>
        <button
          type="button"
          onClick={salvar}
          disabled={isLoading || alteradas.length === 0}
          className="rounded-lg bg-red-600 px-5 py-2.5 font-bold text-white hover:bg-red-500 disabled:opacity-50"
        >
          {isLoading ? 'Salvando...' : `Salvar alterações (${alteradas.length})`}
        </button>
      </div>
    </div>
  )
}