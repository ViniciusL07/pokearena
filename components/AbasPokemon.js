'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'
import EtiquetaTipo from '@/components/EtiquetaTipo'
import { chaveTutor, efeitosDoGolpe, rotuloTm } from '@/lib/golpes'
import { urlSprite } from '@/lib/pokemon'

const ABAS = [
  { chave: 'descricao', rotulo: 'Descrição' },
  { chave: 'habilidades', rotulo: 'Habilidades' },
  { chave: 'golpes', rotulo: 'Golpes por nível' },
  { chave: 'tms', rotulo: 'Golpes por TM/HM' },
  { chave: 'tutor', rotulo: 'Move Tutors' },
  { chave: 'stats', rotulo: 'Stats' },
  { chave: 'evolucao', rotulo: 'Evolução' },
]

const NOMES_STATS = {
  hp: 'HP',
  attack: 'Ataque',
  defense: 'Defesa',
  'special-attack': 'Ataque Esp.',
  'special-defense': 'Defesa Esp.',
  speed: 'Velocidade',
}

const CATEGORIAS = { physical: 'Físico', special: 'Especial', status: 'Status' }

function BarraStat({ chave, valor }) {
  const largura = Math.min(100, (valor / 160) * 100)
  const cor =
    valor >= 100 ? 'bg-green-500' : valor >= 60 ? 'bg-yellow-400' : 'bg-red-400'
  return (
    <div className="flex items-center gap-3">
      <span className="w-28 text-sm font-medium text-slate-600">
        {NOMES_STATS[chave] ?? chave}
      </span>
      <span className="w-10 text-right text-sm font-bold">{valor}</span>
      <div className="h-3 flex-1 overflow-hidden rounded-full bg-slate-100">
        <div className={`h-full rounded-full ${cor}`} style={{ width: `${largura}%` }} />
      </div>
    </div>
  )
}

function NoEvolucao({ no, atualId }) {
  return (
    <div className="flex flex-col items-center gap-3 md:flex-row">
      <div className="flex flex-col items-center">
        {no.requisito && (
          <span className="mb-1 rounded-full bg-yellow-100 px-2 py-0.5 text-xs font-bold text-yellow-800">
            → {no.requisito}
          </span>
        )}
        <Link
          href={`/pokemon/${no.id}`}
          className={
            'flex flex-col items-center rounded-xl border p-2 transition hover:border-red-400 ' +
            (no.id === atualId ? 'border-red-500 bg-red-50' : 'border-slate-200 bg-white')
          }
        >
          <Image src={urlSprite(no.id)} alt={no.nome} width={96} height={96} />
          <span className="text-xs text-slate-400">#{String(no.id).padStart(3, '0')}</span>
          <span className="text-sm font-bold">{no.nome}</span>
        </Link>
      </div>

      {no.filhos.length > 0 && (
        <div className="flex flex-col gap-4">
          {no.filhos.map((filho) => (
            <NoEvolucao key={filho.id} no={filho} atualId={atualId} />
          ))}
        </div>
      )}
    </div>
  )
}

// Tabela de golpes comprados na loja (TM/HM ou Move Tutor).
function TabelaExtras({ itens, possuidos, tutor }) {
  return (
    <div className="overflow-x-auto">
      <p className="mb-2 text-sm text-slate-500">
        {tutor
          ? 'Golpes de Move Tutor, vendidos na loja (exigem espécies na Pokédex e insígnias).'
          : 'TMs e HMs, vendidos na loja.'}
        {possuidos && ' ✓ = você já comprou.'}
      </p>
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-slate-500">
            {!tutor && <th className="py-2 pr-3">TM/HM</th>}
            <th className="py-2 pr-3">Golpe</th>
            <th className="py-2 pr-3">Tipo</th>
            <th className="py-2 pr-3">Categoria</th>
            <th className="py-2 pr-3">Poder</th>
            <th className="py-2 pr-3">Efeito</th>
            {possuidos && <th className="py-2">Você tem</th>}
          </tr>
        </thead>
        <tbody>
          {itens.map((g) => (
            <tr key={tutor ? g.chave : g.tm} className="border-b border-slate-100">
              {!tutor && <td className="py-2 pr-3 font-bold">{rotuloTm(g.tm)}</td>}
              <td className="py-2 pr-3">{g.nome}</td>
              <td className="py-2 pr-3">
                <EtiquetaTipo tipo={g.tipo} />
              </td>
              <td className="py-2 pr-3">{CATEGORIAS[g.categoria] ?? g.categoria}</td>
              <td className="py-2 pr-3">{g.poder ?? '—'}</td>
              <td className="py-2 pr-3 text-xs text-slate-500">{efeitosDoGolpe(g)}</td>
              {possuidos && (
                <td className="py-2 font-bold text-green-700">
                  {possuidos.includes(tutor ? chaveTutor(g.chave) : g.tm) ? '✓' : ''}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function AbasPokemon({
  atualId,
  descricao,
  habilidades,
  golpes = [],
  tms = [],
  tmsPossuidos = null,
  stats,
  total,
  evolucao,
}) {
  const [aba, setAba] = useState('descricao')
  const listaTms = tms.filter((g) => g.tm)
  const listaTutor = tms.filter((g) => g.tutor)

  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap gap-1 border-b border-slate-200 p-2">
        {ABAS.map((a) => (
          <button
            key={a.chave}
            type="button"
            onClick={() => setAba(a.chave)}
            className={
              'rounded-md px-3 py-2 text-sm font-medium transition ' +
              (aba === a.chave
                ? 'bg-red-600 text-white'
                : 'text-slate-600 hover:bg-slate-100')
            }
          >
            {a.rotulo}
          </button>
        ))}
      </div>

      <div className="p-4">
        {aba === 'descricao' && <p className="text-slate-700">{descricao}</p>}

        {aba === 'habilidades' && (
          <ul className="flex flex-col gap-3">
            {habilidades.map((h) => (
              <li key={h.nome} className="rounded-lg bg-slate-50 p-3">
                <p className="font-bold text-slate-800">
                  {h.nome}
                  {h.oculta && (
                    <span className="ml-2 rounded-full bg-slate-200 px-2 py-0.5 text-xs font-medium">
                      oculta
                    </span>
                  )}
                </p>
                <p className="text-sm text-slate-600">{h.descricao}</p>
              </li>
            ))}
          </ul>
        )}

        {aba === 'golpes' &&
          (golpes.length === 0 ? (
            <p className="text-slate-600">Nenhum golpe por nível registrado (Fire Red).</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-3">Nível</th>
                    <th className="py-2 pr-3">Golpe</th>
                    <th className="py-2 pr-3">Tipo</th>
                    <th className="py-2 pr-3">Categoria</th>
                    <th className="py-2 pr-3">Poder</th>
                    <th className="py-2">Efeito</th>
                  </tr>
                </thead>
                <tbody>
                  {golpes.map((g) => (
                    <tr key={`${g.chave}-${g.nivel}`} className="border-b border-slate-100">
                      <td className="py-2 pr-3 font-bold">{g.nivel <= 1 ? 'Início' : g.nivel}</td>
                      <td className="py-2 pr-3">
                        {g.nome}
                        {g.herdadoDe && (
                          <span className="block text-xs text-slate-400">
                            herdado de {g.herdadoDe}
                          </span>
                        )}
                      </td>
                      <td className="py-2 pr-3">
                        <EtiquetaTipo tipo={g.tipo} />
                      </td>
                      <td className="py-2 pr-3">{CATEGORIAS[g.categoria] ?? g.categoria}</td>
                      <td className="py-2 pr-3">{g.poder ?? '—'}</td>
                      <td className="py-2 text-xs text-slate-500">{efeitosDoGolpe(g)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}

        {aba === 'tms' &&
          (listaTms.length === 0 ? (
            <p className="text-slate-600">Nenhuma TM/HM compatível (Fire Red).</p>
          ) : (
            <TabelaExtras itens={listaTms} possuidos={tmsPossuidos} tutor={false} />
          ))}

        {aba === 'tutor' &&
          (listaTutor.length === 0 ? (
            <p className="text-slate-600">Nenhum golpe de Move Tutor compatível (Fire Red).</p>
          ) : (
            <TabelaExtras itens={listaTutor} possuidos={tmsPossuidos} tutor />
          ))}

        {aba === 'stats' && (
          <div className="flex flex-col gap-3">
            {stats.map((s) => (
              <BarraStat key={s.chave} chave={s.chave} valor={s.valor} />
            ))}
            <p className="mt-2 border-t border-slate-200 pt-3 text-right font-bold">
              Total: {total}
            </p>
          </div>
        )}

        {aba === 'evolucao' &&
          (!evolucao || evolucao.filhos.length === 0 ? (
            <p className="text-slate-600">
              Este Pokémon não possui evolução na primeira geração.
            </p>
          ) : (
            <div className="flex justify-center overflow-x-auto py-2">
              <NoEvolucao no={evolucao} atualId={atualId} />
            </div>
          ))}
      </div>
    </div>
  )
}